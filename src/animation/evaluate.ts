import type { AnimationNode } from "../ast.js";
import { applyEasing } from "./easing.js";
import { interpolateValue } from "./interpolate.js";

export type AnimatedValues = Record<string, number | string>;

/**
 * Evaluates every property track at a timestamp measured in seconds from
 * the beginning of the animation. Progress is clamped to the animation range.
 */
export function evaluateAnimation(animation: AnimationNode, elapsedSeconds: number): AnimatedValues {
  if (!Number.isFinite(animation.duration) || animation.duration <= 0) {
    throw new RangeError("Animation duration must be a positive finite number.");
  }
  if (!Number.isFinite(elapsedSeconds)) {
    throw new TypeError("Animation time must be a finite number.");
  }

  const progress = Math.min(1, Math.max(0, elapsedSeconds / animation.duration));
  const easedProgress = applyEasing(animation.easing, progress);
  const values: AnimatedValues = {};
  for (const track of animation.tracks) {
    values[track.property] = interpolateValue(track.from, track.to, easedProgress);
  }
  return values;
}
