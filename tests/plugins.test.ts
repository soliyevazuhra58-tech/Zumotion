import { afterEach, describe, expect, it } from "vitest";
import { getPlugin, listPlugins, registerPlugin, resolvePluginEasing, resolvePreset, unregisterPlugin } from "../src/plugins.js";
import { createPresetAnimation, loadStandardLibrary } from "../src/standard-library.js";

afterEach(() => { unregisterPlugin("test-plugin"); });

describe("plugin system", () => {
  it("registers, lists and unregisters plugins", () => {
    registerPlugin({ name: "test-plugin", version: "1.0.0", easings: { "soft-step": (t) => t * t }, presets: {
      custom: () => ({ type: "Animation", tracks: [], duration: 1, easing: "linear" }),
    } });
    expect(getPlugin("test-plugin")?.version).toBe("1.0.0");
    expect(listPlugins().some((plugin) => plugin.name === "test-plugin")).toBe(true);
    expect(resolvePluginEasing("soft-step")?.(0.5)).toBe(0.25);
    expect(resolvePreset("custom").duration).toBe(1);
    expect(unregisterPlugin("test-plugin")).toBe(true);
    expect(getPlugin("test-plugin")).toBeUndefined();
  });
  it("rejects duplicate and invalid plugins", () => {
    registerPlugin({ name: "test-plugin", version: "1.0.0" });
    expect(() => registerPlugin({ name: "test-plugin", version: "1.0.0" })).toThrow(/already registered/);
    expect(() => registerPlugin({ name: "bad", version: "1" })).toThrow(/semantic version/);
  });
  it("provides standard animation presets", () => {
    loadStandardLibrary();
    const fade = createPresetAnimation("fadeIn");
    expect(fade.tracks[0]).toMatchObject({ property: "opacity", from: { value: 0 }, to: { value: 1 } });
    expect(fade.duration).toBe(0.6);
    expect(resolvePreset("popIn").tracks[0]?.property).toBe("scale");
    expect(() => loadStandardLibrary()).not.toThrow();
  });
});
