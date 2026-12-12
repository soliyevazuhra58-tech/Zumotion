import { describe, expect, it } from "vitest";
import type { AnimationNode } from "../src/ast.js";
import { applyEasing, evaluateAnimation, interpolateColor, interpolateNumber } from "../src/index.js";

const animation: AnimationNode = {
  type: "Animation",
  duration: 2,
  easing: "linear",
  tracks: [
    { type: "AnimationTrack", property: "x", from: { kind: "number", value: 0 }, to: { kind: "number", value: 100 } },
    { type: "AnimationTrack", property: "color", from: { kind: "color", value: "#000000" }, to: { kind: "color", value: "#ffffff" } },
  ],
};

describe("Zumotion animation engine", () => {
  it("interpolates numeric values and clamps progress", () => {
    expect(interpolateNumber(10, 30, 0.5)).toBe(20);
    expect(interpolateNumber(10, 30, -1)).toBe(10);
    expect(interpolateNumber(10, 30, 2)).toBe(30);
  });

  it("interpolates hex colors", () => {
    expect(interpolateColor("#000", "#fff", 0.5)).toBe("#808080");
    expect(interpolateColor("#000000", "#ffffff", 1)).toBe("#ffffff");
  });

  it("returns exact easing endpoints", () => {
    for (const name of ["linear", "ease", "ease-in", "ease-out", "ease-in-out", "back-out", "bounce-out", "elastic-out"]) {
      expect(applyEasing(name, 0)).toBeCloseTo(0);
      expect(applyEasing(name, 1)).toBeCloseTo(1);
    }
  });

  it("evaluates all tracks at a timestamp in seconds", () => {
    expect(evaluateAnimation(animation, 1)).toEqual({ x: 50, color: "#808080" });
    expect(evaluateAnimation(animation, 3)).toEqual({ x: 100, color: "#ffffff" });
    expect(evaluateAnimation(animation, -1)).toEqual({ x: 0, color: "#000000" });
  });

  it("rejects invalid durations, times and easing names", () => {
    expect(() => evaluateAnimation({ ...animation, duration: 0 }, 1)).toThrow(/positive finite/);
    expect(() => evaluateAnimation(animation, Number.NaN)).toThrow(/finite number/);
    expect(() => evaluateAnimation({ ...animation, easing: "unknown" }, 1)).toThrow(/Unknown easing/);
  });
});
