import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  root: __dirname,
  resolve: { alias: { "@zumotion": resolve(__dirname, "../src") } },
  server: { host: "0.0.0.0" },
  preview: { host: "0.0.0.0" },
  build: { outDir: "dist", emptyOutDir: true },
});
