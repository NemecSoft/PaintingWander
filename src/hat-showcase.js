/**
 * hat-showcase —— 把骑手头上的草帽单独取出来展示。
 *
 * 几何不是另画的：buildHat() 逐行对齐 src/ride/bike.js 的 cs() 第 533–546 行，
 * 用的也是同一批原函数（kitlib 的 Ss 帽檐圆锥台 / K 扫掠条带）和同一张调色板。
 * 材质沿用游戏的 FIGURE 笔触着色器，所以这顶帽子和游戏里那顶是同一笔画出来的。
 *
 * 和游戏唯一的差别：几何整体平移到原点并放大 4 倍，方便近看；相机换成展示用的
 * 轨道相机（拖拽旋转、滚轮缩放）。不碰游戏本体任何文件。
 */

import {
  AmbientLight,
  Color,
  DirectionalLight,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "../vendor/three.module.js";
import { MeshBuilder, Surface } from "./lib/mesh.js";
import { PALETTE } from "./lib/palette.js";
import { buildLoft, buildDisc } from "./world/kitlib.js";
import { applyStyle, createSharedUniforms, brushFragmentShader } from "./lib/core.js";
import { buildPrintedHat } from "./hat-brush-print.js";
import { buildBrushMaterial } from "./render/brushMaterial.js";

/**
 * 复刻 bike.js 里帽子那一段。t/n 来自 Ko−Go.top，差值是常量：0.075 / 0.185。
 * kind 默认 FIGURE（原作）；换笔触类型时传别的 Surface 值，几何不变、只有顶点的
 * aData.x 变了，着色器就会按另一支笔触来画——这是真换笔触，不是换上色。
 */
function buildHat(kind = Surface.FIGURE) {
  const e = new MeshBuilder(8192);
  e.reset(0, 0, 0, 0);
  const paintPart = (color, seed, rough) => e.color(color).data(kind, seed, rough, 0);

  const t = 0.075;
  const n = 0.185;
  const r = n + 0.064;
  const i = 0.07;

  // 帽檐：两层圆锥台（草帽色 + 暗面），半径 0.098 → 0.255
  paintPart(PALETTE.hat, 0.9, 0.9);
  buildDisc(e, [t + 0.01, r, 0], 0.098, 0.255, 22, 0.034, i, 1);
  paintPart(PALETTE.hatShade, 0.6, 0.9);
  buildDisc(e, [t + 0.01, r - 0.006, 0], 0.098, 0.25, 22, 0.034, i, 0.7);

  // 帽冠：四个截面扫掠，半径 0.106 → 0.064
  paintPart(PALETTE.hat, 0.9, 0.9);
  const a = (dy, rad) => ({ c: [t + 0.01, r + dy, 0], u: [rad, -rad * i, 0], v: [0, 0, rad * 0.95] });
  buildLoft(e, [a(-0.004, 0.106), a(0.05, 0.102), a(0.09, 0.092), a(0.106, 0.064)], 16, false, true);

  // 帽带
  paintPart(PALETTE.band, 0.2, 0.8);
  buildLoft(e, [a(0.002, 0.109), a(0.036, 0.107)], 16, false, false);

  const g = e.build();
  g.translate(-(t + 0.01), -(r + 0.036), 0); // 帽子几何中心搬到原点
  g.scale(4, 4, 4); // 放大，方便看清笔触
  return g;
}

const canvas = document.getElementById("gl");
let renderer;
try {
  renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
} catch (err) {
  const f = document.getElementById("fatal");
  f.style.display = "grid";
  f.textContent = "这个展示需要 WebGL 2，你的浏览器没能启动它。";
  throw err;
}
renderer.outputColorSpace = LinearSRGBColorSpace;
renderer.setClearColor(0, 0);

const pu = createSharedUniforms();
// 展示用的布光：把月光挪到相机侧上方，让草帽的暖黄和金色勾边都读得出来
pu.uMoonDir.value.set(0.45, 0.78, 0.44).normalize();
pu.uAmbSky.value.setRGB(0.15, 0.19, 0.38);
pu.uAmbGround.value.setRGB(0.09, 0.075, 0.13);

const geometry = buildHat();

/**
 * 国风笔法：在复制出来的片段着色器字符串上注入四种笔法，不动 core.js。
 * 注入点两个：笔触遮罩 wgt（决定一笔哪里有色哪里露底）、每笔颜色 c。
 * uBrushFx = 0 时所有分支都不进，原作画面逐像素不变。
 */
const fxUniform = { value: 0 };
function withBrushFx(frag) {
  const declAnchor = "uniform sampler2D tCanvas;";
  const maskAnchor = "float wgt = d.mask;";
  const colAnchor = "col += (1.0 - alpha) * wgt * c;";
  for (const a of [declAnchor, maskAnchor, colAnchor]) {
    if (!frag.includes(a)) throw new Error(`笔法注入锚点缺失: ${a}`);
  }
  frag = frag.replace(declAnchor, `${declAnchor}\nuniform float uBrushFx;`);
  frag = frag.replace(maskAnchor, `${maskAnchor}
    if (uBrushFx > 0.5) {
      // 笔锋内的局部坐标：along 沿笔走，across 横过笔身
      float grain = vnoise(vec2(d.along * 26.0 + d.id * 17.0, d.across * 9.0 + d.id2 * 7.0));
      float fibre = vnoise(vec2(d.along * 8.0 + d.id * 5.0, d.across * 46.0));
      if (uBrushFx < 1.5) {
        // 枯笔：低频块状断续——大块笔触干掉露底，剩下的堆成亮斑
        float blot = vnoise(vec2(d.along * 3.4 + d.id * 9.0, d.across * 2.2 + d.id2 * 6.0));
        wgt *= smoothstep(0.40, 0.62, blot);
      } else if (uBrushFx < 2.5) {
        // 涩笔：行笔受阻，满笔细密顿挫，边缘毛糙
        wgt *= 0.55 + 0.45 * smoothstep(0.25, 0.75, grain);
        wgt *= smoothstep(0.0, 0.16, d.mask) * 0.3 + 0.7;
      } else if (uBrushFx < 3.5) {
        // 飞白：笔锋掠过，笔身中央裂出一道道丝状白痕
        float whiteLine = abs(sin(d.across * 27.0 + d.along * 4.0 + d.id * 21.0));
        wgt *= smoothstep(0.12, 0.62, whiteLine) * 0.82 + 0.18;
      } else {
        // 金石：碑刻拓印，边缘硬、斑驳、只剩墨的骨架
        float nib = step(0.46, grain * 0.6 + fibre * 0.4);
        wgt = step(0.55, wgt) * nib;
      }
    }`);
  frag = frag.replace(colAnchor, `
    if (uBrushFx > 0.5) {
      // 露底改成宣纸暖白的说法：这里只把笔触本身调成墨色/石色
      float inkN = vnoise(vec2(d.along * 14.0 + d.id * 31.0, d.across * 12.0));
      if (uBrushFx < 1.5) {
        c = mix(c, c * 0.45 + vec3(0.16, 0.14, 0.10), 0.75) * (0.7 + 0.5 * inkN); // 枯：干墨残迹偏灰
      } else if (uBrushFx < 2.5) {
        c *= 0.62 + 0.5 * inkN;                                  // 涩：粗粝凹凸
      } else if (uBrushFx < 3.5) {
        c = mix(c, uInkPaper, 0.55);                             // 飞白：笔身泛纸白
      } else {
        vec3 stoneInk = mix(vec3(0.10, 0.13, 0.15), vec3(0.42, 0.40, 0.34), inkN);
        c = mix(c, stoneInk, 0.9);                               // 金石：青黑石色
      }
    }
    ${colAnchor}`);
  return frag;
}

// 四种材质：笔触（原作）/ 无材质（纯色）/ 线框 / 换材质（暖金）
// 纯色与线框用 MeshBasicMaterial 的线性颜色（和 PALETTE 同一套 sRGB→linear）。
const hatColor = new Color().setRGB(...PALETTE.hat);
const brushMat = buildBrushMaterial(pu);
brushMat.fragmentShader = withBrushFx(brushMat.fragmentShader);
brushMat.uniforms.uBrushFx = fxUniform;
brushMat.needsUpdate = true;
const mats = {
  brush: brushMat,
  plain: new MeshBasicMaterial({ color: hatColor, side: 2 }),
  wire: new MeshBasicMaterial({ color: hatColor, wireframe: true, side: 2 }),
  // 帽冠法线朝内（原几何单面朝外，笔触材质会翻法线），标准材质给它补一点自发光避免死黑
  metal: new MeshStandardMaterial({
    color: hatColor, metalness: 0.45, roughness: 0.4, side: 2,
    emissive: new Color().setRGB(...PALETTE.hatShade).multiplyScalar(0.35),
  }),
};

const hat = new Mesh(geometry, mats.brush);
hat.frustumCulled = false;

// 另一种画法：星夜套件的「印出来的笔触」——同一顶帽子，笔是贴上去的预制笔印
// 套件做法是「先铺色底、再贴笔触」：笔印之间有缝，底下必须有实体色，否则就是镂空。
const printed = buildPrintedHat(geometry, 1800);
printed.mesh.visible = false;
// 底模用纯草黄：原几何的 hatShade 暗面/帽带色太深，透过笔缝会变成满帽黑斑
const printBaseMat = new MeshBasicMaterial({ color: hatColor, side: 2 });
const printBase = new Mesh(geometry, printBaseMat);
printBase.frustumCulled = false;
printBase.visible = false;
printBase.renderOrder = -1;

const scene = new Scene();
scene.add(hat);
scene.add(printBase);
scene.add(printed.mesh);
let usingPrint = false;

// 标准材质需要的灯；笔触材质自己算光，这些灯对它没影响
scene.add(new AmbientLight(0x9fb4e0, 1.1));
const key = new DirectionalLight(0xffe0ad, 2.4);
key.position.set(1.2, 1.8, 1.4);
scene.add(key);
const rim = new DirectionalLight(0x7fa8ff, 1.3);
rim.position.set(-1.5, 0.3, -1.2);
scene.add(rim);

const camera = new PerspectiveCamera(42, 1, 0.01, 100);
let yaw = 0.5, pitch = 0.28, dist = 2.6;
let goalYaw = yaw, goalPitch = pitch, goalDist = dist;
let spin = true;

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  printed.material.uniforms.uPixel.value.set(dpr / h, dpr / h);
}
window.addEventListener("resize", resize);
resize();

