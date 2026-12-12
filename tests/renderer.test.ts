import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";
import { renderSceneSvg } from "../src/renderer.js";

const project = compile(`project "Render Test"
settings { width: 800 height: 600 fps: 30 duration: 4s background: "#101014" }
scene "Main" {
  text "Hello <Zumotion>" as title {
    position: center
    size: 64
    color: "#FFFFFF"
    animate { opacity: 0 to 1 duration: 2s easing: linear }
  }
  shape circle as dot {
    x: 100
    y: 100
    width: 80
    height: 80
    color: "#ff0000"
  }
  image "https://example.com/picture.png" as picture {
    x: 200
    y: 200
    width: 300
    height: 160
  }
}
export { format: "png" }`);

describe("SVG scene renderer", () => {
  it("renders text, shapes and images into an SVG scene", () => {
    const svg = renderSceneSvg(project);
    expect(svg).toContain('<svg');
    expect(svg).toContain("Hello &lt;Zumotion&gt;");
    expect(svg).toContain("<circle");
    expect(svg).toContain("https://example.com/picture.png");
    expect(svg).toContain('fill="#101014"');
  });
  it("evaluates animation values at the requested timestamp", () => {
    const svg = renderSceneSvg(project, { time: 1 });
    expect(svg).toContain('opacity="0.5"');
  });
  it("can render a named scene and rejects unknown scenes", () => {
    expect(() => renderSceneSvg(project, { scene: "Missing" })).toThrow(/not found/);
  });
  it("renders camera movement and visual effect filters", () => {
    const effected = compile([
      'project "Effects"',
      'settings { width: 800 height: 600 fps: 30 duration: 2s }',
      'scene "Shot" {',
      'camera { x: 20 y: -10 zoom: 1.5 rotation: 5 }',
      'shape rect as card { x: 100 y: 100 width: 200 height: 120 blur: 4 brightness: 1.2 contrast: 1.1 saturation: 0.8 shadowBlur: 8 shadowX: 2 shadowY: 4 shadowColor: "#000000" }',
      '}',
      'export { format: "png" }',
    ].join("\n"));
    const svg = renderSceneSvg(effected);
    expect(svg).toContain('translate(420 290) rotate(5) scale(1.5)');
    expect(svg).toContain('<filter id="fx-card"');
    expect(svg).toContain('<feGaussianBlur stdDeviation="4"');
    expect(svg).toContain('<feDropShadow');
  });
  it("renders gradient fills, strokes and rounded image clipping", () => {
    const graphics = compile([
      'project "Graphics"',
      'settings { width: 800 height: 600 fps: 30 duration: 2s }',
      'scene "Design" {',
      'shape rect as panel { width: 400 height: 240 fill: "linear-gradient(#6C5CE7, #00CEC9)" stroke: "#FFFFFF" strokeWidth: 3 }',
      'image "photo.png" as portrait { width: 160 height: 160 clipRadius: 24 preserveAspectRatio: "xMidYMid slice" }',
      'text "Studio" as label { font: "Inter" weight: "700" size: 48 letterSpacing: 2 lineHeight: 1.3 }',
      '}',
      'export { format: "png" }',
    ].join("\\n"));
    const svg = renderSceneSvg(graphics);
    expect(svg).toContain('<linearGradient id="gradient-panel"');
    expect(svg).toContain('fill="url(#gradient-panel)"');
    expect(svg).toContain('stroke="#FFFFFF" stroke-width="3"');
    expect(svg).toContain('<clipPath id="clip-portrait"');
    expect(svg).toContain('preserveAspectRatio="xMidYMid slice"');
    expect(svg).toContain('letter-spacing="2"');
  });
  it("rejects invalid render timestamps", () => {
    expect(() => renderSceneSvg(project, { time: -1 })).toThrow(/non-negative/);
  });
});
