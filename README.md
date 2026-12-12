# Zumotion

**Zumotion** is a readable programming language for motion graphics and video projects.

> Motion. Made Simple.

## Project status

Zumotion is an actively developed motion-graphics language and toolchain. The repository currently includes a lexer, parser, semantic validation, animation engine, camera and visual effects, audio tracks, SVG scene rendering, FFmpeg-based video export, a Preview Studio, and a JavaScript/TypeScript plugin API. The package is prepared for the 1.0.0 release.

## Example

```zumotion
project "Hello Zumotion"

settings {
    width: 1920
    height: 1080
    fps: 60
    duration: 5s
    background: "#101014"
}

scene "Intro" {
    text "Hello World" as title {
        position: center
        font: "Inter"
        size: 100
        color: "#FFFFFF"

        animate {
            opacity: 0 to 1
            y: 100 to 0
            duration: 1s
            easing: ease-out
        }
    }
}

export {
    format: "mp4"
    output: "hello.mp4"
}
```

## Language rules

- A project has one `settings` block, one or more `scene` blocks, and one `export` block.
- Elements use `text`, `shape`, `image`, `video`, or `audio`, followed by `as name`.
- Properties always use `name: value`.
- Animation tracks use `property: start to end`.
- Every animation requires a positive `duration`, such as `1s`.
- Easing: `linear`, `ease`, `ease-in`, `ease-out`, `ease-in-out`, `back-out`, `bounce-out`, `elastic-out`.
- Comments begin with `//`.

## Install and run

Requires Node.js 20 or newer.

```bash
npm install
npm run build
npm test
node dist/cli.js examples/hello.zum
```

## Current limitations

- Video export requires FFmpeg installed and available on `PATH`.
- The renderer currently produces SVG frames; external assets are referenced by path or URL and are not bundled automatically.
- The Preview Studio is a development interface and is not yet a hosted cloud editor.
- Plugin code runs in the host JavaScript/TypeScript environment; untrusted plugin code embedded in `.zum` files is not executed.

## License

MIT


## Scene timeline and CLI

Scenes can be scheduled with an optional start time (`at`) and duration (`for`). Untimed scenes are placed sequentially after the previous scene.

```zumotion
scene "Intro" at 0s for 2s {
  text "Hello" as title {
    position: center
    size: 96
  }
}

scene "Outro" at 2s for 3s {
  text "Goodbye" as title {
    position: center
    size: 72
  }
}
```

CLI commands:

- `zumotion preview project.zum` — print the scene timeline.
- `zumotion render project.zum --time 1s --output frame.svg` — render an SVG frame.
- `zumotion build project.zum --output video.mp4` — export a video.
- `zumotion --help` — show command help.


## Professional motion controls

Animations support delayed starts, repeat counts and direction modes:

```zumotion
animate {
  x: 0 to 800
  opacity: 0 to 1
  duration: 2s
  delay: 0.5s
  repeat: 3
  direction: alternate
  easing: ease-out
}
```

- `delay` waits before the animation starts (default: `0s`).
- `repeat` sets the number of iterations; use `infinite` for continuous looping (default: `1`).
- `direction` can be `normal`, `reverse`, `alternate` or `alternate-reverse` (default: `normal`).
- Existing easing curves are applied on every iteration.


## Keyframe animation

Use timed keyframes to control an element at multiple points in an animation. Keyframe times are measured in seconds from the start of the animation:

```zumotion
animate {
  duration: 2s
  easing: ease-in-out

  keyframe 0s {
    x: 0
    opacity: 0
  }

  keyframe 1s {
    x: 400
    opacity: 1
  }

  keyframe 2s {
    x: 800
    opacity: 0
  }
}
```

- Keyframes support numeric and color properties.
- Values between adjacent keyframes are interpolated automatically.
- Keyframe times must be unique and fall within the animation duration.
- Existing delay, repeat and direction settings also apply to keyframe animations.
- The original `property: from to to` track syntax remains supported.


## Camera and visual effects

A scene can define one camera block. Camera coordinates offset the scene view; zoom scales around the composition center and rotation turns the view:

```zumotion
scene "Camera Shot" {
  camera {
    x: 20
    y: -10
    zoom: 1.25
    rotation: 4
  }

  shape rect as card {
    x: 300
    y: 200
    width: 400
    height: 220
    blur: 2
    brightness: 1.1
    contrast: 1.2
    saturation: 0.9
    shadowBlur: 12
    shadowX: 0
    shadowY: 6
    shadowColor: "#000000"
  }
}
```

Supported element effects: `blur`, `brightness`, `contrast`, `saturation`, `shadowBlur`, `shadowX`, `shadowY` and `shadowColor`. Camera properties: `x`, `y`, `zoom` and `rotation`.


## Audio engine

Add project-level audio tracks between `settings` and the scene blocks. Zumotion mixes these tracks into MP4 and WebM exports:

```zumotion
project "Audio Demo"

settings {
  width: 1920
  height: 1080
  fps: 60
  duration: 8s
  background: "#101014"
}

audio "music.mp3" as soundtrack {
  start: 0s
  duration: 8s
  volume: 0.7
  fadeIn: 1s
  fadeOut: 2s
}

audio "whoosh.wav" as transition {
  start: 2s
  volume: 0.9
  fadeIn: 0.2s
}

scene "Main" {
  text "Zumotion" as title {
    position: center
    size: 100
  }
}

export {
  format: "mp4"
  output: "audio-demo.mp4"
}
```

