# Zumotion

**Zumotion** is an easy-to-read programming language for motion graphics and video projects.

> Motion. Made Simple.

## Project status

Zumotion is in early development. Version **0.1.0** provides the first lexer, parser, AST and command-line syntax check. It does not render video yet.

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
            opacity: 0
            y: 100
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

## Syntax overview

- `project "Name"` declares the project.
- `settings { ... }` configures the composition.
- `scene "Name" { ... }` groups visual elements.
- `text`, `shape`, `image`, `video`, and `audio` declare elements.
- `as name` assigns an element identifier.
- `animate { ... }` declares animation properties.
- `export { ... }` describes the intended output.
- `// comment` starts a single-line comment.

Properties use the consistent `name: value` form. Durations use seconds, for example `1.5s`.

## Install and run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run build
node dist/cli.js examples/hello.zum
```

During development:

```bash
npm run dev -- examples/hello.zum
```

## Current limitations

- The parser builds an AST; it does not render frames or export MP4.
- Animation blocks currently parse property declarations; keyframe semantics will be added in a later version.
- Semantic validation (unknown properties, duplicate names, invalid dimensions) is not implemented yet.

## Roadmap

- [x] Lexer and source locations
- [x] Parser and AST
- [x] CLI syntax inspection
- [ ] Semantic validation and useful diagnostics
- [ ] Animation/keyframe model
- [ ] Frame runtime
- [ ] Renderer and video export

## License

MIT