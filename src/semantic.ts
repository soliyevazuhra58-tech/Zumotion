import { ProjectNode, Value } from "./ast.js";
import { hasEasing } from "./plugins.js";

export class ZumotionSemanticError extends Error {
  constructor(public readonly diagnostics: string[]) {
    super(diagnostics.join("\n"));
    this.name = "ZumotionSemanticError";
  }
}

const settingNames = new Set(["width", "height", "fps", "duration", "background"]);
const exportNames = new Set(["format", "output", "quality"]);
const commonProperties = new Set(["x", "y", "width", "height", "position", "opacity", "rotation", "scale", "color", "zIndex", "radius", "blur", "brightness", "contrast", "saturation", "shadowBlur", "shadowX", "shadowY", "shadowColor", "fill", "stroke", "strokeWidth", "clipRadius", "letterSpacing", "lineHeight", "preserveAspectRatio"]);
const textProperties = new Set([...commonProperties, "font", "size", "weight", "align", "lineHeight", "letterSpacing"]);
const easings = new Set(["linear", "ease", "ease-in", "ease-out", "ease-in-out", "back-out", "bounce-out", "elastic-out"]);

function propertyMap(properties: ProjectNode["settings"]): Map<string, Value> {
  return new Map(properties.map((property) => [property.name, property.value]));
}

function checkDuplicates(names: string[], label: string, errors: string[]) {
  const seen = new Set<string>();
  for (const name of names) {
    if (seen.has(name)) errors.push(`Duplicate ${label} "${name}".`);
    seen.add(name);
  }
}

