import { describe, expect, it } from "vitest";
import { compile, createTimeline } from "../src/index.js";

const source = `project "Timeline"
settings {
  width: 1920
  height: 1080
  fps: 30
  duration: 5s
}
scene "Intro" at 0s for 2s {
  text "Hello" as title { position: center }
}
scene "Middle" for 1.5s {
  text "Wait" as label { position: center }
}
scene "Outro" at 6s for 2s {
  text "Bye" as ending { position: center }
}
export { format: "mp4" }`;

describe("scene timeline", () => {
  it("parses explicit scene start and duration", () => {
    const project = compile(source);
    expect(project.scenes[0]?.start).toBe(0);
    expect(project.scenes[0]?.duration).toBe(2);
  });

  it("places untimed scenes after the previous scene and sorts by start", () => {
    const timeline = createTimeline(compile(source));
    expect(timeline.scenes.map((scene) => [scene.name, scene.start, scene.end])).toEqual([
      ["Intro", 0, 2],
      ["Middle", 2, 3.5],
      ["Outro", 6, 8],
    ]);
    expect(timeline.duration).toBe(8);
  });

  it("rejects zero-length scene durations", () => {
    expect(() => compile(source.replace("for 2s", "for 0s"))).toThrow(/duration must be greater than zero/);
  });
});
