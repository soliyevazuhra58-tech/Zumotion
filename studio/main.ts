import "./style.css";
import { tokenize } from "../src/lexer";
import { parse } from "../src/parser";
import { assertValid } from "../src/semantic";
import { renderSceneSvg } from "../src/renderer";
import { createTimeline } from "../src/timeline";

const starter = `project "Motion Study"

settings {
  width: 1920
  height: 1080
  fps: 60
  duration: 5s
  background: "#11131a"
}

scene "Intro" {
  shape rounded-rectangle as panel {
    x: 960
    y: 540
    width: 560
    height: 300
    radius: 42
    fill: "linear-gradient(#7658e8, #26b6ad)"
    shadowBlur: 28
    shadowY: 16
  }

  text "Make ideas move." as headline {
    x: 960
    y: 620
    font: "Inter"
    size: 92
    weight: 700
    color: "#ffffff"
    animate {
      opacity: 0 to 1
      y: 620 to 540
      duration: 1.2s
      easing: ease-out
    }
  }
}

export {
  format: "mp4"
  output: "motion-study.mp4"
}`;

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#" aria-label="Zumotion Studio home"><span class="brand-mark">z</span><span>zumotion<span class="brand-muted"> studio</span></span></a>
    <div class="project-name"><span class="live-dot"></span><span id="project-title">Untitled project</span><span class="saved-label">Local workspace</span></div>
    <div class="top-actions"><button class="icon-button" id="theme-toggle" title="Toggle theme" aria-label="Toggle theme">◐</button><button class="export-button" id="download-svg">Export SVG <span>↗</span></button></div>
  </header>
  <main class="workspace">
    <aside class="sidebar">
      <div class="side-heading">PROJECT</div>
      <div class="file-row active"><span class="file-icon">▤</span><span>main.zum</span><span class="file-dots">•••</span></div>
      <div class="side-heading scene-heading">SCENES <span id="scene-count">0</span></div>
      <div id="scene-list" class="scene-list"></div>
      <div class="sidebar-bottom"><div class="avatar">Z</div><div><strong>Zumotion</strong><small>Motion workspace</small></div><span class="more">···</span></div>
    </aside>
    <section class="editor-panel">
      <div class="panel-top"><div class="tab"><span class="code-icon">⌘</span> main.zum <span class="tab-close">×</span></div><div class="editor-tools"><span id="line-count">1 line</span><button id="format-hint" class="quiet-button" title="Insert starter example">Reset example</button></div></div>
      <div class="editor-wrap"><div class="line-numbers" id="line-numbers">1</div><textarea id="code-editor" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Zumotion code editor"></textarea></div>
      <div class="editor-status"><span><i class="status-dot"></i><span id="compile-status">Ready</span></span><span>Zumotion <b>·</b> UTF-8</span></div>
    </section>
    <section class="preview-panel">
      <div class="preview-head"><div><span class="eyebrow">CANVAS</span><h1>Preview</h1></div><div class="preview-controls"><span class="resolution" id="resolution">1920 × 1080</span><button class="icon-button" id="fit-canvas" title="Fit canvas">⛶</button></div></div>
      <div class="canvas-area"><div class="canvas-frame" id="canvas-frame"><div id="canvas-content" class="canvas-content"></div></div><div class="canvas-empty" id="canvas-empty" hidden>Preview will appear here</div></div>
      <div class="transport"><button class="play-button" id="play-toggle" aria-label="Play">▶</button><button class="icon-button small" id="restart" title="Restart">↺</button><div class="time-readout"><strong id="current-time">0.00</strong><span> / </span><span id="total-time">5.00s</span></div><input id="scrubber" type="range" min="0" max="5" step="0.01" value="0" aria-label="Preview time"><span class="fps-label" id="fps-label">60 FPS</span></div>
      <div class="timeline-panel"><div class="timeline-title"><span>TIMELINE</span><span id="timeline-duration">5.00s</span></div><div class="timeline-ruler" id="timeline-ruler"></div><div id="timeline-tracks" class="timeline-tracks"></div></div>
      <div class="preview-footer"><span id="preview-message">Ready to create.</span><span>SVG preview</span></div>
    </section>
  </main>
  <div class="toast" id="toast" role="status"></div>
