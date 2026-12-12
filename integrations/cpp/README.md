# C++ CLI Bridge

This example uses the C++ standard library to launch the installed Zumotion CLI. It is an interoperability starter, not a native C++ rendering engine.

Build:

```sh
cmake -S . -B build
cmake --build build
./build/zumotion-cpp-bridge ../../examples/hello.zum 0.5 frame.svg
```
