# Zumotion Documentation

Zumotion is a small domain-specific language (DSL) for describing motion-graphics scenes. The TypeScript package currently provides the lexer, parser, semantic validation, timeline, SVG frame renderer, video export pipeline, plugins, and CLI.

## Guides

- [Getting started](getting-started.md)
- [Language reference](language-reference.md)
- [CLI reference](cli.md)
- [Multi-language integrations](../integrations/README.md)

## Current architecture

The TypeScript implementation is the canonical compiler/runtime. Python, Rust, and C++ examples in this repository are CLI integration examples: they invoke the installed `zumotion` executable. They are not separate native compilers or SDKs yet.

## Run an example

From the repository root after installing dependencies:

```sh
npm install
npm run build
node dist/cli.js preview examples/hello.zum
```