// 拖拽旋转
let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener("pointerdown", (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.classList.add("dragging");
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  goalYaw -= (e.clientX - lastX) * 0.008;
  goalPitch = Math.max(-1.35, Math.min(1.35, goalPitch + (e.clientY - lastY) * 0.006));
  lastX = e.clientX;
  lastY = e.clientY;
});
const endDrag = () => { dragging = false; canvas.classList.remove("dragging"); };
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  goalDist = Math.max(1.2, Math.min(6, goalDist * (1 + e.deltaY * 0.001)));
}, { passive: false });

// 按钮
const $ = (id) => document.getElementById(id);
$("btn-spin").addEventListener("click", (e) => {
  spin = !spin;
  e.currentTarget.classList.toggle("on", spin);
});
const view = (y, p, d) => () => { goalYaw = y; goalPitch = p; goalDist = d ?? dist; };
$("btn-front").addEventListener("click", view(0, 0.08));
$("btn-side").addEventListener("click", view(Math.PI / 2, 0.08));
$("btn-top").addEventListener("click", view(0, 1.42));
$("btn-reset").addEventListener("click", () => {
  goalYaw = 0.5; goalPitch = 0.28; goalDist = 2.6;
  hat.rotation.y = 0;
});
$("geo-count").textContent = `${(geometry.getAttribute("position").count / 1000).toFixed(1)}k 顶点`;

