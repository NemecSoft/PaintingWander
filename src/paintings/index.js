/**
 * paintings/index —— 「画中漫游 / PaintingWander」的画作包总入口。
 *
 * 这个模块是纯数据 + 浏览器小工具，故意不 import three / kitlib / core，
 * 因为 kitlib 和 core 反过来要 import 它。**一旦这里引入重型依赖就会形成环**，
 * 模块求值顺序会乱，世界常量会拿到半初始化的值。
 *
 * 切换画作为什么要整页重载：kitlib 的 paintingFov、worldConstants、landmarkAnchors
 * 以及 core 的 shader 常量都在模块求值时算好（相机矩阵、山脊表、教堂投影位置）。
 * 运行时改这些单例只能改到一部分，派生值不会重算。所以选画 = 写 URL 参数 + 重载，
 * 让整套世界按新画作从头初始化，这是最稳的做法。
 *
 * 【扩展点：把一幅画从「主题预设」做成真正独立的世界】
 *   1. presets.js 里填 canvas.url / urlSmall（真迹贴图），按实际画布比例改 width/height；
 *   2. 按贴图像素位置重设 anchors（尖顶、落脚点、地标深度）；
 *   3. world 里调地面曲率与可视半径；
 *   4. 换掉 levels/loader.js 的关卡清单，并在 levels/ 下写专属关卡模块
 *      （现在那四个小游戏仍是星月夜套件的示范内容：麦田、罗纳河、柏树路、咖啡馆）；
 *   5. game/landmarks.js 里的地名、game/portal.js 里的画中画卡片署名，按新画替换；
 *   6. 需要专属几何（山、桥、城楼）时，在 world/ 下加构建器，由 main.js 按画作调用。
 * 目前只有 starry-night 走完了 1~5，另外三幅是能看能骑的主题预设，别当成完整关卡。
 */

import { PRESETS, DEFAULT_PAINTING_ID } from "./presets.js";
import { makePlaceholder } from "./placeholder.js";

const QUERY_KEY = `painting`;
const STORE_KEY = `paintingwander-current`;

/** 只读一次：URL 参数优先，其次上次选择，都没有就用默认画作。 */
function readPaintingId() {
  try {
    const search = globalThis.location ? globalThis.location.search : ``;
    const fromUrl = new URLSearchParams(search).get(QUERY_KEY);
    if (fromUrl) return fromUrl.toLowerCase();
    const saved = globalThis.localStorage && globalThis.localStorage.getItem(STORE_KEY);
    if (saved) return saved.toLowerCase();
  } catch (e) {
    // 隐私模式/沙盒里 localStorage 可能抛错，静默回落默认画作即可
  }
  return DEFAULT_PAINTING_ID;
}

export const PAINTINGS = PRESETS;
export const findPainting = (id) => PRESETS.find((p) => p.id === String(id || ``).toLowerCase());
export const currentPainting = findPainting(readPaintingId()) || findPainting(DEFAULT_PAINTING_ID);
export const currentPaintingId = currentPainting.id;

/** 选画：记住选择 + 带参数重载。同一幅画点了也不刷，避免无谓重建 WebGL 上下文。 */
export function switchPainting(id) {
  const p = findPainting(id);
  if (!p || p.id === currentPainting.id) return;
  try {
    globalThis.localStorage && globalThis.localStorage.setItem(STORE_KEY, p.id);
  } catch (e) {
    // 存不了也没关系，URL 参数照样生效
  }
  const url = new URL(globalThis.location.href);
  url.searchParams.set(QUERY_KEY, p.id);
  url.searchParams.delete(`style`); // 风格由新画作自己决定，别让上一幅的手动参数串味
  globalThis.location.assign(url.toString());
}

/** 贴图来源：有真迹就用真迹，没有就现场画一张示例图（data URL）。 */
const placeholderCache = new Map();
export function paintingTextureUrl(painting = currentPainting, small = false) {
  const c = painting.canvas;
  if (c.url) return small && c.urlSmall ? c.urlSmall : c.url;
  const key = `${c.placeholder}:${c.width}x${c.height}`;
  if (!placeholderCache.has(key)) {
    placeholderCache.set(key, makePlaceholder(c.placeholder, c.width, c.height));
  }
  return placeholderCache.get(key);
}

/** 把当前画作写进页面：标题、分享信息、副标题、资源状态、选中态。 */
export function applyPaintingToDocument() {
  const p = currentPainting;
  const setMeta = (selector, value) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(`content`, value);
  };
  document.title = `画中漫游 · ${p.name} | PaintingWander`;
  setMeta(`meta[name="description"]`, `画中漫游 PaintingWander —— 骑进 ${p.name}（${p.author}，${p.era}）。${p.brief}`);
  setMeta(`meta[property="og:title"]`, `画中漫游 · ${p.name}`);
  setMeta(`meta[property="og:description"]`, `${p.nameEn} · ${p.author} · ${p.era}`);
  setMeta(`meta[name="theme-color"]`, p.themeColor);

  const sub = document.getElementById(`painting-sub`);
  if (sub) sub.textContent = p.tagline;
  const note = document.getElementById(`painting-note`);
  if (note) {
    note.textContent = `${p.styleLabel} · ${p.resourceNote}`;
    note.classList.toggle(`is-demo`, !p.ready);
  }
  const enter = document.getElementById(`enter`);
  if (enter) enter.title = p.brief;
  // 暴露画作主色给 CSS（选画条的强调线）与后续按画作定制样式用的 data 属性
  const root = document.documentElement;
  root.style.setProperty(`--pw-accent`, p.swatch);
  root.setAttribute(`data-painting`, p.id);

  for (const chip of document.querySelectorAll(`.painting-chip`)) {
    chip.setAttribute(`aria-current`, String(chip.dataset.painting === p.id));
  }
}

/** 生成画廊里的选画按钮。DOM 交给调用方准备，这里只负责内容 + 点击行为。 */
export function buildPaintingPicker(host) {
  if (!host) return;
  host.replaceChildren();
  for (const p of PRESETS) {
    const btn = document.createElement(`button`);
    btn.type = `button`;
    btn.className = `painting-chip`;
    btn.dataset.painting = p.id;
    btn.title = `${p.author} · ${p.era} · ${p.styleLabel}`;
    btn.setAttribute(`aria-current`, String(p.id === currentPainting.id));
    const dot = document.createElement(`span`);
    dot.className = `chip-dot`;
    dot.style.background = p.swatch;
    btn.append(dot, document.createTextNode(p.name));
    btn.addEventListener(`click`, () => switchPainting(p.id));
    host.append(btn);
  }
}
