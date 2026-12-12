export { tokenize } from "./lexer.js";
export { parse } from "./parser.js";
export { validate, assertValid, ZumotionSemanticError } from "./semantic.js";
export type * from "./ast.js";
export { ZumotionSyntaxError } from "./token.js";
export { renderSceneSvg } from "./renderer.js";
export { exportVideo, getExportSettings, type ExportOptions, type ExportResult, type VideoFormat } from "./export.js";
export { applyEasing, type EasingName, interpolateColor, interpolateNumber, interpolateValue, evaluateAnimation, type AnimatedValues } from "./animation/index.js";
import { tokenize } from "./lexer.js";
import { parse } from "./parser.js";
import { assertValid } from "./semantic.js";
export function compile(source: string) { return assertValid(parse(tokenize(source))); }

export { createTimeline, type Timeline, type TimelineScene } from "./timeline.js";

export { registerPlugin, unregisterPlugin, getPlugin, listPlugins, resolvePreset, resolvePluginEasing, type ZumotionPlugin, type EasingFunction, type AnimationPreset, type AnimationPresetOptions } from "./plugins.js";
export { animationPresets, createPresetAnimation, loadStandardLibrary } from "./standard-library.js";

export { compileScript, runScript, type ScriptResult } from "./scripting.js";
