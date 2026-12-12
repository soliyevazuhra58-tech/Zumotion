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

  it("supports delayed, repeated and alternating animations", () => {
    const controlled: AnimationNode = { ...animation, delay: 0.5, repeat: 2, direction: "alternate" };
    expect(evaluateAnimation(controlled, 0.25).x).toBe(0);
    expect(evaluateAnimation(controlled, 1).x).toBe(25);
    expect(evaluateAnimation(controlled, 2).x).toBe(75);
    expect(evaluateAnimation(controlled, 2.5).x).toBe(100);
    expect(evaluateAnimation(controlled, 3).x).toBe(75);
    expect(evaluateAnimation(controlled, 4).x).toBe(25);
    expect(evaluateAnimation(controlled, 4.5).x).toBe(0);
  });

  it("supports reverse and infinite repeat modes", () => {
    expect(evaluateAnimation({ ...animation, direction: "reverse" }, 0).x).toBe(100);
    expect(evaluateAnimation({ ...animation, repeat: "infinite" }, 5).x).toBe(50);
  });

  it("rejects invalid delay and repeat settings", () => {
    expect(() => evaluateAnimation({ ...animation, delay: -1 }, 0)).toThrow(/delay/);
    expect(() => evaluateAnimation({ ...animation, repeat: 0 }, 0)).toThrow(/repeat/);
  });

  it("interpolates multiple keyframes over the animation duration", () => {
    const keyed: AnimationNode = {
      ...animation,
      keyframes: [
        { type: "Keyframe", time: 0, properties: [{ type: "Property", name: "x", value: { kind: "number", value: 0 } }] },
        { type: "Keyframe", time: 1, properties: [{ type: "Property", name: "x", value: { kind: "number", value: 200 } }] },
        { type: "Keyframe", time: 2, properties: [{ type: "Property", name: "x", value: { kind: "number", value: 800 } }] },
      ],
    };
    expect(evaluateAnimation(keyed, 0.5).x).toBe(100);
    expect(evaluateAnimation(keyed, 1).x).toBe(200);
    expect(evaluateAnimation(keyed, 1.5).x).toBe(500);
    expect(evaluateAnimation(keyed, 2).x).toBe(800);
  });

  it("rejects invalid durations, times and easing names", () => {
    expect(() => evaluateAnimation({ ...animation, duration: 0 }, 1)).toThrow(/positive finite/);
    expect(() => evaluateAnimation(animation, Number.NaN)).toThrow(/finite number/);
    expect(() => evaluateAnimation({ ...animation, easing: "unknown" }, 1)).toThrow(/Unknown easing/);
  });
});
