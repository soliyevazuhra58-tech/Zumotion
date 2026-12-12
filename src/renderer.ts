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
  const common = `${attr("opacity", opacity)} ${attr("transform", transform)}`;
  const color = getString("color", "#ffffff");
  if (element.elementType === "text") {
    const size = number(props.size, 48);
    const anchor = string(props.align, "center") === "left" ? "start" : string(props.align, "center") === "right" ? "end" : "middle";
    const font = string(props.font, "sans-serif");
    const weight = string(props.weight, "400");
    return `<text x="0" y="0" fill="${escapeXml(color)}" font-family="${escapeXml(font)}" font-size="${size}" font-weight="${escapeXml(weight)}" text-anchor="${anchor}" dominant-baseline="middle" ${common}>${escapeXml(element.source ?? "")}</text>`;
  }
  if (element.elementType === "image") {
    const w = number(props.width, 320), h = number(props.height, 180);
    return `<image href="${escapeXml(element.source ?? "")}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" ${common}/>`;
  }
  if (element.elementType === "shape") {
    const w = number(props.width, 200), h = number(props.height, 120);
    const radius = number(props.radius, 0);
    const shape = element.shape?.toLowerCase();
    if (shape === "circle") {
      const r = number(props.radius, Math.min(w, h) / 2);
      return `<circle cx="0" cy="0" r="${r}" fill="${escapeXml(color)}" ${common}/>`;
    }
    if (shape === "ellipse") return `<ellipse cx="0" cy="0" rx="${w / 2}" ry="${h / 2}" fill="${escapeXml(color)}" ${common}/>`;
    if (shape === "line") return `<line x1="0" y1="0" x2="${w}" y2="${h}" stroke="${escapeXml(color)}" stroke-width="${number(props.size, 4)}" ${common}/>`;
    return `<rect x="0" y="0" width="${w}" height="${h}" rx="${radius}" fill="${escapeXml(color)}" ${common}/>`;
  }
  return "";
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
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(scene.name)}">`,
    `  <rect width="100%" height="100%" fill="${escapeXml(background)}"/>`,
    `  ${content}`,
    "</svg>",
  ].join("\n");
}
