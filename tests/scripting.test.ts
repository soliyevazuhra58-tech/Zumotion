import { describe, expect, it } from "vitest";
import { compileScript, runScript } from "../src/scripting.js";

describe("Zumotion scripting language", () => {
  it("supports variables, constants, arrays, objects and expressions", () => {
    const result = runScript(`let count = 2; const values = [1, 2, 3]; let state = { total: count * 4 + values[2] }; state.total = state.total + 1; return state.total;`);
    expect(result.value).toBe(12);
  });
  it("supports functions and reusable components", () => {
    const result = runScript(`fn double(x) { return x * 2; } component Label(text) { return { caption: text }; } let answer = double(21); let card = Label("Hello"); return [answer, card.value.caption];`);
    expect(result.value).toEqual([42, "Hello"]);
  });
  it("supports conditions and for loops", () => {
    const result = runScript(`let sum = 0; for (n in [1, 2, 3, 4]) { if (n > 2) { sum = sum + n; } } return sum;`);
    expect(result.value).toBe(7);
  });
  it("supports while loops with a safety limit", () => {
    const result = runScript(`let i = 0; while (i < 4) { i = i + 1; } return i;`);
    expect(result.value).toBe(4);
  });
  it("registers events and evaluates keyframe expressions", () => {
    const result = runScript(`let distance = 120; on click { let clicked = true; } keyframes move { 0s { x: 0; opacity: 0; } 1s { x: distance; opacity: 1; } }`);
    expect(result.events.click).toHaveLength(1);
    expect(result.keyframes.move).toEqual([{ time: 0, properties: { x: 0, opacity: 0 } }, { time: 1, properties: { x: 120, opacity: 1 } }]);
  });
  it("rejects malformed expressions", () => {
    expect(() => compileScript("let value = ;")).toThrow();
  });
  it("prevents reassignment of constants", () => {
    expect(() => runScript("const fixed = 3; fixed = 4;")).toThrow(/constant/);
  });
});
