# Zumotion Python SDK

The SDK provides a Python API for creating `.zum` files, validating projects, previewing timelines, rendering SVG frames and exporting videos.

## Requirements

- Python 3.9+
- Node.js 20+
- Zumotion CLI installed and available on `PATH`. From a cloned Zumotion repository, run `npm install` followed by `npm link` (or `npm install -g /path/to/Zumotion`). Once the package is published, `npm install -g zumotion` will also work.

## Install

```bash
pip install ./python-sdk
```

## Example

```python
from zumotion import Project

project = Project.create("demo.zum", '''project "Python Demo"
settings {
  width: 1920
  height: 1080
  fps: 60
  duration: 3s
}
scene "Intro" {
  text "Hello from Python" as title {
    position: center
    size: 90
    color: "#ffffff"
    animate {
      opacity: 0 to 1
      duration: 1s
      easing: ease-out
    }
  }
}
export { format: "mp4" }
''')

ast = project.validate()
print(project.preview())
project.render("frame.svg", time=0.5)
# project.build("demo.mp4", format="mp4")
```

`Project` is a Python interface to the official Zumotion CLI/compiler; it does not duplicate the rendering engine in Python. All paths and arguments are passed as an argument list (not through a shell).
