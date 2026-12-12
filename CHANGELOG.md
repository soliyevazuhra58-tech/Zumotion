# Changelog

All notable changes to Zumotion are documented here.

## [1.0.0] - 2026-12-12

### Added
- Readable Zumotion language with lexer, parser, AST and semantic validation.
- Animation tracks, keyframes, easing, delay, repeat and direction controls.
- Timeline scheduling and scene rendering to SVG.
- Camera controls, visual effects, gradients, typography and image clipping.
- Audio track support with FFmpeg-based MP4 and WebM export.
- CLI commands for project inspection, SVG rendering and video export.
- Preview Studio with live preview and timeline tools.
- Plugin API for custom easing functions and animation presets.
- Built-in standard animation preset library.

### Improved
- TypeScript package metadata, public exports and npm package contents.
- Dependency security: upgraded Vitest and Sharp to patched releases.
- CI now runs type checking, tests, package builds, Studio build, npm package dry-run and dependency audit.

### Notes
- FFmpeg is required for video export.
- The renderer emits SVG frames; referenced external assets are not automatically bundled.
- Preview Studio is a local development interface, not a hosted cloud editor.
- Plugin code runs in the host JavaScript/TypeScript environment.
