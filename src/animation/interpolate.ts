import type { Value } from "../ast.js";

function clampProgress(progress: number): number {
  if (!Number.isFinite(progress)) throw new TypeError("Interpolation progress must be a finite number.");
  return Math.min(1, Math.max(0, progress));
}

export function interpolateNumber(from: number, to: number, progress: number): number {
  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    throw new TypeError("Interpolation endpoints must be finite numbers.");
  }
  const t = clampProgress(progress);
  return from + (to - from) * t;
}

function parseHexColor(color: string): [number, number, number, number] {
  const hex = color.replace(/^#/, "");
  if (!/^(?:[\da-fA-F]{3}|[\da-fA-F]{6}|[\da-fA-F]{8})$/.test(hex)) {
    throw new TypeError(`Unsupported color "${color}". Use #RGB, #RRGGBB or #RRGGBBAA.`);
  }
  const expanded = hex.length === 3
    ? [...hex].map((part) => part + part).join("") + "ff"
    : hex.length === 6 ? hex + "ff" : hex;
  return [
    Number.parseInt(expanded.slice(0, 2), 16),
    Number.parseInt(expanded.slice(2, 4), 16),
    Number.parseInt(expanded.slice(4, 6), 16),
    Number.parseInt(expanded.slice(6, 8), 16),
  ];
}

export function interpolateColor(from: string, to: string, progress: number): string {
  const a = parseHexColor(from);
  const b = parseHexColor(to);
  const t = clampProgress(progress);
  const channels = a.map((value, index) =>
    Math.round(value + ((b[index] ?? value) - value) * t),
  );
  const hex = channels.map((value) => value.toString(16).padStart(2, "0")).join("");
  return channels[3] === 255 ? `#${hex.slice(0, 6)}` : `#${hex}`;
}

/** Interpolates the numeric or color values supported by Zumotion animation tracks. */
export function interpolateValue(from: Value, to: Value, progress: number): number | string {
  if (from.kind !== to.kind) throw new TypeError("Animation endpoints must have matching value types.");
  if (from.kind === "number" && to.kind === "number") {
    return interpolateNumber(from.value, to.value, progress);
  }
  if (from.kind === "color" && to.kind === "color") {
    return interpolateColor(from.value, to.value, progress);
  }
  throw new TypeError("Only numeric and color values can be interpolated.");
}
