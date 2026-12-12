import type { AnimationNode, Value } from "./ast.js";

export type EasingFunction = (progress: number) => number;
export interface AnimationPresetOptions { duration?: number; easing?: string; delay?: number; repeat?: number | "infinite"; }
export type AnimationPreset = (options?: AnimationPresetOptions) => AnimationNode;
export interface ZumotionPlugin {
  name: string;
  version: string;
  easings?: Record<string, EasingFunction>;
  presets?: Record<string, AnimationPreset>;
}
const plugins = new Map<string, ZumotionPlugin>();

function validatePlugin(plugin: ZumotionPlugin): void {
  if (!plugin.name.trim()) throw new Error("Plugin name cannot be empty.");
  if (!/^\d+\.\d+\.\d+$/.test(plugin.version)) throw new Error(`Plugin "${plugin.name}" must use a semantic version (for example 1.0.0).`);
  for (const [name, easing] of Object.entries(plugin.easings ?? {})) {
    if (!/^[a-z][A-Za-z0-9-]*$/.test(name) || typeof easing !== "function") throw new Error(`Invalid easing "${name}" in plugin "${plugin.name}".`);
  }
  for (const [name, preset] of Object.entries(plugin.presets ?? {})) {
    if (!/^[a-z][A-Za-z0-9-]*$/.test(name) || typeof preset !== "function") throw new Error(`Invalid animation preset "${name}" in plugin "${plugin.name}".`);
  }
}
export function registerPlugin(plugin: ZumotionPlugin): void {
  validatePlugin(plugin);
  if (plugins.has(plugin.name)) throw new Error(`Plugin "${plugin.name}" is already registered.`);
  plugins.set(plugin.name, Object.freeze({ ...plugin }));
}
export function unregisterPlugin(name: string): boolean { return plugins.delete(name); }
export function getPlugin(name: string): ZumotionPlugin | undefined { return plugins.get(name); }
export function listPlugins(): ReadonlyArray<Pick<ZumotionPlugin, "name" | "version">> {
  return [...plugins.values()].map(({ name, version }) => ({ name, version }));
}
export function resolvePluginEasing(name: string): EasingFunction | undefined {
  for (const plugin of plugins.values()) if (plugin.easings?.[name]) return plugin.easings[name];
  return undefined;
}
export function hasEasing(name: string): boolean {
  return ["linear", "ease", "ease-in", "ease-out", "ease-in-out", "back-out", "bounce-out", "elastic-out"].includes(name)
    || Boolean(resolvePluginEasing(name));
}
export function resolvePreset(name: string, options?: AnimationPresetOptions): AnimationNode {
  for (const plugin of plugins.values()) {
    const preset = plugin.presets?.[name];
    if (preset) return preset(options);
  }
  throw new Error(`Unknown animation preset "${name}".`);
}
export function value(kind: Value["kind"], input: string | number): Value {
  return { kind, value: input } as Value;
}
