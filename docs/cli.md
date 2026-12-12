# CLI Reference

The CLI is available after building the package.

| Command | Purpose |
| --- | --- |
| `zumotion preview file.zum` | Print project timeline and scenes |
| `zumotion render file.zum --time 0.5 --output frame.svg` | Render one SVG frame |
| `zumotion build file.zum --output video.mp4 --format mp4` | Export a video |
| `zumotion file.zum` | Compile and print the project representation |
| `zumotion --help` | Show command help |

Options:

- `--scene <name>`: choose a scene when rendering.
- `--time <seconds>`: timestamp for a rendered frame.
- `--output <path>`: output file path.
- `--format <mp4|webm|gif>`: export format.

When running from a source checkout, use `node dist/cli.js` instead of `zumotion` until the package is installed or linked.
