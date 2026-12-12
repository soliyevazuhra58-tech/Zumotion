import { describe, expect, it } from "vitest";
import { compile, tokenize } from "../src/index.js";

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
      opacity: 0
      duration: 1s
    }
  }
}
export {
  format: "mp4"
}`;

describe("Zumotion lexer", () => {
  it("recognizes identifiers, strings, numbers, durations and colors", () => {
    const tokens = tokenize('project "Demo" width: 1920 duration: 2.5s color: "#ffffff"');
    expect(tokens.map((token) => token.type)).toContain("duration");
    expect(tokens.map((token) => token.type)).toContain("color");
    expect(tokens.map((token) => token.type)).toContain("number");
    expect(tokens.at(-1)?.type).toBe("eof");
  });

  it("reports unterminated strings with a source location", () => {
    expect(() => tokenize('project "broken')).toThrow(/Unterminated string/);
  });
});

describe("Zumotion parser", () => {
  it("parses a complete project into an AST", () => {
    const ast = compile(source);
    expect(ast.type).toBe("Project");
    expect(ast.name).toBe("Test");
    expect(ast.scenes[0]?.name).toBe("Intro");
    expect(ast.scenes[0]?.elements[0]?.name).toBe("title");
    expect(ast.scenes[0]?.elements[0]?.animations).toHaveLength(1);
  });

  it("rejects projects without a scene", () => {
    const noScene = `project "Empty"
settings { width: 100 }
export { format: "mp4" }`;
    expect(() => compile(noScene)).toThrow(/at least one scene/);
  });
});