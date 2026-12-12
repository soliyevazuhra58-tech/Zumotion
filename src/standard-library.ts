import type { AnimationNode, Value } from "./ast.js";
import { registerPlugin, type AnimationPreset, type AnimationPresetOptions } from "./plugins.js";

function number(value: number): Value { return { kind: "number", value }; }
function createPreset(property: string, from: number, to: number, defaults: { duration: number; easing: string }): AnimationPreset {
  return (options: AnimationPresetOptions = {}): AnimationNode => ({
    type: "Animation",
    tracks: [{ type: "AnimationTrack", property, from: number(from), to: number(to) }],
    duration: options.duration ?? defaults.duration,
    easing: options.easing ?? defaults.easing,
    delay: options.delay ?? 0,
    repeat: options.repeat ?? 1,
    direction: "normal",
  });
}
export const animationPresets: Readonly<Record<string, AnimationPreset>> = Object.freeze({
  fadeIn: createPreset("opacity", 0, 1, { duration: 0.6, easing: "ease-out" }),
  fadeOut: createPreset("opacity", 1, 0, { duration: 0.6, easing: "ease-in" }),
  slideInLeft: createPreset("x", -300, 0, { duration: 0.8, easing: "back-out" }),
  slideInRight: createPreset("x", 300, 0, { duration: 0.8, easing: "back-out" }),
  slideInUp: createPreset("y", 300, 0, { duration: 0.8, easing: "back-out" }),
  popIn: createPreset("scale", 0.6, 1, { duration: 0.5, easing: "back-out" }),
  zoomIn: createPreset("scale", 0.2, 1, { duration: 0.7, easing: "ease-out" }),
  pulse: createPreset("scale", 1, 1.08, { duration: 0.8, easing: "ease-in-out" }),
});
let loaded = false;
export function loadStandardLibrary(): void {
  if (loaded) return;
  registerPlugin({ name: "@zumotion/standard", version: "1.0.0", presets: animationPresets });
  loaded = true;
}
export function createPresetAnimation(name: keyof typeof animationPresets | string, options?: AnimationPresetOptions): AnimationNode {
  const preset = animationPresets[name];
  if (!preset) throw new Error(`Unknown standard animation preset "${name}".`);
  return preset(options);
}
