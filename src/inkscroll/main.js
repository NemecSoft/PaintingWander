/**
 * inkscroll/main —— 四幅中国画共用的「长卷引擎」入口。
 *
 * 由 boot.js 按 engine=inkscroll 装载。它只负责底层的事：
 * 建渲染器、正交分层视差、惯性移步、中式卷轴首页、以及这一套自己的「尋句」玩法。
 * 每幅画的内容全部来自 inkscroll/scenes.js 里各自的 build 配置，
 * 梵高引擎（src/main.js 及它那一整套世界模块）一个都不加载。
 *
 * 「尋句」是本套自己的玩法：沿卷走，靠近题句按空格拾句，靠近人物听一句对白。
 * 没有光球、尖顶送达、倍率、排行榜，也不复用星月夜那四个小游戏。
 */
import { Color, OrthographicCamera, Scene, WebGLRenderer } from "../../vendor/three.module.js";
import { buildScroll, getSceneConfig } from "./scenes.js";
import { PAPER } from "../tangyin/inkLine.js";
import {
  currentPainting, paintingTextureUrl, buildPaintingPicker, applyPaintingToDocument,
} from "../paintings/index.js";

const byId = (id) => document.getElementById(id);
const config = getSceneConfig(currentPainting.id);

// ── 页面：中式卷轴（框架 UI，四幅共用装裱，不含任何一幅画的内容） ──────────
document.body.classList.add("tangyin-mode");
buildPaintingPicker(byId("painting-picker"));
applyPaintingToDocument();

const paper = document.createElement("div");
paper.className = "ty-paper";
const scroll = document.createElement("div");
scroll.className = "ty-scroll";
const img = document.createElement("img");
img.src = paintingTextureUrl(currentPainting, true);
img.alt = `${currentPainting.name} · 画卷`;
scroll.append(img);
byId("gallery").prepend(paper, scroll);

const seal = document.createElement("div");
seal.className = "ty-seal";
seal.innerHTML = `<span class="ty-inscription">${config.title}</span><span class="ty-stamp">${config.stamp}</span>`;
byId("gallery").append(seal);

const status = document.createElement("div");
status.className = "ty-status";
status.innerHTML = `<strong>${config.title} · 骨法用筆</strong>`
  + config.status.map((s) => `<span>${s}</span>`).join("")
  + `<em>A / D / ← / → 或拖動移步換景 · 空格拾句 · 滾輪取景 · Esc 回到畫卷</em>`;
document.body.append(status);

const gather = document.createElement("div");
gather.className = "ty-gather";
gather.innerHTML = `<span>拾得</span><strong>0</strong><span>/ ${config.poems.length} 句</span>`;
document.body.append(gather);

const poemSlip = document.createElement("div");
poemSlip.className = "ty-poem";
document.body.append(poemSlip);

const talkSlip = document.createElement("div");
talkSlip.className = "ty-talk";
document.body.append(talkSlip);

const back = document.createElement("button");
back.type = "button";
back.className = "ty-back";
back.textContent = "回到畫卷";
back.addEventListener("click", toGallery);
document.body.append(back);

const boardBtn = byId("open-board");
if (boardBtn) boardBtn.style.display = "none";
byId("hud")?.classList.add("hidden");

// ── 渲染 ──────────────────────────────────────────────────────────────────
const canvas = byId("gl");
let renderer;
try {
  renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
} catch (e) {
  const fatal = byId("fatal");
  if (fatal) {
    fatal.textContent = "这一卷需要 WebGL 2，浏览器没能启动。";
    fatal.classList.remove("hidden");
  }
  byId("loading")?.classList.add("done");
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(new Color(PAPER[0], PAPER[1], PAPER[2]), 1);

const VIEW_H = 18;
const scene = new Scene();
const camera = new OrthographicCamera(-VIEW_H, VIEW_H, VIEW_H / 2, -VIEW_H / 2, 0.1, 200);
camera.position.z = 60;
const world = buildScroll(config);
scene.add(world.root);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const halfW = (VIEW_H * (w / Math.max(1, h))) / 2;
  camera.left = -halfW; camera.right = halfW;
  camera.top = VIEW_H / 2; camera.bottom = -VIEW_H / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
resize();
window.addEventListener("resize", resize);

// ── 操作手感（唯一与梵高引擎同类的是平滑惯性） ────────────────────────────
let worldX = 0, vel = 0, targetVel = 0, lookY = 0, targetLookY = 0, zoom = 1, targetZoom = 1;
const held = new Set();
const KEYS_L = ["a", "arrowleft"], KEYS_R = ["d", "arrowright"];
const KEYS_U = ["w", "arrowup"], KEYS_D = ["s", "arrowdown"];

const picked = new Set(), talked = new Set();
let activePoem = null, talkTimer = 0, gatherCount = 0;

function pickup() {
  if (!activePoem) return;
  picked.add(activePoem.x);
  gatherCount++;
  gather.querySelector("strong").textContent = String(gatherCount);
  poemSlip.classList.remove("on");
  activePoem = null;
}

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "escape") { toGallery(); return; }
  if (k === "h") { status.classList.toggle("on"); return; } // 想看说明时随时按 H
  if (k === "enter" && state === "title") { startDive(); return; }
  if (e.code === "Space") { pickup(); e.preventDefault(); return; }
  if (KEYS_L.includes(k) || KEYS_R.includes(k) || KEYS_U.includes(k) || KEYS_D.includes(k)) {
    held.add(k); e.preventDefault();
  }
});
window.addEventListener("keyup", (e) => held.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => held.clear());

