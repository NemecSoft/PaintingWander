/**
 * tangyin/inkLine —— 画中漫游「底层」的笔画系统之一：骨法用笔。
 *
 * 跟梵高那套的区别是根本性的：
 *   梵高引擎（src/main.js + shaders/brush.js）把每个面拆成成千上万个「短笔触小片」，
 *   按 surface kind 决定方向场，堆叠出厚涂的旋涡。那是油画。
 *   这里是「一根线」：一条笔画是一条连续的带（ribbon），沿弧长带提按、顿挫、枯湿、
 *   浓淡、飞白、侧锋、洇墨。线是主角，面只是线扫出来的淡彩。这是国画。
 *
 * 为什么做成通用层：任何一幅画都可以用这一层重新生成自己的世界，
 * 只要在 presets.js 里声明 engine，由 boot.js 分流到对应构建器。梵高只是其中一个。
 *
 * 参数沿笔画传下去（aT / aInk / aDry / aSide / aWidth / aWash），片元里才算墨，
 * 所以画面不是贴图，是每帧由 shader 算出来的笔。
 */
import {
  BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute, Color,
  Mesh, ShaderMaterial, DoubleSide, NormalBlending,
} from "../../vendor/three.module.js";

// 全部按 sRGB 直接写进 ShaderMaterial（three 不会替 ShaderMaterial 做色彩空间转换）。
export const PAPER = [0.957, 0.902, 0.760];   // 暖米宣纸：留白要亮，不是灰白
export const INK = [0.075, 0.070, 0.066];     // 焦墨
export const AZURE = [0.15, 0.44, 0.68];      // 石青
export const MALACHITE = [0.13, 0.55, 0.34];  // 石绿
export const OCHRE = [0.63, 0.36, 0.14];      // 赭石
export const GOLD = [0.98, 0.71, 0.20];       // 琉璃金
export const CINNABAR = [0.84, 0.17, 0.10];   // 朱砂
export const PEACH = [0.96, 0.53, 0.56];      // 桃花
export const WARM = [0.98, 0.80, 0.43];       // 暖霞
export const CLOUD = [0.99, 0.86, 0.78];      // 祥云粉白

