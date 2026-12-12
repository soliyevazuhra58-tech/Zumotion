import { describe, expect, it } from "vitest";
import { compile } from "../src/index.js";
import { getExportSettings } from "../src/export.js";

const project = compile(`project "Export"
settings { width: 640 height: 360 fps: 30 duration: 2s }
scene "Main" { text "Hi" as title { position: center } }
export { format: "mp4" output: "movie.mp4" }`);

describe("video export settings", () => {
  it("uses project defaults and calculates frame count", () => {
    const config = getExportSettings(project);
    expect(config.fps).toBe(30);
    expect(config.duration).toBe(2);
    expect(config.frames).toBe(60);
    expect(config.format).toBe("mp4");
    expect(config.output.endsWith("movie.mp4")).toBe(true);
  });
  it("allows explicit export overrides", () => {
    const config = getExportSettings(project, { fps: 24, duration: 1.5, format: "gif", output: "preview.gif" });
    expect(config.frames).toBe(36);
    expect(config.format).toBe("gif");
  });
  it("rejects invalid FPS, duration and formats", () => {
    expect(() => getExportSettings(project, { fps: 0 })).toThrow(/FPS/);
    expect(() => getExportSettings(project, { duration: 0 })).toThrow(/duration/);
    expect(() => getExportSettings(project, { format: "avi" as never })).toThrow(/Unsupported video format/);
  });
});
