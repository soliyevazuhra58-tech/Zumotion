import { describe, expect, it } from "vitest";
import { compile, parse, tokenize, validate } from "../src/index.js";

const source = `project "Test"
settings {
  width: 1920
  height: 1080
  fps: 60
  duration: 5s
}
scene "Intro" {
  text "Hello" as title {
    position: center
    size: 72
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
}`;

describe("Zumotion lexer", () => {
  it("recognizes identifiers, strings, numbers, durations and colors", () => {
    const tokens = tokenize('project "Demo" width: 1920 duration: 2.5s color: #ffffff');
    expect(tokens.map((token) => token.type)).toContain("duration");
    expect(tokens.map((token) => token.type)).toContain("color");
    expect(tokens.map((token) => token.type)).toContain("number");
    expect(tokens.at(-1)?.type).toBe("eof");
  });
  it("recognizes the animation separator keyword", () => {
    expect(tokenize("opacity: 0 to 1").map((token) => token.value)).toContain("to");
  });
  it("reports unterminated strings with a source location", () => {
    expect(() => tokenize('project "broken')).toThrow(/Unterminated string/);
  });
});

describe("Zumotion parser and compiler", () => {
  it("parses a complete project and its animation tracks", () => {
    const ast = compile(source);
    expect(ast.type).toBe("Project");
    expect(ast.name).toBe("Test");
    expect(ast.scenes[0]?.name).toBe("Intro");
    expect(ast.scenes[0]?.elements[0]?.name).toBe("title");
    expect(ast.scenes[0]?.elements[0]?.animations[0]?.tracks).toHaveLength(2);
    expect(ast.scenes[0]?.elements[0]?.animations[0]?.duration).toBe(1);
  });
  it("parses delay, repeat and animation direction controls", () => {
    const advanced = source.replace("duration: 1s", "duration: 1s\n      delay: 0.5s\n      repeat: 3\n      direction: alternate");
    const animation = compile(advanced).scenes[0]!.elements[0]!.animations[0]!;
    expect(animation.delay).toBe(0.5);
    expect(animation.repeat).toBe(3);
    expect(animation.direction).toBe("alternate");
  });
  it("parses keyframe blocks with multiple properties", () => {
    const keyed = source.replace("opacity: 0 to 1\n      y: 100 to 0", `keyframe 0s {
        opacity: 0
        y: 100
      }
      keyframe 1s {
        opacity: 1
        y: 0
      }`);
    const animation = compile(keyed).scenes[0]!.elements[0]!.animations[0]!;
    expect(animation.keyframes).toHaveLength(2);
    expect(animation.keyframes?.[1]?.properties).toHaveLength(2);
  });
  it("accepts infinite animation repetition", () => {
    const animation = compile(source.replace("duration: 1s", "duration: 1s\n      repeat: infinite")).scenes[0]!.elements[0]!.animations[0]!;
    expect(animation.repeat).toBe("infinite");
  });
  it("parses project audio tracks and their controls", () => {
    const withAudio = source.replace('scene "Intro"', `audio "music.mp3" as soundtrack {
  start: 0.5s
  duration: 4s
  volume: 0.7
  fadeIn: 1s
  fadeOut: 0.5s
}
scene "Intro"`);
    const track = compile(withAudio).audio[0]!;
    expect(track.source).toBe("music.mp3");
    expect(track.name).toBe("soundtrack");
    expect(track.properties.map((property) => property.name)).toEqual(["start", "duration", "volume", "fadeIn", "fadeOut"]);
  });
  it("rejects invalid audio volume and fade lengths", () => {
    const invalid = source.replace('scene "Intro"', `audio "music.mp3" as soundtrack {
  duration: 2s
  volume: 1.5
  fadeIn: 3s
}
scene "Intro"`);
    expect(() => compile(invalid)).toThrow(/volume/);
    expect(() => compile(invalid)).toThrow(/fadeIn/);
  });
  it("rejects projects without a scene", () => {
    const noScene = `project "Empty"
settings { width: 100 height: 100 fps: 30 duration: 2s }
export { format: "mp4" }`;
    expect(() => compile(noScene)).toThrow(/at least one scene/);
  });
  it("rejects animation declarations without the to keyword", () => {
    expect(() => compile(source.replace("opacity: 0 to 1", "opacity: 0 from 1"))).toThrow(/Expected "to"/);
  });
  it("reports semantic problems", () => {
    const invalid = source.replace("width: 1920", "width: -1").replace("ease-out", "super-fast");
    expect(() => compile(invalid)).toThrow(/positive number/);
    expect(() => compile(invalid)).toThrow(/Unknown easing/);
  });
  it("returns no diagnostics for a valid project", () => {
    expect(validate(parse(tokenize(source)))).toEqual([]);
  });
});