`;

const editor = document.querySelector<HTMLTextAreaElement>("#code-editor")!;
const canvas = document.querySelector<HTMLDivElement>("#canvas-content")!;
const scrubber = document.querySelector<HTMLInputElement>("#scrubber")!;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
let project: ReturnType<typeof assertValid> | null = null;
let timeline: ReturnType<typeof createTimeline> | null = null;
let activeScene = "";
let currentTime = 0;
let playing = false;
let raf = 0;
let previousFrame = 0;
let lastValidSvg = "";
let toastTimer = 0;

function toast(message: string) {
  const node = $("toast");
  node.textContent = message;
  node.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => node.classList.remove("visible"), 2200);
}
function formatTime(value: number) { return value.toFixed(2); }
function updateLineNumbers() {
  const count = editor.value.split("\n").length;
  $("line-numbers").textContent = Array.from({ length: count }, (_, i) => String(i + 1)).join("\n");
  $("line-count").textContent = count + (count === 1 ? " line" : " lines");
}
function sceneAt(time: number) {
  if (!timeline) return null;
  return timeline.scenes.find((s) => time >= s.start && time < s.end) ?? timeline.scenes[timeline.scenes.length - 1] ?? null;
}
function render(time = currentTime) {
  if (!project || !timeline) return;
  const scene = sceneAt(time);
  if (!scene) return;
  activeScene = scene.name;
  try {
    const svg = renderSceneSvg(project, { scene: scene.name, time: Math.max(0, time - scene.start) });
    canvas.innerHTML = svg;
    lastValidSvg = svg;
    $("canvas-empty").setAttribute("hidden", "");
    $("project-title").textContent = project.name;
    $("resolution").textContent = project.settings.filter(p => ["width", "height"].includes(p.name)).map(p => p.value.value).join(" × ");
    $("fps-label").textContent = String(project.settings.find(p => p.name === "fps")?.value.value ?? 30) + " FPS";
    $("scene-count").textContent = String(timeline.scenes.length);
    $("total-time").textContent = formatTime(timeline.duration) + "s";
    $("timeline-duration").textContent = formatTime(timeline.duration) + "s";
    $("current-time").textContent = formatTime(time);
    scrubber.max = String(timeline.duration);
    scrubber.value = String(time);
    document.querySelectorAll<HTMLElement>(".scene-item").forEach((item) => item.classList.toggle("selected", item.dataset.scene === scene.name));
    updatePlayhead(time);
  } catch (error) { showError(error); }
}
function updatePlayhead(time: number) {
  const duration = timeline?.duration ?? 5;
  const percent = duration ? Math.max(0, Math.min(100, time / duration * 100)) : 0;
  $("timeline-ruler").style.setProperty("--playhead", percent + "%");
  $("timeline-tracks").style.setProperty("--playhead", percent + "%");
}
function drawTimeline() {
  if (!timeline) return;
  $("scene-list").innerHTML = timeline.scenes.map((scene, index) => `<button class="scene-item ${scene.name === activeScene ? "selected" : ""}" data-scene="${escapeHtml(scene.name)}"><span class="scene-index">${String(index + 1).padStart(2, "0")}</span><span>${escapeHtml(scene.name)}</span><span class="scene-time">${formatTime(scene.duration)}s</span></button>`).join("");
  const max = timeline.duration;
  const ticks = Math.max(1, Math.ceil(max));
  $("timeline-ruler").innerHTML = Array.from({ length: ticks + 1 }, (_, i) => `<span style="left:${i / ticks * 100}%">${i}s</span>`).join("");
  $("timeline-tracks").innerHTML = timeline.scenes.map(scene => `<button class="track-clip ${scene.name === activeScene ? "selected" : ""}" data-scene="${escapeHtml(scene.name)}" style="left:${scene.start / max * 100}%;width:${Math.max(1.5, scene.duration / max * 100)}%"><span>${escapeHtml(scene.name)}</span></button>`).join("");
}
function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}
function showError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  $("compile-status").textContent = "Needs attention";
  $("compile-status").parentElement!.classList.add("error");
  $("preview-message").textContent = message;
}
function compileSource() {
  stop();
  try {
    const parsed = parse(tokenize(editor.value));
    project = assertValid(parsed);
    timeline = createTimeline(project);
    currentTime = Math.min(currentTime, timeline.duration);
    if (!timeline.scenes.some(s => s.name === activeScene)) activeScene = timeline.scenes[0]?.name ?? "";
    $("compile-status").textContent = "Compiled successfully";
    $("compile-status").parentElement!.classList.remove("error");
    $("preview-message").textContent = project.name + " · " + timeline.scenes.length + " scenes";
    drawTimeline();
    render(currentTime);
  } catch (error) {
    project = null;
    timeline = null;
    showError(error);
  }
}
function stop() {
  playing = false;
  cancelAnimationFrame(raf);
  $("play-toggle").textContent = "▶";
  $("play-toggle").setAttribute("aria-label", "Play");
}
function tick(now: number) {
  if (!playing || !timeline) return;
  if (!previousFrame) previousFrame = now;
  currentTime += Math.min(0.08, (now - previousFrame) / 1000);
  previousFrame = now;
  if (currentTime >= timeline.duration) currentTime = 0;
  render(currentTime);
  raf = requestAnimationFrame(tick);
}
function play() {
  if (!timeline) return;
  if (playing) { stop(); return; }
  if (currentTime >= timeline.duration) currentTime = 0;
  playing = true;
  previousFrame = 0;
  $("play-toggle").textContent = "Ⅱ";
  $("play-toggle").setAttribute("aria-label", "Pause");
  raf = requestAnimationFrame(tick);
}
function selectScene(name: string) {
  const scene = timeline?.scenes.find(s => s.name === name);
  if (!scene) return;
  activeScene = name;
  currentTime = scene.start;
  render(currentTime);
}
editor.addEventListener("input", () => {
  updateLineNumbers();
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(compileSource, 380);
});
editor.addEventListener("scroll", () => { $("line-numbers").scrollTop = editor.scrollTop; });
editor.addEventListener("keydown", event => {
  if (event.key === "Tab") {
    event.preventDefault();
    const start = editor.selectionStart;
    editor.setRangeText("  ", start, editor.selectionEnd, "end");
    updateLineNumbers();
  }
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); compileSource(); }
});
$("play-toggle").addEventListener("click", play);
$("restart").addEventListener("click", () => { stop(); currentTime = 0; render(0); });
scrubber.addEventListener("input", () => { stop(); currentTime = Number(scrubber.value); render(currentTime); });
$("scene-list").addEventListener("click", event => {
  const item = (event.target as HTMLElement).closest<HTMLElement>("[data-scene]");
  if (item?.dataset.scene) { stop(); selectScene(item.dataset.scene); }
});
$("timeline-tracks").addEventListener("click", event => {
  const item = (event.target as HTMLElement).closest<HTMLElement>("[data-scene]");
  if (item?.dataset.scene) { stop(); selectScene(item.dataset.scene); }
});
$("download-svg").addEventListener("click", () => {
  if (!lastValidSvg) return toast("Compile a valid project first.");
  const blob = new Blob([lastValidSvg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "zumotion-frame.svg";
  link.click();
  URL.revokeObjectURL(url);
  toast("SVG frame exported.");
});
$("fit-canvas").addEventListener("click", () => $("canvas-frame").classList.toggle("large"));
$("theme-toggle").addEventListener("click", () => document.body.classList.toggle("light"));
$("format-hint").addEventListener("click", () => {
  if (editor.value !== starter && !window.confirm("Replace the current code with the starter example?")) return;
  editor.value = starter; currentTime = 0; updateLineNumbers(); compileSource(); toast("Starter project restored.");
});
editor.value = starter;
updateLineNumbers();
compileSource();
