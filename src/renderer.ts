import type { ElementNode, ProjectNode, PropertyNode, SceneNode, Value } from "./ast.js";
import { evaluateAnimation } from "./animation/evaluate.js";

type RenderOptions = { time?: number; scene?: string };

function values(properties: PropertyNode[]): Record<string, Value> {
  return Object.fromEntries(properties.map((property) => [property.name, property.value]));
}
function number(value: Value | undefined, fallback: number): number {
  return value && (value.kind === "number" || value.kind === "duration") ? value.value : fallback;
}
function string(value: Value | undefined, fallback: string): string {
  return value ? String(value.value) : fallback;
}
function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function attr(name: string, value: string | number): string {
  return `${name}="${escapeXml(String(value))}"`;
}
function elementMarkup(element: ElementNode, time: number, width: number, height: number): string {
  const props = values(element.properties);
  const animated: Record<string, number | string> = {};
  for (const animation of element.animations) Object.assign(animated, evaluateAnimation(animation, time));
  const getNumber = (key: string, fallback: number) => typeof animated[key] === "number" ? animated[key] as number : number(props[key], fallback);
  const getString = (key: string, fallback: string) => typeof animated[key] === "string" ? animated[key] as string : string(props[key], fallback);
  let x = getNumber("x", 0);
  let y = getNumber("y", 0);
  if (string(props.position, "") === "center") { x = width / 2; y = height / 2; }
  const opacity = Math.max(0, Math.min(1, getNumber("opacity", 1)));
  const rotation = getNumber("rotation", 0);
  const scale = getNumber("scale", 1);
  const transform = `translate(${x} ${y}) rotate(${rotation}) scale(${scale})`;
  const hasEffects = ["blur", "brightness", "contrast", "saturation", "shadowBlur", "shadowX", "shadowY", "shadowColor"].some((key) => props[key] !== undefined);
  const filter = hasEffects ? `filter="url(#fx-${escapeXml(element.name)})"` : "";
  const common = `${attr("opacity", opacity)} ${attr("transform", transform)} ${filter}`;
  const color = getString("color", "#ffffff");
  const fill = getString("fill", color);
  const stroke = getString("stroke", "none");
  const strokeWidth = number(props.strokeWidth, 1);
  const paint = /^linear-gradient\((#[0-9a-fA-F]{3,8}),\s*(#[0-9a-fA-F]{3,8})\)$/.exec(fill);
  const fillValue = paint ? `url(#gradient-${escapeXml(element.name)})` : escapeXml(fill);
  const strokeAttrs = `stroke="${escapeXml(stroke)}" stroke-width="${strokeWidth}"`;
  if (element.elementType === "text") {
    const size = number(props.size, 48);
    const anchor = string(props.align, "center") === "left" ? "start" : string(props.align, "center") === "right" ? "end" : "middle";
    const font = string(props.font, "sans-serif");
    const weight = string(props.weight, "400");
    return `<text x="0" y="0" fill="${fillValue}" font-family="${escapeXml(font)}" font-size="${size}" font-weight="${escapeXml(weight)}" letter-spacing="${number(props.letterSpacing, 0)}" style="line-height:${number(props.lineHeight, 1.2)}" text-anchor="${anchor}" dominant-baseline="middle" ${common}>${escapeXml(element.source ?? "")}</text>`;
  }
  if (element.elementType === "image") {
    const w = number(props.width, 320), h = number(props.height, 180);
    return `<image href="${escapeXml(element.source ?? "")}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="${escapeXml(getString("preserveAspectRatio", "xMidYMid meet"))}" clip-path="${number(props.clipRadius, 0) > 0 ? `url(#clip-${escapeXml(element.name)})` : "none"}" ${common}/>`;
  }
  if (element.elementType === "shape") {
    const w = number(props.width, 200), h = number(props.height, 120);
    const radius = number(props.radius, 0);
    const shape = element.shape?.toLowerCase();
    if (shape === "circle") {
      const r = number(props.radius, Math.min(w, h) / 2);
      return `<circle cx="0" cy="0" r="${r}" fill="${fillValue}" ${strokeAttrs} ${common}/>`;
    }
    if (shape === "ellipse") return `<ellipse cx="0" cy="0" rx="${w / 2}" ry="${h / 2}" fill="${fillValue}" ${strokeAttrs} ${common}/>`;
    if (shape === "line") return `<line x1="0" y1="0" x2="${w}" y2="${h}" stroke="${escapeXml(color)}" stroke-width="${number(props.size, 4)}" ${common}/>`;
    return `<rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" fill="${fillValue}" ${strokeAttrs} ${common}/>`;
  }
  return "";
}

function effectFilter(element: ElementNode): string {
  const props = values(element.properties);
  const active = ["blur", "brightness", "contrast", "saturation", "shadowBlur", "shadowX", "shadowY", "shadowColor"].some((key) => props[key] !== undefined);
  if (!active) return "";
  const blur = number(props.blur, 0);
  const brightness = number(props.brightness, 1);
  const contrast = number(props.contrast, 1);
  const saturation = number(props.saturation, 1);
  const shadowBlur = number(props.shadowBlur, 0);
  const shadowX = number(props.shadowX, 0);
  const shadowY = number(props.shadowY, 0);
  const shadowColor = string(props.shadowColor, "#000000");
  const parts = [
    blur > 0 ? `<feGaussianBlur stdDeviation="${blur}" />` : "",
    brightness !== 1 || contrast !== 1 ? `<feComponentTransfer><feFuncR type="linear" slope="${brightness * contrast}" intercept="${(brightness - 1) / 2}" /><feFuncG type="linear" slope="${brightness * contrast}" intercept="${(brightness - 1) / 2}" /><feFuncB type="linear" slope="${brightness * contrast}" intercept="${(brightness - 1) / 2}" /></feComponentTransfer>` : "",
    saturation !== 1 ? `<feColorMatrix type="saturate" values="${saturation}" />` : "",
    shadowBlur > 0 || shadowX !== 0 || shadowY !== 0 ? `<feDropShadow dx="${shadowX}" dy="${shadowY}" stdDeviation="${shadowBlur}" flood-color="${escapeXml(shadowColor)}" />` : "",
  ].filter(Boolean).join("");
  return `<filter id="fx-${escapeXml(element.name)}" x="-50%" y="-50%" width="200%" height="200%">${parts}</filter>`;
}
/** Render one project scene as a standalone SVG string. Time is measured in seconds. */
export function renderSceneSvg(project: ProjectNode, options: RenderOptions = {}): string {
  const settings = values(project.settings);
  const width = number(settings.width, 1920);
  const height = number(settings.height, 1080);
  const background = string(settings.background, "transparent");
  const scene = options.scene
    ? project.scenes.find((item) => item.name === options.scene)
    : project.scenes[0];
  if (!scene) throw new Error(options.scene ? `Scene "${options.scene}" was not found.` : "Project has no scene to render.");
  const time = options.time ?? 0;
  if (!Number.isFinite(time) || time < 0) throw new RangeError("Render time must be a non-negative finite number.");
  const content = scene.elements.map((element) => elementMarkup(element, time, width, height)).join("\n  ");
  const filters = scene.elements.map(effectFilter).filter(Boolean).join("\n");
  const gradients = scene.elements.map((element) => {
    const fill = values(element.properties).fill;
    if (!fill || fill.kind !== "string") return "";
    const match = /^linear-gradient\((#[0-9a-fA-F]{3,8}),\s*(#[0-9a-fA-F]{3,8})\)$/.exec(fill.value);
    return match ? `<linearGradient id="gradient-${escapeXml(element.name)}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${match[1]}"/><stop offset="100%" stop-color="${match[2]}"/></linearGradient>` : "";
  }).filter(Boolean).join("\n");
  const clips = scene.elements.map((element) => {
    const props = values(element.properties);
    const radius = number(props.clipRadius, 0);
    if (element.elementType !== "image" || radius <= 0) return "";
    return `<clipPath id="clip-${escapeXml(element.name)}"><rect width="${number(props.width, 320)}" height="${number(props.height, 180)}" rx="${radius}"/></clipPath>`;
  }).filter(Boolean).join("\n");

  const camera = values(scene.camera ?? []);
  const cameraX = number(camera.x, 0), cameraY = number(camera.y, 0);
  const zoom = number(camera.zoom, 1), cameraRotation = number(camera.rotation, 0);
  const cameraTransform = `translate(${width / 2 + cameraX} ${height / 2 + cameraY}) rotate(${cameraRotation}) scale(${zoom}) translate(${-width / 2} ${-height / 2})`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(scene.name)}">`,
    filters || gradients || clips ? `  <defs>${filters}${gradients}${clips}</defs>` : "",
    `  <rect width="100%" height="100%" fill="${escapeXml(background)}"/>`,
    `  <g transform="${cameraTransform}">${content}</g>`,
    "</svg>",
  ].filter(Boolean).join("\n");
}