const VERT = `
attribute float aSide, aT, aWidth, aInk, aDry, aSeed, aWash;
attribute vec3 aColor;
varying float vSide, vT, vWidth, vInk, vDry, vSeed, vWash;
varying vec3 vColor;
void main() {
  vSide = aSide; vT = aT; vWidth = aWidth; vInk = aInk;
  vDry = aDry; vSeed = aSeed; vWash = aWash; vColor = aColor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform vec3 uPaper;
varying float vSide, vT, vWidth, vInk, vDry, vSeed, vWash;
varying vec3 vColor;

void main() {
  float t = vT;
  // 墨分六阶：焦、浓、重、淡、清、纸。沿笔画有枯湿浓淡的呼吸。
  float amt = clamp(vInk + 0.055 * sin(t * 19.0 + vSeed * 23.0)
                          + 0.035 * sin(t * 57.0 + vSeed * 9.0), 0.0, 1.0);
  float q = floor(amt * 5.0 + 0.5) / 5.0;
  vec3 inkCol = mix(vec3(0.052, 0.049, 0.047), uPaper, q);
  inkCol *= mix(vec3(0.93, 0.96, 1.05), vec3(1.05, 1.00, 0.93), q); // 焦墨冷、淡墨暖
  // 淡彩轻染：颜色只薄薄压在墨上，不盖掉骨线。
  vec3 col = mix(inkCol, vColor, vWash * (0.42 + 0.30 * q));
  // 枯笔飞白：收笔处墨少，笔毫分叉，露出一条条纸白。
  float fib = 0.5 + 0.5 * sin(t * 230.0 + vSide * 11.0 + vSeed * 37.0);
  float dry = smoothstep(0.50, 0.94, amt) * vDry * smoothstep(0.42, 0.88, fib);
  col = mix(col, uPaper, dry * 0.72);
  // 侧锋：一侧笔毫铺开（实），一侧笔锋提起（虚）；边缘洇墨略微晕开。
  float edge = smoothstep(0.58, 1.0, abs(vSide));
  float sideBias = mix(1.0, 0.66, smoothstep(-0.4, 1.0, vSide));
  float alpha = (1.0 - edge * 0.42) * sideBias;
  alpha *= mix(1.0, 0.80, smoothstep(0.25, 1.20, vWidth)); // 大片淡彩更透
  col = mix(col, uPaper * 0.90, edge * 0.14);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

export function createInkMaterial() {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { uPaper: { value: new Color(PAPER[0], PAPER[1], PAPER[2]) } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    blending: NormalBlending,
  });
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Catmull-Rom：把几个控制点抹成一条劲秀流畅的长线。 */
function sampleSpline(pts, n) {
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  const out = [];
  for (let s = 0; s < n; s++) {
    const u = (s / (n - 1)) * (pts.length - 1);
    const i = Math.floor(u), f = u - i, t = f, t2 = t * t, t3 = t2 * t;
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const cr = (a, b, c, d) =>
      0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
    out.push({ x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y) });
  }
  return out;
}

/** 提按顿挫：起笔轻、行笔铺毫、几处顿笔突然加粗、收笔提锋。 */
function pressure(t, seed, o) {
  const env = Math.pow(Math.sin(Math.PI * clamp01(t)), o.soft ? 0.85 : 0.38);
  let p = 0.26 + 0.74 * env;
  if (!o.flat) {
    const marks = [0.18, 0.47, 0.76];
    for (let j = 0; j < marks.length; j++) {
      const k = marks[j] + 0.03 * Math.sin(seed * 3.1 + j * 2.7);
      const d = t - k;
      p += 0.60 * Math.exp(-(d * d) / 0.0012);
    }
    p *= 1 + 0.20 * Math.sin(t * 15.0 + seed * 7.0);
  }
  return Math.max(0.06, p);
}

/**
 * 一层的全部笔画合并成一个 geometry，减少 draw call。
 * renderOrder 由层深决定，depthTest 关掉，谁先画谁在后，完全可控。
 */
export class InkLayer {
  constructor(material, order = 0) {
    this.material = material;
    this.order = order;
    this.pos = []; this.side = []; this.t = []; this.width = [];
    this.ink = []; this.dry = []; this.seed = []; this.wash = [];
    this.color = []; this.idx = [];
  }

  /**
   * pts: [{x,y}, ...]
   * opts: width 线宽 / ink 墨量(0焦→1纸) / color 淡彩 / wash 淡彩强度 /
   *       dry 枯笔 / seed / z / flat 界画匀线 / soft 淡彩柔线
   */
  stroke(pts, o = {}) {
    if (!pts || pts.length < 2) return this;
    const n = Math.max(16, Math.min(180, (pts.length - 1) * 12));
    const s = sampleSpline(pts, n);
    const width = o.width ?? 0.045;
    const ink0 = o.ink ?? 0.10;
    const color = o.color || INK;
    const wash = o.wash ?? 0;
    const dry = o.dry ?? 0.55;
    const seed = o.seed ?? Math.random() * 100;
    const z = o.z ?? 0;
    const base = this.pos.length / 3;

    for (let i = 0; i < n; i++) {
      const p = s[i];
      const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)];
      let dx = b.x - a.x, dy = b.y - a.y;
      const L = Math.hypot(dx, dy) || 1;
      dx /= L; dy /= L;
      const nx = -dy, ny = dx;
      const t = i / (n - 1);
      const w = width * pressure(t, seed, o);
      const inkHere = clamp01(ink0 + 0.20 * t + 0.06 * Math.sin(t * 8 + seed));
      for (const side of [-1, 1]) {
        this.pos.push(p.x + nx * w * 0.5 * side, p.y + ny * w * 0.5 * side, z);
        this.side.push(side); this.t.push(t); this.width.push(w);
        this.ink.push(inkHere); this.dry.push(dry); this.seed.push(seed);
        this.wash.push(wash); this.color.push(color[0], color[1], color[2]);
      }
      if (i < n - 1) {
        const v = base + i * 2;
        this.idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
    }
    return this;
  }

  build() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    g.setAttribute("aSide", new Float32BufferAttribute(this.side, 1));
    g.setAttribute("aT", new Float32BufferAttribute(this.t, 1));
    g.setAttribute("aWidth", new Float32BufferAttribute(this.width, 1));
    g.setAttribute("aInk", new Float32BufferAttribute(this.ink, 1));
    g.setAttribute("aDry", new Float32BufferAttribute(this.dry, 1));
    g.setAttribute("aSeed", new Float32BufferAttribute(this.seed, 1));
    g.setAttribute("aWash", new Float32BufferAttribute(this.wash, 1));
    g.setAttribute("aColor", new Float32BufferAttribute(this.color, 3));
    g.setIndex(new Uint32BufferAttribute(this.idx, 1));
    const m = new Mesh(g, this.material);
    m.frustumCulled = false;
    m.renderOrder = this.order;
    return m;
  }
}

// ── 造形小工具：给场景构建器用的曲线原语 ─────────────────────────────────
export const P = (pairs) => {
  const out = [];
  for (let i = 0; i < pairs.length; i += 2) out.push({ x: pairs[i], y: pairs[i + 1] });
  return out;
};

export function wave(x0, x1, y, amp, cycles, phase = 0, n = 14) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push({ x: x0 + (x1 - x0) * t, y: y + amp * Math.sin(t * cycles * Math.PI * 2 + phase) });
  }
  return out;
}

/** 如意云头：一条回旋卷纹，从外圈卷到云心，再甩出云尾。 */
export function ruyiHead(cx, cy, r, turns = 1.65, phase = 0, n = 46) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ang = phase + t * turns * Math.PI * 2;
    const rad = r * (1 - 0.78 * t);
    out.push({ x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad * 0.72 });
  }
  return out;
}
