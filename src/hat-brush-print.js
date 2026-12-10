/**
 * hat-brush-print —— 移植 starry-night-world 套件的「笔印图集 + 实例化笔触」画法。
 *
 * 和游戏本体的区别：
 *   游戏本体（含 hat-showcase.js 的默认笔触）：每个像素现场用数学公式算一笔 → "算出来的笔触"
 *   本文件：先用 createBrushPixels() 印 8 枚笔头，再在帽子表面撒几百笔，每笔贴一枚印 → "印出来的笔触"
 *
 * 这样两种画法可以在同一个帽子上并排切换对比。不动 core.js，不动游戏本体。
 */

import {
  DataTexture, DoubleSide, Float32BufferAttribute, GLSL3, InstancedBufferAttribute,
  InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, ShaderMaterial, Sphere, Vector2, Vector3,
} from "../vendor/three.module.js";
import { hexToLinear } from "./lib/palette.js";

const COLS = 4, ROWS = 2, CW = 128, CH = 256;

// 与套件 brush-mask.js 同构：r=颜料厚度（算侧光）、g=有没有颜料（露底）、b=笔毛里第二股颜色
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (t) => t * t * (3 - 2 * t);
const n1 = (x, seed) => {
  const i = Math.floor(x), f = smooth(x - i);
  return hash(i + seed * 57.3) * (1 - f) + hash(i + 1 + seed * 57.3) * f;
};
const sstep = (a, b, x) => smooth(Math.min(1, Math.max(0, (x - a) / (b - a))));

function mark(u, v, seed, kind) {
  const bend = kind === 2 ? (seed % 2 ? 0.34 : -0.34) : (hash(seed * 3.1) - 0.5) * 0.12;
  const ub = u - bend * (4 * (v - 0.5) * (v - 0.5) - 0.5);
  const wob = (n1(v * 5, seed + 3) - 0.5) * 0.1;
  const a = Math.abs(ub + wob);
  let half, start, end;
  if (kind === 1) {
    const r = Math.hypot(ub / 0.66, (v - 0.5) / 0.44);
    const edge = 1 + (n1(Math.atan2(v - 0.5, ub) * 2.2 + 9, seed) - 0.5) * 0.34;
    half = 0.66; start = 0; end = 1;
    const inside = 1 - sstep(edge - 0.16, edge, r);
    const bristle = n1(ub * 11, seed + 11);
    const dry = sstep(0.55, 1.0, r) * 0.9;
    const alpha = inside * (bristle > dry * 0.8 ? 1 : 0.25);
    const ridge = n1(ub * 13 + n1(v * 3, seed) * 1.5, seed + 31);
    const height = alpha * (0.4 + 0.22 * ridge * n1(ub * 9, seed + 5) + 0.3 * sstep(0.45, 0.95, r) + 0.12 * n1(ub * 4 + v * 6, seed));
    return [height, alpha, Math.abs(Math.sin(ub * 3.2 + v * 1.3 + seed))];
  }
  half = 0.6 * (0.8 + 0.2 * Math.sin(Math.PI * Math.min(1, v * 1.15))) * (1 + (n1(v * 7, seed + 1) - 0.5) * 0.1);
  start = 0.05 + 0.05 * n1(ub * 5, seed + 2);
  end = 0.95 - 0.3 * n1(ub * 4.5 + 2, seed + 4) - 0.06 * n1(ub * 19, seed + 6);
  const side = 1 - sstep(half - 0.07, half, a);
  const head = sstep(start, start + 0.035, v);
  const tail = 1 - sstep(end - 0.02, end + 0.015, v);
  const dryness = sstep(end - 0.2, end, v);
  const bristle = n1(ub * 13, seed + 8) * 0.7 + n1(ub * 31, seed + 9) * 0.3;
  const gap = 1 - sstep(dryness * 0.55 - 0.08, dryness * 0.55, bristle) < 0.5 ? 1.0 : 0.0;
  const alpha = side * head * tail * gap;
  const furrow = n1(ub * 12 + n1(v * 2.5, seed + 12) * 1.2, seed + 33);
  const load = 1 - 0.55 * sstep(0.1, 0.9, v);
  const squeezed = sstep(half - 0.3, half - 0.06, a);
  const height = alpha * (0.3 + 0.22 * furrow * (0.5 + 0.5 * n1(ub * 11, seed + 13)) + 0.3 * squeezed + 0.25 * load * (1 - sstep(start, start + 0.25, v)));
  return [Math.min(1, height), alpha, Math.abs(Math.sin(ub * 3.4 + v * 1.1 + seed))];
}

