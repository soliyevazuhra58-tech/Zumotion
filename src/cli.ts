#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { compile } from "./index.js";
import { exportVideo } from "./export.js";
import { createTimeline } from "./timeline.js";
import { renderSceneSvg } from "./renderer.js";

const args = process.argv.slice(2);
const command = args[0];
const file = ["preview", "render", "build"].includes(command) ? args[1] : args[0];

function option(name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}
function seconds(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value.replace(/s$/, ""));
  if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`Invalid time "${value}". Use seconds, e.g. 1.5s.`);
  return parsed;
}

if (command === "--help" || command === "help" || !file) {
  console.log(`Zumotion CLI
  zumotion preview <file.zum>             Show the scene timeline
  zumotion render <file.zum> [options]    Render one SVG frame
  zumotion build <file.zum> [options]     Export a video
  zumotion <file.zum>                     Print the compiled project

Render options: --scene <name> --time <seconds> --output <frame.svg>
Build options:  --output <video.mp4> --format <mp4|webm|gif>`);
  if (!file && command !== "--help" && command !== "help") process.exitCode = 1;
} else {
  try {
    const source = await readFile(resolve(file), "utf8");
    const project = compile(source);
    if (command === "preview") {
      const timeline = createTimeline(project);
      console.log(`Project: ${project.name}`);
      console.log(`Duration: ${timeline.duration}s | Scenes: ${timeline.scenes.length}`);
      console.log("START    END      DURATION  SCENE");
      for (const scene of timeline.scenes) {
        console.log(`${scene.start.toFixed(2).padEnd(8)} ${scene.end.toFixed(2).padEnd(8)} ${scene.duration.toFixed(2).padEnd(9)} ${scene.name}`);
      }
    } else if (command === "render") {
      const timeline = createTimeline(project);
      const sceneName = option("--scene");
      const time = seconds(option("--time")) ?? 0;
      const scene = sceneName
        ? timeline.scenes.find((item) => item.name === sceneName)
        : timeline.scenes.find((item) => time >= item.start && time < item.end) ?? timeline.scenes[0];
      if (!scene) throw new Error(sceneName ? `Scene "${sceneName}" was not found.` : "Project has no renderable scene.");
      const astScene = project.scenes.find((item) => item.name === scene.name)!;
      const settings = new Map(project.settings.map((item) => [item.name, item.value]));
      const width = Number(settings.get("width")?.value ?? 1920);
      const height = Number(settings.get("height")?.value ?? 1080);
      const svg = renderSceneSvg(astScene, Math.max(0, time - scene.start), width, height);
      const output = resolve(option("--output") ?? "frame.svg");
      await writeFile(output, svg, "utf8");
      console.log(`Rendered "${scene.name}" at ${time}s to ${output}`);
    } else if (command === "build" || args.includes("--export")) {
      const output = option("--output") ?? (args.includes("--export") ? args[args.indexOf("--export") + 1] : undefined);
      const format = option("--format") as "mp4" | "webm" | "gif" | undefined;
      const result = await exportVideo(project, { ...(output ? { output } : {}), ...(format ? { format } : {}) });
      console.log(`Exported ${result.frames} frames to ${result.output} (${result.format}, ${result.fps} FPS).`);
    } else {
      console.log(JSON.stringify(project, null, 2));
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
