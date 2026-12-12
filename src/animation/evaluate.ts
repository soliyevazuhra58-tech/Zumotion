import type { AnimationNode } from "../ast.js";
import { applyEasing } from "./easing.js";
import { interpolateValue } from "./interpolate.js";

export type AnimatedValues = Record<string, number | string>;

/** Evaluates animation tracks at a timestamp in seconds, including delay and repeat modes. */
export function evaluateAnimation(animation: AnimationNode, elapsedSeconds: number): AnimatedValues {
  if (!Number.isFinite(animation.duration) || animation.duration <= 0) {
    throw new RangeError("Animation duration must be a positive finite number.");
  }
  if (!Number.isFinite(elapsedSeconds)) {
    throw new TypeError("Animation time must be a finite number.");
  }
  const delay = animation.delay ?? 0;
  const repeat = animation.repeat ?? 1;
  const direction = animation.direction ?? "normal";
  if (!Number.isFinite(delay) || delay < 0) throw new RangeError("Animation delay must be a non-negative finite number.");
  if (repeat !== "infinite" && (!Number.isInteger(repeat) || repeat < 1)) {
    throw new RangeError("Animation repeat must be a positive integer or infinite.");
  }
  if (!["normal", "reverse", "alternate", "alternate-reverse"].includes(direction)) {
    throw new RangeError(`Unknown animation direction "${direction}".`);
  }

  const activeTime = elapsedSeconds - delay;
  const completed = repeat !== "infinite" && activeTime >= animation.duration * repeat;
  const beforeStart = activeTime < 0;
  const iteration = beforeStart ? 0 : completed ? repeat - 1 : Math.floor(activeTime / animation.duration);
  const rawProgress = beforeStart ? 0 : completed ? 1 : (activeTime / animation.duration) - iteration;
  const reversed = direction === "reverse"
    || (direction === "alternate" && iteration % 2 === 1)
    || (direction === "alternate-reverse" && iteration % 2 === 0);
  const progress = reversed ? 1 - rawProgress : rawProgress;
  const easedProgress = applyEasing(animation.easing, progress);
  const values: AnimatedValues = {};
  for (const track of animation.tracks) {
    values[track.property] = interpolateValue(track.from, track.to, easedProgress);
  }
  return values;
}