function makeBrushTexture() {
  const data = new Uint8Array(COLS * CW * ROWS * CH * 4);
  const kinds = [0, 0, 0, 2, 1, 1, 0, 2];
  for (let cell = 0; cell < 8; cell++) {
    const cx = cell % COLS, cy = Math.floor(cell / COLS);
    for (let y = 0; y < CH; y++) {
      for (let x = 0; x < CW; x++) {
        const u = ((x + 0.5) / CW) * 2 - 1, v = (y + 0.5) / CH;
        const m = 0.9;
        const [h, a, s] = Math.abs(u) > m || v < 0.04 || v > 0.96
          ? [0, 0, 0.5] : mark(u / m, (v - 0.04) / 0.92, cell * 7 + 1, kinds[cell]);
        const i = ((cx * CW + x) + (cy * CH + y) * COLS * CW) * 4;
        data[i] = Math.round(h * 255);
        data[i + 1] = Math.round(a * 255);
        data[i + 2] = Math.round(s * 255);
        data[i + 3] = 255;
      }
    }
  }
  const t = new DataTexture(data, COLS * CW, ROWS * CH);
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// GLSL3 下 three 自动注入 position / viewMatrix / projectionMatrix，不能再声明
const VERT = `
precision highp float;
in vec3 aPos;
in vec2 aDir;
in vec2 aSize;
in vec3 aCol;
in vec3 aCol2;
in float aCell;
out vec2 vUv;
out vec3 vC1;
out vec3 vC2;
out vec4 vAxis;
uniform vec2 uPixel;
uniform vec2 uCamDepth;
void main() {
  vec3 vp = (viewMatrix * vec4(aPos, 1.0)).xyz;
  float dist = -vp.z;
  if (dist < 0.1 || dist > uCamDepth.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 dir = normalize(aDir);
  vec2 across = vec2(dir.y, -dir.x);
  // 保持屏幕上的最小/最大笔触尺寸：远处合并成大笔，近处不糊成巨块
  float px = dist * uPixel.x;
  vec2 half_ = clamp(aSize, vec2(3.0, 5.0) * px, vec2(90.0, 150.0) * px) * 0.5;
  vp.xy += across * position.x * half_.x + dir * position.y * half_.y;
  gl_Position = projectionMatrix * vec4(vp, 1.0);
  float flip = aCell > 100.0 ? -1.0 : 1.0;
  float cell = aCell > 100.0 ? aCell - 101.0 : aCell;
  vec2 q = vec2(position.x * flip, position.y) * 0.5 + 0.5;
  vUv = (vec2(mod(cell, ${COLS}.0), floor(cell / ${COLS}.0)) + q) / vec2(${COLS}.0, ${ROWS}.0);
  vAxis = vec4(across * flip, dir);
  vC1 = aCol;
  vC2 = aCol2;
}
`;

const FRAG = `
precision highp float;
in vec2 vUv;
in vec3 vC1;
in vec3 vC2;
in vec4 vAxis;
out vec4 outC;
uniform sampler2D tBrush;
uniform float uImpasto;
void main() {
  vec4 t = texture(tBrush, vUv);
  float cover = smoothstep(0.30, 0.62, t.g);
  if (cover < 0.01) discard;                     // 笔印没覆盖到 → 露底
  vec2 e = vec2(1.5 / 512.0, 0.0);
  float hu = texture(tBrush, vUv + e.xy).r - texture(tBrush, vUv - e.xy).r;
  float hv = texture(tBrush, vUv + e.yx).r - texture(tBrush, vUv - e.yx).r;
  vec2 g = vAxis.xy * hu + vAxis.zw * hv;
  float rake = clamp(0.5 * g.x - 0.7 * g.y, 0.0, 0.35);
  // 颜色只来自每笔的草帽色 + 厚度提亮；绝不因纹理采样变暗
  vec3 col = mix(vC1, vC2, 0.25);
  col *= 1.0 + rake * 0.9 * uImpasto;
  outC = vec4(col, cover);
}
`;

/**
 * 从帽子几何的三角形面片上采样：笔的位置、法线、颜色都来自底模本身。
 * 这样笔印天然贴着实体、和底模严格对齐，帽带就是帽带的颜色，不会再错位。
 */
export function buildPrintedHat(sourceGeometry, count = 2600) {
  const pos = [], dir = [], size = [], col = [], col2 = [], cell = [];
  const P = sourceGeometry.getAttribute("position");
  const C = sourceGeometry.getAttribute("color");
  const N = sourceGeometry.getAttribute("normal");
  const idx = sourceGeometry.getIndex();

  // 按三角形面积加权抽样，大面片上笔更多
  const tri = [], area = [];
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), ab = new Vector3(), ac = new Vector3(), cross = new Vector3();
  let total = 0;
  const nTri = idx ? idx.count / 3 : P.count / 3;
  for (let t = 0; t < nTri; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(P, i0); b.fromBufferAttribute(P, i1); c.fromBufferAttribute(P, i2);
    ab.subVectors(b, a); ac.subVectors(c, a); cross.crossVectors(ab, ac);
    const ar = cross.length() * 0.5;
    if (ar < 1e-9) continue;
    total += ar;
    tri.push([i0, i1, i2]); area.push(total);
  }

  const pick = (r) => {
    const target = r * total;
    let lo = 0, hi = area.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (area[mid] < target) lo = mid + 1; else hi = mid; }
    return tri[lo];
  };

  for (let i = 0; i < count; i++) {
    const ids = pick(hash(i * 2.7 + 0.13));
    const u = hash(i * 3.3 + 1.1), v = hash(i * 5.1 + 2.2);
    const s = Math.sqrt(u), t = 1 - s, w = s * v, z = s * (1 - v);
    a.fromBufferAttribute(P, ids[0]); b.fromBufferAttribute(P, ids[1]); c.fromBufferAttribute(P, ids[2]);
    const p = new Vector3().copy(a).multiplyScalar(t).addScaledVector(b, w).addScaledVector(c, z);

    // 顶点色插值：帽檐草黄、帽带深蓝灰，全部来自底模
    const col0 = [C.getX(ids[0]), C.getY(ids[0]), C.getZ(ids[0])];
    const col1 = [C.getX(ids[1]), C.getY(ids[1]), C.getZ(ids[1])];
    const col2 = [C.getX(ids[2]), C.getY(ids[2]), C.getZ(ids[2])];
    // 笔印只用草帽色系：亮黄 / 暗黄两档随机。底模已经带出帽带的深色，
    // 笔触不该再叠黑色——那会把帽子画成斑马纹。
    const straw = hexToLinear(0xedc87a);
    const shade = hexToLinear(0xc79a52);
    const isShade = hash(i * 13.7) > 0.72;
    const src = isShade ? shade : straw;
    const base = src.map((v) => v * (0.92 + hash(i * 4.9) * 0.16));

    // 法线也在三角形内插值，笔沿面片切向躺
    const n0 = new Vector3().fromBufferAttribute(N, ids[0]);
    const n1 = new Vector3().fromBufferAttribute(N, ids[1]);
    const n2 = new Vector3().fromBufferAttribute(N, ids[2]);
    const nrm = n0.multiplyScalar(t).addScaledVector(n1, w).addScaledVector(n2, z).normalize();
    const along = new Vector3(-nrm.z, 0.12, nrm.x).normalize();
    if (along.lengthSq() < 1e-6) along.set(1, 0, 0);

    // 帽檐上的笔沿切向长一点，帽冠上的笔短一点
    const onBrim = Math.abs(nrm.y) > 0.35;
    const len = onBrim ? 0.075 + hash(i * 7.7) * 0.065 : 0.05 + hash(i * 7.7) * 0.045;
    pos.push(p.x, p.y, p.z);
    dir.push(along.x, along.z);
    size.push(len * (onBrim ? 0.42 : 0.5), len);
    col.push(...base);
    col2.push(...base.map((cv) => cv * 1.10));
    cell.push(Math.floor(hash(i * 9.1) * 8));
  }

  const g = new InstancedBufferGeometry();
  // quad 四角是所有实例共用的普通属性；每笔的参数才是实例属性
  g.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const attr = (arr, size) => new InstancedBufferAttribute(Float32Array.from(arr), size);
  g.setAttribute("aPos", attr(pos, 3));
  g.setAttribute("aDir", attr(dir, 2));
  g.setAttribute("aSize", attr(size, 2));
  g.setAttribute("aCol", attr(col, 3));
  g.setAttribute("aCol2", attr(col2, 3));
  g.setAttribute("aCell", attr(cell, 1));
  g.instanceCount = pos.length / 3;
  g.boundingSphere = new Sphere(new Vector3(), 1e4);

  const material = new ShaderMaterial({
    glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG,
    uniforms: {
      tBrush: { value: makeBrushTexture() },
      uImpasto: { value: 0.35 },
      uPixel: { value: new Vector2(1 / 900, 1 / 900) },
      uCamDepth: { value: new Vector2(0, 100) },
    },
    side: DoubleSide, transparent: true, depthWrite: false,
  });
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  return { mesh, material, count: g.instanceCount };
}
