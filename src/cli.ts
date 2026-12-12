#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { compile } from "./index.js";

const file = process.argv[2];
if (!file) {
  console.error("Usage: zumotion <file.zum>");
  process.exitCode = 1;
} else {
  try {
    const source = await readFile(resolve(file), "utf8");
    const ast = compile(source);
    console.log(JSON.stringify(ast, null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}