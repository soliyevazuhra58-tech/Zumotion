import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import sharp from "sharp";
import type { ProjectNode, PropertyNode, Value } from "./ast.js";
import { renderSceneSvg } from "./renderer.js";

export type VideoFormat = "mp4" | "webm" | "gif";
export interface ExportOptions {
  output?: string;
  format?: VideoFormat;
  scene?: string;
  fps?: number;
  duration?: number;
  onProgress?: (completedFrames: number, totalFrames: number) => void;
}
export interface ExportResult {
  output: string;
  format: VideoFormat;
  fps: number;
  duration: number;
  frames: number;
}
function mapProperties(properties: PropertyNode[]): Map<string, Value> {
  return new Map(properties.map((property) => [property.name, property.value]));
}
function numeric(value: Value | undefined): number | undefined {
  return value && (value.kind === "number" || value.kind === "duration") ? value.value : undefined;
}
function stringValue(value: Value | undefined): string | undefined {
  return value && value.kind === "string" ? value.value : undefined;
}
function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    const process = spawn("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    process.stderr.setEncoding("utf8");
    process.stderr.on("data", (chunk: string) => { stderr += chunk; });
    process.on("error", (error) => {
      if ("code" in error && error.code === "ENOENT") reject(new Error("FFmpeg was not found. Install FFmpeg and make sure it is available on PATH."));
      else reject(error);
    });
    process.on("close", (code) => code === 0
      ? resolvePromise()
      : reject(new Error(`FFmpeg exited with code ${code ?? "unknown"}: ${stderr.slice(-3000)}`)));
  });
}
export function getExportSettings(project: ProjectNode, options: ExportOptions = {}) {
  const settings = mapProperties(project.settings);
  const exports = mapProperties(project.exports);
  const fps = options.fps ?? numeric(settings.get("fps")) ?? 30;
  const duration = options.duration ?? numeric(settings.get("duration")) ?? 0;
  const format = options.format ?? stringValue(exports.get("format")) as VideoFormat | undefined ?? "mp4";
  const output = options.output ?? stringValue(exports.get("output")) ?? `output.${format}`;
  if (!Number.isInteger(fps) || fps < 1 || fps > 120) throw new RangeError("Export FPS must be an integer between 1 and 120.");
  if (!Number.isFinite(duration) || duration <= 0 || duration > 3600) throw new RangeError("Export duration must be greater than 0 and no more than 3600 seconds.");
  if (!["mp4", "webm", "gif"].includes(format)) throw new Error(`Unsupported video format "${format}". Choose mp4, webm or gif.`);
  if (!output.trim()) throw new Error("An output file path is required.");
  return { fps, duration, format, output: resolve(output), frames: Math.ceil(fps * duration) };
}

/** Rasterize animated SVG frames and encode them with an installed FFmpeg binary. */
export async function exportVideo(project: ProjectNode, options: ExportOptions = {}): Promise<ExportResult> {
  const config = getExportSettings(project, options);
  const directory = await mkdtemp(join(tmpdir(), "zumotion-"));
  const pattern = join(directory, "frame-%06d.png");
  try {
    for (let frame = 0; frame < config.frames; frame++) {
      const svg = renderSceneSvg(project, { scene: options.scene, time: frame / config.fps });
      await sharp(Buffer.from(svg)).png().toFile(join(directory, `frame-${String(frame).padStart(6, "0")}.png`));
      options.onProgress?.(frame + 1, config.frames);
    }
    const args = ["-y", "-framerate", String(config.fps), "-i", pattern];
    const audioTracks = config.format === "gif" ? [] : project.audio ?? [];
    for (const track of audioTracks) args.push("-i", resolve(track.source));
    if (audioTracks.length) {
      const filters: string[] = [];
      const labels: string[] = [];
      audioTracks.forEach((track, index) => {
        const values = mapProperties(track.properties);
        const start = Math.max(0, numeric(values.get("start")) ?? 0);
        const length = Math.max(0, Math.min(numeric(values.get("duration")) ?? config.duration - start, config.duration - start));
        if (length <= 0) return;
        const volume = Math.max(0, Math.min(1, numeric(values.get("volume")) ?? 1));
        const fadeIn = Math.min(length, Math.max(0, numeric(values.get("fadeIn")) ?? 0));
        const fadeOut = Math.min(length, Math.max(0, numeric(values.get("fadeOut")) ?? 0));
        const chain = [`[${index + 1}:a]`, `atrim=duration=${length}`, "asetpts=PTS-STARTPTS"];
        if (start > 0) chain.push(`adelay=${Math.round(start * 1000)}|${Math.round(start * 1000)}`);
        chain.push(`volume=${volume}`);
        if (fadeIn > 0) chain.push(`afade=t=in:st=0:d=${fadeIn}`);
        if (fadeOut > 0) chain.push(`afade=t=out:st=${Math.max(0, length - fadeOut)}:d=${fadeOut}`);
        const label = `a${index}`;
        filters.push(chain[0] + chain.slice(1).join(",") + `[${label}]`);
        labels.push(`[${label}]`);
      });
      if (labels.length) {
        filters.push(`${labels.join("")}amix=inputs=${labels.length}:duration=longest:normalize=0[aout]`);
        args.push("-filter_complex", filters.join(";"), "-map", "0:v:0", "-map", "[aout]", "-c:a", config.format === "mp4" ? "aac" : "libopus");
      }
    }
    if (config.format === "mp4") args.push("-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart");
    else if (config.format === "webm") args.push("-c:v", "libvpx-vp9", "-pix_fmt", "yuv420p");
    else args.push("-vf", "split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer");
    args.push("-r", String(config.fps), "-t", String(config.duration), config.output);
    await runFfmpeg(args);
    return { output: config.output, format: config.format, fps: config.fps, duration: config.duration, frames: config.frames };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
