# Language Integrations

Zumotion's compiler and renderer are currently implemented in TypeScript. These examples show how other languages can automate the existing CLI without pretending that native SDKs already exist.

## Available examples

- [Python](python/)
- [Rust](rust/)
- [C++](cpp/)

## Prerequisites

1. Build or install Zumotion.
2. Make sure the `zumotion` executable is available on your `PATH`.
3. Run the example from its language folder.

## Roadmap

A future native integration could expose a stable JSON interface or a C ABI. Until that interface exists, the CLI is the supported interoperability boundary. The Rust and C++ folders are starter wrappers, not native rendering engines.
