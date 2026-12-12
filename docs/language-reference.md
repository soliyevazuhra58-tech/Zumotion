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


## Scripting language API (new)

Zumotion now also exposes a general-purpose scripting runtime through the TypeScript API. It supports variables (`let` and `const`), functions (`fn`), components (`component`), arrays and objects, arithmetic/comparison/boolean expressions, `if` / `else`, `for` / `in`, `while`, `return`, event handlers (`on click { ... }`) and named keyframe collections.

```ts
import { runScript } from "zumotion";

const result = runScript(`
  const title = "Hello";
  let total = 0;
  fn double(value) { return value * 2; }
  for (number in [1, 2, 3]) {
    total = total + double(number);
  }
  if (total > 10) { total = total + 1; }
  on click { /* register event callback */ }
  keyframes intro {
    0s { opacity: 0; y: 80; }
    1s { opacity: 1; y: 0; }
  }
  return total;
`);
console.log(result.value); // 13
console.log(result.events.click);
console.log(result.keyframes.intro);
```

`compileScript(source)` returns the parsed scripting AST without executing it. `runScript(source)` executes scripts with a 100,000-statement execution budget and a 10,000-iteration limit for each `while` loop. Built-ins currently include `Math`, `min`, `max`, `abs` and `round`.

**Integration boundary:** this scripting runtime is currently exposed as a separate API. The original project-file parser still accepts the project/scene/animation grammar documented above; embedding script blocks directly inside `.zum` scenes is a follow-up integration task. The `keyframes` statement in the scripting runtime returns named keyframe data and does not replace the existing `animate { keyframe ... }` renderer pipeline.

## Editor highlighting

A TextMate grammar and VS Code language configuration are available in `editors/vscode` for `.zum` files. They highlight project syntax and scripting keywords. Open that folder as a VS Code extension project and press F5 to test it.

## Python SDK

An installable Python SDK is available in `python-sdk`. It creates and opens `.zum` projects, validates them, previews timelines, renders SVG frames and exports videos through the installed Zumotion CLI. See [Python SDK](../python-sdk/README.md) for installation and examples. It is a Python API over the official compiler/renderer, not a second independent rendering engine.
