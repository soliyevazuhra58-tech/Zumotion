# Getting Started

## Requirements

- Node.js 20 or newer
- npm

## Install and build from source

```sh
npm install
npm run build
```

## Create a project

Save this as `main.zum`:

```zum
project "My First Motion"

settings {
    width: 1920
    height: 1080
    fps: 60
    duration: 4s
    background: "#101014"
}

scene "Intro" {
    text "Hello Zumotion" as heading {
        position: center
        font: "Inter"
        size: 96
        color: "#FFFFFF"

        animate {
            opacity: 0 to 1
            y: 80 to 0
            duration: 1s
            easing: ease-out
        }
    }
}

export {
    format: "mp4"
    output: "intro.mp4"
}
```

## Preview the timeline

```sh
node dist/cli.js preview main.zum
```

## Render a frame

```sh
node dist/cli.js render main.zum --time 0.5 --output frame.svg
```

## Export a video

```sh
node dist/cli.js build main.zum --output intro.mp4 --format mp4
```

See [CLI reference](cli.md) for all supported commands.