// 材质切换：笔触着色器自己做 sRGB 编码，three 的标准/基础材质要由 renderer 编码。
const matLabel = { brush: "FIGURE 笔触", plain: "无材质 · 纯色", wire: "无材质 · 线框", metal: "暖金材质" };
function setMaterial(mode) {
  hat.material = mats[mode];
  // 笔触走 linear 输出（shader 内部已转），其余交给 three 转 sRGB
  renderer.outputColorSpace = mode === "brush" ? LinearSRGBColorSpace : SRGBColorSpace;
  for (const b of document.querySelectorAll("[data-mat]")) b.classList.toggle("on", b.dataset.mat === mode);
  $("shader-label").textContent = matLabel[mode];
}
for (const b of document.querySelectorAll("[data-mat]")) {
  b.addEventListener("click", () => setMaterial(b.dataset.mat));
}

// 笔触做法：算的（本项目 ShaderMaterial）vs 印的（星夜套件 实例化笔印）
for (const b of document.querySelectorAll("[data-method]")) {
  b.addEventListener("click", () => {
    usingPrint = b.dataset.method === "print";
    hat.visible = !usingPrint;
    printBase.visible = usingPrint;
    printed.mesh.visible = usingPrint;
    for (const o of document.querySelectorAll("[data-method]")) o.classList.toggle("on", o === b);
    $("shader-label").textContent = usingPrint ? `印的笔触 · ${printed.count} 笔` : "FIGURE 笔触";
  });
}

