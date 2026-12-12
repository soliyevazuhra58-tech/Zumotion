import type { ProjectNode } from "./ast.js";

export interface TimelineScene {
  name: string;
  start: number;
  end: number;
  duration: number;
  index: number;
}
export interface Timeline {
  scenes: TimelineScene[];
  duration: number;
}

/** Resolve explicit scene timing and place untimed scenes sequentially. */
export function createTimeline(project: ProjectNode): Timeline {
  const projectDuration = Number(project.settings.find((p) => p.name === "duration")?.value.value ?? 5);
  if (!Number.isFinite(projectDuration) || projectDuration <= 0) {
    throw new Error("Project duration must be a positive number.");
  }
  let cursor = 0;
  const scenes = project.scenes.map((scene, index) => {
    const duration = scene.duration ?? projectDuration;
    const start = scene.start ?? cursor;
    if (!Number.isFinite(start) || start < 0) throw new Error(`Scene "${scene.name}" has an invalid start time.`);
    if (!Number.isFinite(duration) || duration <= 0) throw new Error(`Scene "${scene.name}" has an invalid duration.`);
    const end = start + duration;
    cursor = Math.max(cursor, end);
    return { name: scene.name, start, end, duration, index };
  }).sort((a, b) => a.start - b.start || a.index - b.index);
  return { scenes, duration: Math.max(projectDuration, ...scenes.map((scene) => scene.end)) };
}
