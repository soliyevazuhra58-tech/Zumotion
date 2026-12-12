# Zumotion

**Zumotion** is a readable programming language for motion graphics and video projects.

> Motion. Made Simple.

## Project status

Zumotion is in early development. Version **0.3.0** includes a lexer, parser, semantic validation, an animation engine and an SVG scene renderer for text, shapes and images. Video encoding is not implemented yet.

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

The compiler validates syntax and selected semantic rules but does not render frames or export media. Timeline scheduling, frame evaluation and rendering are planned next.

## Roadmap

- [x] Lexer and source locations
- [x] Parser and AST
- [x] CLI syntax inspection
- [x] Semantic validation
- [x] Animation track syntax
- [ ] Timeline and frame evaluation
- [ ] Renderer and video export

## License

MIT