// 回到"算的"画法（其它按钮在打印模式下共用）
function backToCalc() {
  if (usingPrint) {
    usingPrint = false;
    hat.visible = true;
    printBase.visible = false;
    printed.mesh.visible = false;
    for (const o of document.querySelectorAll("[data-method]")) o.classList.toggle("on", o.dataset.method === "calc");
  }
}

// 国风笔法：改笔触着色器里的遮罩/颜色，只作用在笔触材质上
const fxNames = { 0: "原笔 · 油画笔触", 1: "枯笔 · 墨枯断续", 2: "涩笔 · 顿挫毛糙", 3: "飞白 · 丝状露白", 4: "金石 · 碑刻拓印" };
for (const b of document.querySelectorAll("[data-fx]")) {
  b.addEventListener("click", () => {
    backToCalc();
    if (hat.material !== mats.brush) setMaterial("brush");
    fxUniform.value = Number(b.dataset.fx);
    for (const o of document.querySelectorAll("[data-fx]")) o.classList.toggle("on", o === b);
    $("shader-label").textContent = fxNames[fxUniform.value];
  });
}

// 笔触类型：换几何顶点里的 aData.x（surface kind），重建几何。
const strokeNames = {
  14: "人物 · 细短顺形", 0: "通用 · 细笔", 3: "卵石 · 短粗点", 2: "瓦片 · 顺坡竖排",
  5: "草 · 短卷笔", 6: "麦浪 · 长金笔", 8: "柏树 · 火焰竖笔", 9: "阔叶 · 卷曲笔", 19: "水波 · 横向流动",
};
for (const b of document.querySelectorAll("[data-kind]")) {
  b.addEventListener("click", () => {
    backToCalc();
    const kind = Number(b.dataset.kind);
    hat.geometry.dispose();
    hat.geometry = buildHat(kind);
    for (const o of document.querySelectorAll("[data-kind]")) o.classList.toggle("on", o === b);
    $("geo-count").textContent = `${(hat.geometry.getAttribute("position").count / 1000).toFixed(1)}k 顶点`;
    $("shader-label").textContent = strokeNames[kind];
  });
}

// 上色风格：项目现成的五套，uniform 是共享引用，applyStyle 一次改完全场
for (const b of document.querySelectorAll("[data-style]")) {
  b.addEventListener("click", () => {
    backToCalc();
    // 风格分支只在笔触着色器里生效，切到非笔触材质时自动切回笔触
    if (hat.material !== mats.brush) setMaterial("brush");
    applyStyle(b.dataset.style);
    for (const o of document.querySelectorAll("[data-style]")) o.classList.toggle("on", o === b);
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (spin) hat.rotation.y += dt * 0.32;
  const k = Math.min(1, dt * 9);
  yaw += (goalYaw - yaw) * k;
  pitch += (goalPitch - pitch) * k;
  dist += (goalDist - dist) * k;
  camera.position.set(
    dist * Math.sin(yaw) * Math.cos(pitch),
    dist * Math.sin(pitch),
    dist * Math.cos(yaw) * Math.cos(pitch),
  );
  camera.lookAt(0, 0, 0);
  // 打印画法：底模和笔印都跟着帽子的自转
  printBase.rotation.y = hat.rotation.y;
  printed.mesh.rotation.y = hat.rotation.y;
  printed.material.uniforms.uCamDepth.value.set(camera.near, camera.far);
  pu.uTime.value = now / 1000;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