export function validate(project: ProjectNode): string[] {
  const errors: string[] = [];
  checkDuplicates(project.settings.map((p) => p.name), "setting", errors);
  checkDuplicates(project.exports.map((p) => p.name), "export option", errors);
  const settings = propertyMap(project.settings);

  for (const required of ["width", "height", "fps", "duration"]) {
    if (!settings.has(required)) errors.push(`settings is missing required property "${required}".`);
  }
  for (const property of project.settings) {
    if (!settingNames.has(property.name)) errors.push(`Unknown setting "${property.name}".`);
    if (["width", "height", "fps"].includes(property.name) && (property.value.kind !== "number" || property.value.value <= 0)) {
      errors.push(`Setting "${property.name}" must be a positive number.`);
    }
    if (property.name === "duration" && (property.value.kind !== "duration" || property.value.value <= 0)) {
      errors.push('Setting "duration" must be a positive duration such as 5s.');
    }
  }

  checkDuplicates(project.audio.map((track) => track.name), "audio track", errors);
  for (const track of project.audio) {
    if (!track.source.trim()) errors.push(`Audio track "${track.name}" must have a source file.`);
    checkDuplicates(track.properties.map((property) => property.name), `property on audio track "${track.name}"`, errors);
    for (const property of track.properties) {
      if (![ "start", "duration", "volume", "fadeIn", "fadeOut" ].includes(property.name)) {
        errors.push(`Unknown audio property "${property.name}" on track "${track.name}".`);
      }
      if (["start", "duration", "fadeIn", "fadeOut"].includes(property.name) &&
          (property.value.kind !== "duration" || (property.name === "start" ? property.value.value < 0 : property.value.value < 0))) {
        errors.push(`Audio property "${property.name}" on "${track.name}" must be a non-negative duration such as 1s.`);
      }
      if (property.name === "volume" &&
          (property.value.kind !== "number" || property.value.value < 0 || property.value.value > 1)) {
        errors.push(`Audio volume on "${track.name}" must be a number between 0 and 1.`);
      }
    }
    const values = propertyMap(track.properties);
    const duration = values.get("duration");
    const fadeIn = values.get("fadeIn");
    const fadeOut = values.get("fadeOut");
    if (duration?.kind === "duration" && fadeIn?.kind === "duration" && fadeIn.value > duration.value) {
      errors.push(`Audio fadeIn on "${track.name}" cannot exceed its duration.`);
    }
    if (duration?.kind === "duration" && fadeOut?.kind === "duration" && fadeOut.value > duration.value) {
      errors.push(`Audio fadeOut on "${track.name}" cannot exceed its duration.`);
    }
  }

  const sceneNames = new Set<string>();
  for (const scene of project.scenes) {
    if (scene.start !== undefined && (!Number.isFinite(scene.start) || scene.start < 0)) errors.push(`Scene "${scene.name}" start time must be zero or greater.`);
    if (scene.duration !== undefined && (!Number.isFinite(scene.duration) || scene.duration <= 0)) errors.push(`Scene "${scene.name}" duration must be greater than zero.`);
    if (sceneNames.has(scene.name)) errors.push(`Duplicate scene name "${scene.name}".`);
    sceneNames.add(scene.name);
    const cameraAllowed = new Set(["x", "y", "zoom", "rotation"]);
    checkDuplicates((scene.camera ?? []).map((property) => property.name), `camera property in scene "${scene.name}"`, errors);
    for (const property of scene.camera ?? []) {
      if (!cameraAllowed.has(property.name)) errors.push(`Unknown camera property "${property.name}" in scene "${scene.name}".`);
      if (property.value.kind !== "number") errors.push(`Camera property "${property.name}" must be numeric.`);
      if (property.name === "zoom" && property.value.kind === "number" && property.value.value <= 0) errors.push("Camera zoom must be greater than zero.");
    }
    const elementNames = new Set<string>();
    for (const element of scene.elements) {
      if (elementNames.has(element.name)) errors.push(`Duplicate element name "${element.name}" in scene "${scene.name}".`);
      elementNames.add(element.name);
      const allowed = element.elementType === "text" ? textProperties : commonProperties;
      checkDuplicates(element.properties.map((p) => p.name), `property on element "${element.name}"`, errors);
      for (const property of element.properties) {
        if (!allowed.has(property.name)) errors.push(`Unknown property "${property.name}" on ${element.elementType} element "${element.name}".`);
        if (["blur", "shadowBlur", "brightness", "contrast", "saturation", "strokeWidth", "clipRadius", "letterSpacing"].includes(property.name) && property.value.kind === "number" && property.value.value < 0) errors.push(`Property "${property.name}" cannot be negative.`);
      }
      for (const animation of element.animations) {
        if (!Number.isFinite(animation.duration) || animation.duration <= 0) errors.push(`Animation on "${element.name}" must have a positive duration.`);
        if (animation.delay !== undefined && (!Number.isFinite(animation.delay) || animation.delay < 0)) errors.push(`Animation delay on "${element.name}" must be zero or greater.`);
        if (animation.repeat !== undefined && animation.repeat !== "infinite" && (!Number.isInteger(animation.repeat) || animation.repeat < 1)) errors.push(`Animation repeat on "${element.name}" must be a positive integer or infinite.`);
        if (animation.direction !== undefined && !["normal", "reverse", "alternate", "alternate-reverse"].includes(animation.direction)) errors.push(`Unknown animation direction "${animation.direction}".`);
        if (!easings.has(animation.easing) && !hasEasing(animation.easing)) errors.push(`Unknown easing "${animation.easing}".`);
        checkDuplicates(animation.tracks.map((track) => track.property), `animation track on "${element.name}"`, errors);
        for (const track of animation.tracks) {
          if (!allowed.has(track.property)) errors.push(`Property "${track.property}" cannot be animated on "${element.elementType}" element.`);
          if (track.from.kind !== track.to.kind || !["number", "color"].includes(track.from.kind)) {
            errors.push(`Animation "${track.property}" must use matching numeric or color values.`);
          }
        }
        const keyframes = animation.keyframes ?? [];
        checkDuplicates(keyframes.map((frame) => String(frame.time)), `keyframe time on "${element.name}"`, errors);
        for (const frame of keyframes) {
          if (!Number.isFinite(frame.time) || frame.time < 0 || frame.time > animation.duration) errors.push(`Keyframe time on "${element.name}" must be between 0s and the animation duration.`);
          checkDuplicates(frame.properties.map((property) => property.name), `property in keyframe on "${element.name}"`, errors);
          for (const property of frame.properties) {
            if (!allowed.has(property.name)) errors.push(`Property "${property.name}" cannot be animated on "${element.elementType}" element.`);
            if (!["number", "color"].includes(property.value.kind)) errors.push(`Keyframe property "${property.name}" must use a numeric or color value.`);
          }
        }
        for (const property of new Set(keyframes.flatMap((frame) => frame.properties.map((item) => item.name)))) {
          const values = keyframes.flatMap((frame) => frame.properties.filter((item) => item.name === property).map((item) => item.value));
          if (values.some((value) => value.kind !== values[0]!.kind)) errors.push(`Keyframes for "${property}" must use the same value type.`);
        }
      }
    }
  }

  for (const property of project.exports) {
    if (!exportNames.has(property.name)) errors.push(`Unknown export option "${property.name}".`);
  }
  const format = propertyMap(project.exports).get("format");
  if (format && (format.kind !== "string" || !["mp4", "webm", "gif", "png"].includes(format.value))) {
    errors.push('Export format must be one of: "mp4", "webm", "gif", "png".');
  }
  return errors;
}

export function assertValid(project: ProjectNode): ProjectNode {
  const errors = validate(project);
  if (errors.length) throw new ZumotionSemanticError(errors);
  return project;
}
