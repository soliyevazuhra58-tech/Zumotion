# Zumotion Language Reference

This page documents the syntax demonstrated by the current parser. It is not a promise that every planned feature is already implemented.

## Project

Every source file starts with a project declaration:

```zum
project "Project name"
```

## Settings

```zum
settings {
    width: 1920
    height: 1080
    fps: 60
    duration: 5s
    background: "#101014"
}
```

## Scenes and text

```zum
scene "Intro" {
    text "Hello" as title {
        position: center
        font: "Inter"
        size: 100
        color: "#FFFFFF"
    }
}
```

## Animation

Use `to` for a value transition:

```zum
animate {
    opacity: 0 to 1
    y: 100 to 0
    duration: 1s
    easing: ease-out
}
```

## Export

```zum
export {
    format: "mp4"
    output: "video.mp4"
}
```

For the authoritative syntax, inspect the parser and language tests in `src/parser.ts` and `tests/language.test.ts`. Unsupported syntax should be treated as a feature request, not assumed to work.
