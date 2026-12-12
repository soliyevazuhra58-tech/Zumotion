#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { compile } from "./index.js";
import { exportVideo } from "./export.js";

const args = process.argv.slice(2);
const file = args[0];
const exportIndex = args.indexOf("--export");
if (!file) {
  console.error("Usage: zumotion <file.zum> [--export [output.mp4]]");
  process.exitCode = 1;
} else {
  try {
    const source = await readFile(resolve(file), "utf8");
    const ast = compile(source);
    if (exportIndex !== -1) {
      const output = args[exportIndex + 1];
      const result = await exportVideo(ast, output && !output.startsWith("--") ? { output } : {});
      console.log(`Exported ${result.frames} frames to ${result.output} (${result.format}, ${result.fps} FPS).`);
    } else {
      console.log(JSON.stringify(ast, null, 2));
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