Audio controls:

- `start`: offset in the exported video (default: `0s`).
- `duration`: playback length (defaults to the remaining project duration).
- `volume`: linear volume from `0` (muted) to `1` (original level).
- `fadeIn` / `fadeOut`: fade lengths in seconds.
- Multiple tracks are mixed together automatically.
- MP4 audio uses AAC; WebM audio uses Opus. GIF exports omit audio because GIF has no audio channel.
- FFmpeg must be installed and available on `PATH`; audio files are resolved relative to the command's working directory.


## Advanced graphics and assets

Shapes and text can use solid colors or two-color diagonal gradients. Add outlines with `stroke` and `strokeWidth`:

```zumotion
scene "Graphics" {
  shape rect as background {
    width: 1920
    height: 1080
    fill: "linear-gradient(#6C5CE7, #00CEC9)"
  }

  shape rect as glassCard {
    x: 240
    y: 180
    width: 560
    height: 320
    radius: 28
    fill: "#171727"
    stroke: "#FFFFFF"
    strokeWidth: 2
    shadowBlur: 18
    shadowY: 8
    shadowColor: "#000000"
  }

  image "assets/portrait.png" as portrait {
    x: 300
    y: 240
    width: 180
    height: 180
    preserveAspectRatio: "xMidYMid slice"
    clipRadius: 24
  }

  text "Zumotion Studio" as heading {
    x: 560
    y: 320
    font: "Inter"
    size: 64
    weight: "700"
    letterSpacing: 1.5
    lineHeight: 1.2
    fill: "#FFFFFF"
  }
}
```

- `fill`: solid color or `linear-gradient(#start, #end)` (two hex colors).
- `stroke` and `strokeWidth`: shape outline and thickness.
- `clipRadius`: rounded clipping for image assets.
- `preserveAspectRatio`: SVG image fitting mode, such as `xMidYMid meet` or `xMidYMid slice`.
- Text supports `font`, `weight`, `letterSpacing` and `lineHeight`.
- Referenced image files are embedded by URL/path in the SVG; the renderer does not yet bundle or copy external assets.


## Plugin system

Zumotion exposes a small plugin API for reusable easing curves and animation presets. Plugins are registered in JavaScript/TypeScript and can be shared as npm packages:

```ts
import { registerPlugin } from "zumotion";

registerPlugin({
  name: "my-motion-pack",
  version: "1.0.0",
  easings: {
    "smooth-step": (t) => t * t * (3 - 2 * t),
  },
  presets: {
    gentleFade: (options = {}) => ({
      type: "Animation",
      tracks: [{
        type: "AnimationTrack",
        property: "opacity",
        from: { kind: "number", value: 0 },
        to: { kind: "number", value: 1 },
      }],
      duration: options.duration ?? 1,
      easing: options.easing ?? "smooth-step",
      delay: options.delay ?? 0,
      repeat: options.repeat ?? 1,
    }),
  },
});
```

Plugin API:

- `registerPlugin(plugin)`: register a uniquely named plugin with a semantic version.
- `unregisterPlugin(name)`: remove a plugin.
- `getPlugin(name)` and `listPlugins()`: inspect registered plugins.
- `resolvePreset(name, options)`: create an animation from a registered preset.
- Plugin easing curves are available to the animation evaluator and semantic validator after registration.

## Standard animation library

Load the built-in preset pack once, then create reusable animation nodes:

```ts
import { loadStandardLibrary, createPresetAnimation } from "zumotion";

loadStandardLibrary();
const intro = createPresetAnimation("fadeIn", { duration: 1, delay: 0.2 });
const entrance = createPresetAnimation("slideInLeft");
```

Built-in presets: `fadeIn`, `fadeOut`, `slideInLeft`, `slideInRight`, `slideInUp`, `popIn`, `zoomIn` and `pulse`. Presets return normal Zumotion animation nodes, so they can be attached to elements or combined by applications using the public AST API.

The plugin API currently runs in the host JavaScript/TypeScript environment; it does not execute arbitrary plugin code embedded in untrusted `.zum` files.


## Documentation, examples, and templates

- [Documentation](docs/README.md) — getting started, language reference, and CLI guide.
- [Examples](examples/) — runnable `.zum` motion-graphics projects, including kinetic typography and a brand intro.
- [Templates](templates/README.md) — starter projects for blank compositions and social-media intros.

## Other language integrations

The compiler and renderer are currently implemented in TypeScript. The [Python, Rust, and C++ integration examples](integrations/README.md) demonstrate how to call the existing Zumotion CLI from those languages. They are CLI bridges, not separate native compilers or rendering engines.

## Developer language and SDKs

- **Scripting API:** variables, constants, functions, components, arrays, objects, expressions, conditions, loops, events and named keyframes. See [Scripting Language Reference](docs/language-reference.md#scripting-language-api-new).
- **Syntax highlighting:** VS Code/TextMate grammar and language configuration are in [editors/vscode](editors/vscode).
- **Python SDK:** install from [python-sdk](python-sdk/README.md) to create, validate, preview, render and export projects from Python. Requires the Zumotion CLI on PATH.

Note: the scripting runtime is currently a separate TypeScript API; the original `.zum` project parser has not yet been extended to embed script blocks inside scenes.