let dragging = false, lastX = 0;
canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => {
  if (!dragging || state !== "ride") return;
  worldX -= (e.clientX - lastX) * 0.035 / zoom;
  lastX = e.clientX;
});
canvas.addEventListener("pointerup", () => { dragging = false; });
canvas.addEventListener("pointercancel", () => { dragging = false; });
canvas.addEventListener("wheel", (e) => {
  targetZoom = Math.max(0.72, Math.min(1.9, targetZoom * (e.deltaY > 0 ? 0.92 : 1.08)));
  e.preventDefault();
}, { passive: false });

// ── 进卷 / 回卷 ──────────────────────────────────────────────────────────
let state = "title", galleryTimer = 0, statusTimer = 0;
function startDive() {
  if (state !== "title") return;
  state = "ride";
  const g = byId("gallery");
  g.classList.add("leaving");
  clearTimeout(galleryTimer);
  galleryTimer = setTimeout(() => g.classList.add("gone"), 1700);
  // 说明牌只在刚进卷时露一下，随后自动淡出：画面要留白，也别挡住骑牛的人
  status.classList.add("on");
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => status.classList.remove("on"), 6000);
  back.classList.add("on");
  gather.classList.add("on");
}
function toGallery() {
  state = "title";
  clearTimeout(galleryTimer);
  clearTimeout(statusTimer);
  const g = byId("gallery");
  g.classList.remove("gone", "leaving");
  status.classList.remove("on");
  back.classList.remove("on");
  gather.classList.remove("on");
  poemSlip.classList.remove("on");
  talkSlip.classList.remove("on");
  held.clear();
}
byId("enter").addEventListener("click", startDive);
canvas.addEventListener("click", () => { if (state === "title") startDive(); });

// ── 主循环 ────────────────────────────────────────────────────────────────
let last = performance.now(), t = 0;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now; t += dt;
  const left = KEYS_L.some((k) => held.has(k)), right = KEYS_R.some((k) => held.has(k));
  const up = KEYS_U.some((k) => held.has(k)), down = KEYS_D.some((k) => held.has(k));
  targetVel = state === "ride" ? ((right ? 1 : 0) - (left ? 1 : 0)) * 7.2 : 0;
  targetLookY = state === "ride" ? ((up ? 1 : 0) - (down ? 1 : 0)) * 2.2 : 0;
  vel += (targetVel - vel) * Math.min(1, dt * 3.4);
  lookY += (targetLookY - lookY) * Math.min(1, dt * 2.6);
  zoom += (targetZoom - zoom) * Math.min(1, dt * 4.0);
  worldX += vel * dt;

  camera.zoom = zoom;
  camera.position.y = lookY;
  camera.updateProjectionMatrix();
  world.update(worldX, t);

  if (state === "ride") {
    // 靠近题句：浮出一笺，按空格拾句
    if (!activePoem) {
      const p = config.poems.find((it) => !picked.has(it.x) && Math.abs(worldX - it.x) < 2.6);
      if (p) {
        activePoem = p;
        poemSlip.innerHTML = `<span class="ty-poem-label">題句</span><span class="ty-poem-text">${p.text}</span><span class="ty-poem-hint">按空格拾句</span>`;
        poemSlip.classList.add("on");
      }
    }
    // 靠近人物：听一句对白
    const d = config.dialogues.find((it) => !talked.has(it.x) && Math.abs(worldX - it.x) < 2.0);
    if (d) {
      talked.add(d.x);
      talkSlip.innerHTML = `<span class="ty-talk-name">${d.name}</span><span>${d.line}</span>`;
      talkSlip.classList.add("on");
      talkTimer = 5.2;
    }
    if (talkTimer > 0 && (talkTimer -= dt) <= 0) talkSlip.classList.remove("on");
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

byId("loading")?.classList.add("done");
requestAnimationFrame(frame);

// 实跑诊断钩子：只读，不显示、不参与玩法
globalThis.__pwScroll = () => ({
  state, worldX: +worldX.toFixed(2), vel: +vel.toFixed(2),
  held: [...held], poem: activePoem ? activePoem.x : null, gathered: gatherCount,
});

export const inkscrollEngine = {
  state: () => state, worldX: () => worldX, gathered: () => gatherCount,
  painting: currentPainting.id, viewHeight: VIEW_H,
};
