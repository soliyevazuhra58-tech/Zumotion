import { resolvePluginEasing } from "../plugins.js";

export type EasingName =
  | "linear"
  | "ease"
  | "ease-in"
  | "ease-out"
  | "ease-in-out"
  | "back-out"
  | "bounce-out"
  | "elastic-out";

function cubicBezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  const sample = (a: number, b: number, t: number) =>
    3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  const slope = (a: number, b: number, t: number) =>
    3 * (1 - t) ** 2 * a + 6 * (1 - t) * t * (b - a) + 3 * t ** 2 * (1 - b);

  let t = x;
  for (let i = 0; i < 8; i++) {
    const error = sample(x1, x2, t) - x;
    const derivative = slope(x1, x2, t);
    if (Math.abs(error) < 1e-7 || Math.abs(derivative) < 1e-7) break;
    t = Math.min(1, Math.max(0, t - error / derivative));
  }
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20 && Math.abs(sample(x1, x2, t) - x) > 1e-7; i++) {
    t = (low + high) / 2;
    if (sample(x1, x2, t) < x) low = t;
    else high = t;
  }
  return sample(y1, y2, t);
}

function bounceOut(t: number): number {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
}

/** Maps normalized progress (0..1) through a named easing curve. */
export function applyEasing(name: string, progress: number): number {
  if (!Number.isFinite(progress)) throw new TypeError("Animation progress must be a finite number.");
  const t = Math.min(1, Math.max(0, progress));
  switch (name) {
    case "linear": return t;
    case "ease": return cubicBezier(0.25, 0.1, 0.25, 1, t);
    case "ease-in": return cubicBezier(0.42, 0, 1, 1, t);
    case "ease-out": return cubicBezier(0, 0, 0.58, 1, t);
    case "ease-in-out": return cubicBezier(0.42, 0, 0.58, 1, t);
    case "back-out": {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
    }
    case "bounce-out": return bounceOut(t);
    case "elastic-out":
      if (t === 0 || t === 1) return t;
      return 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
    default: {
      const custom = resolvePluginEasing(name);
      if (custom) {
        const result = custom(t);
        if (!Number.isFinite(result)) throw new RangeError(`Plugin easing "${name}" returned a non-finite value.`);
        return result;
      }
      throw new RangeError(`Unknown easing "${name}".`);
    }
  }
}
