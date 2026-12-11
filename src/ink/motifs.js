/**
 * ink/motifs —— 「底层」的母题库：一根骨法线能画出什么。
 *
 * 这里是**公共笔画**，不是某一幅画的内容。四幅中国画各自在
 * src/inkscroll/scenes.js 里挑自己要的母题、按自己的构图组合，
 * 谁也不加载别人的世界。梵高引擎完全不碰这个文件。
 *
 * 所有形状都是 InkLayer 的连续笔画（提按顿挫 / 墨分六阶 / 枯笔飞白 /
 * 侧锋洇墨 / 淡彩轻染），没有贴图、没有短笔触点阵、没有 surface-kind 方向场。
 */
import { Mesh, PlaneGeometry, ShaderMaterial, Color } from "../../vendor/three.module.js";
import {
  InkLayer, PAPER, INK, AZURE, MALACHITE, OCHRE, GOLD, CINNABAR, PEACH, WARM, CLOUD,
  P, wave, ruyiHead,
} from "../tangyin/inkLine.js";

export { InkLayer, P, wave, ruyiHead, PAPER, INK, AZURE, MALACHITE, OCHRE, GOLD, CINNABAR, PEACH, WARM, CLOUD };

export function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 宣纸底：暖米留白 + 一抹地平线色 + 纸纤维。参数化，四幅各自定色。 */
export function makeBackground(warm = WARM, paper = PAPER) {
  const mat = new ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform vec3 uPaper, uWarm;
      void main(){
        float y = vUv.y;
        vec3 c = mix(uWarm * 1.04, uPaper, smoothstep(0.02, 0.62, y));
        c = mix(c, uPaper * 1.015, smoothstep(0.62, 1.0, y) * 0.55);
        c = mix(c, uPaper * 1.02, exp(-pow((y - 0.52) * 7.0, 2.0)) * 0.35);
        float g = fract(sin(dot(vUv * vec2(813.0, 271.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        c += g * 0.014;
        gl_FragColor = vec4(c, 1.0);
      }`,
    uniforms: {
      uPaper: { value: new Color(paper[0], paper[1], paper[2]) },
      uWarm: { value: new Color(warm[0], warm[1], warm[2]) },
    },
    depthTest: false, depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(400, 240), mat);
  mesh.position.z = -95;
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

const LN = (L, pts, o = {}) => L.stroke(pts, {
  width: 0.05, color: INK, ink: 0.16, dry: 0.55, seed: 1, ...o,
});

// ── 天与山 ────────────────────────────────────────────────────────────────
export function cloud(L, cx, cy, s, seed) {
  const r = rand(seed);
  for (let k = 0; k < 3; k++) {
    const x = cx + (k - 1) * 1.5 * s;
    const y = cy + Math.sin(k * 2.1 + seed) * 0.35 * s;
    const rr = (0.95 - k * 0.16) * s;
    const head = ruyiHead(x, y, rr, 1.7, k * 0.7 + seed, 44);
    L.stroke(head, { width: 1.05 * s, color: CLOUD, wash: 1, ink: 0.80, dry: 0.14, soft: true, seed: seed + k });
    L.stroke(head, { width: 0.042 * s, color: OCHRE, wash: 0.28, ink: 0.46, dry: 0.35, seed: seed + k });
    const tail = wave(x + rr * 0.2, x + rr * 3.4, y - 0.25 * s, 0.28 * s, 1.1, k + seed, 12);
    L.stroke(tail, { width: 0.038 * s, color: OCHRE, wash: 0.25, ink: 0.58, dry: 0.7, seed: seed + k });
    L.stroke(tail.map((p) => ({ x: p.x, y: p.y - 0.34 * s })), {
      width: 0.028 * s, color: OCHRE, wash: 0.2, ink: 0.72, dry: 0.8, seed: seed + k,
    });
  }
  L.stroke(P([cx - 1.2 * s, cy - 0.7 * s, cx + 1.4 * s, cy - 0.62 * s]), {
    width: 0.16 * s, color: CLOUD, wash: 0.8, ink: 0.86, dry: 0.2, soft: true, seed: r() * 90,
  });
}

export function mountain(L, cx, baseY, w, h, color, seed) {
  const r = rand(seed);
  const ridge = [];
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const x = cx - w / 2 + w * t;
    const jag = 0.16 * Math.sin(t * 19 + seed) + 0.09 * Math.sin(t * 37 + seed * 2);
    ridge.push({ x, y: baseY + h * Math.pow(Math.sin(t * Math.PI), 0.7) * (1 + jag) + (r() - 0.5) * 0.12 });
  }
  for (let k = 0; k < 3; k++) {
    L.stroke(ridge.map((p) => ({ x: p.x, y: p.y - (0.55 + k * 0.75) })), {
      width: 1.15 + k * 0.35, color, wash: 1, ink: 0.74 + k * 0.06,
      dry: 0.12, soft: true, seed: seed + k,
    });
  }
  L.stroke(ridge, { width: 0.055, color: INK, ink: 0.13, dry: 0.55, seed });
  for (let k = 0; k < 13; k++) {
    const t = 0.12 + 0.76 * r();
    const x = cx - w / 2 + w * t;
    const y = baseY + h * Math.sin(t * Math.PI) * (0.55 + 0.3 * r());
    const len = 0.4 + r() * 0.7;
    L.stroke(P([x, y, x + 0.22, y - len * 0.6, x + 0.42, y - len]), {
      width: 0.028, color: INK, ink: 0.30 + r() * 0.35, dry: 0.85, seed: seed + k,
    });
  }
}

export function stream(L, x0, x1, y, s, seed, color = AZURE) {
  const top = wave(x0, x1, y, 0.42 * s, 1.6, seed, 24);
  const bottom = wave(x0, x1, y - 1.5 * s, 0.42 * s, 1.6, seed, 24);
  L.stroke(top.map((p) => ({ x: p.x, y: p.y - 0.75 * s })), {
    width: 1.7 * s, color, wash: 1, ink: 0.84, dry: 0.1, soft: true, seed,
  });
  L.stroke(top, { width: 0.048 * s, color: INK, ink: 0.62, dry: 0.6, seed });
  L.stroke(bottom, { width: 0.042 * s, color: INK, ink: 0.70, dry: 0.7, seed: seed + 1 });
  for (let k = 0; k < 9; k++) {
    const x = x0 + (x1 - x0) * (0.08 + 0.84 * (k / 9));
    const yy = y - 0.6 * s - 0.35 * s * Math.sin(k * 2.1 + seed);
    L.stroke(wave(x, x + 1.1 * s, yy, 0.055 * s, 1.0, k + seed, 6), {
      width: 0.026 * s, color: INK, ink: 0.76, dry: 0.8, seed: seed + k,
    });
  }
}

export function peach(L, cx, cy, s, seed) {
  const r = rand(seed);
  L.stroke(P([cx - 1.7 * s, cy - 1.6 * s, cx - 0.9 * s, cy - 0.7 * s, cx - 0.2 * s, cy - 0.15 * s,
              cx + 0.55 * s, cy + 0.35 * s, cx + 1.35 * s, cy + 0.5 * s]), {
    width: 0.10 * s, color: INK, ink: 0.12, dry: 0.7, seed,
  });
  for (let k = 0; k < 4; k++) {
    const t = 0.25 + k * 0.2, bx = cx - 1.7 * s + t * 3.05 * s, by = cy - 1.6 * s + t * 2.1 * s;
    L.stroke(P([bx, by, bx + 0.35 * s, by + 0.55 * s, bx + 0.7 * s, by + 0.72 * s]), {
      width: 0.055 * s, color: INK, ink: 0.22, dry: 0.8, seed: seed + k,
    });
  }
  for (let k = 0; k < 22; k++) {
    const t = r(), x = cx - 1.6 * s + t * 2.9 * s + (r() - 0.5) * 0.5 * s;
    const y = cy - 1.5 * s + t * 2.0 * s + (r() - 0.5) * 0.9 * s, sz = (0.10 + r() * 0.11) * s;
    L.stroke(P([x - sz, y, x + sz, y + sz * 0.3]), {
      width: sz * 1.5, color: PEACH, wash: 1, ink: 0.56, dry: 0.15, soft: true, seed: seed + k,
    });
    L.stroke(P([x, y, x + sz * 0.2, y + sz * 0.2]), {
      width: sz * 0.35, color: CINNABAR, wash: 1, ink: 0.30, dry: 0.1, seed: seed + k,
    });
  }
}

export function rock(L, cx, cy, s, seed) {
  const r = rand(seed);
  L.stroke(P([cx - s, cy - 0.2 * s, cx - 0.55 * s, cy + 0.45 * s, cx - 0.05 * s, cy + 0.72 * s,
              cx + 0.6 * s, cy + 0.5 * s, cx + s, cy - 0.1 * s, cx + 0.55 * s, cy - 0.45 * s,
              cx - 0.45 * s, cy - 0.5 * s, cx - s, cy - 0.2 * s]), {
    width: 0.062 * s, color: INK, ink: 0.16, dry: 0.6, seed,
  });
  L.stroke(P([cx - 0.7 * s, cy + 0.1 * s, cx + 0.65 * s, cy - 0.05 * s]), {
    width: 0.55 * s, color: OCHRE, wash: 0.85, ink: 0.80, dry: 0.25, soft: true, seed,
  });
  for (let k = 0; k < 7; k++) {
    const x = cx - 0.7 * s + r() * 1.4 * s, y = cy - 0.35 * s + r() * 0.7 * s;
    L.stroke(P([x, y, x + 0.18 * s, y - 0.42 * s]), {
      width: 0.032 * s, color: INK, ink: 0.28 + r() * 0.4, dry: 0.9, seed: seed + k,
    });
  }
}

/** 界画亭台：工整细线、朱柱、金顶、起翘檐口，白墙留白。 */
export function pavilion(L, cx, cy, s, seed) {
  const flat = { flat: true, dry: 0.18 }, w = 2.5 * s, h = 1.7 * s;
  LN(L, P([cx - w, cy, cx + w, cy]), { width: 0.075 * s, ink: 0.24, ...flat, seed });
  LN(L, P([cx - w * 0.92, cy - 0.22 * s, cx + w * 0.92, cy - 0.22 * s]), {
    width: 0.05 * s, color: OCHRE, wash: 0.5, ink: 0.55, ...flat, seed,
  });
  for (const dx of [-0.78, -0.26, 0.26, 0.78]) {
    LN(L, P([cx + dx * w, cy, cx + dx * w, cy + h * 0.82]), {
      width: 0.105 * s, color: CINNABAR, wash: 0.9, ink: 0.42, ...flat, seed: seed + dx,
    });
  }
  L.stroke(P([cx - w * 1.05, cy + h * 0.82, cx, cy + h * 1.28, cx + w * 1.05, cy + h * 0.82]), {
    width: 0.62 * s, color: GOLD, wash: 1, ink: 0.66, dry: 0.18, soft: true, seed,
  });
  LN(L, P([cx - w * 1.18, cy + h * 0.76, cx - w * 0.92, cy + h * 0.90, cx, cy + h * 1.34,
           cx + w * 0.92, cy + h * 0.90, cx + w * 1.18, cy + h * 0.76]), { width: 0.05 * s, seed });
  for (let i = -4; i <= 4; i++) {
    const x = cx + (i / 4) * w * 0.86;
    LN(L, P([x, cy + 0.06 * s, x, cy + 0.42 * s]), {
      width: 0.035 * s, color: CINNABAR, wash: 0.8, ink: 0.45, ...flat, seed: seed + i,
    });
  }
  LN(L, P([cx - w * 0.9, cy + 0.42 * s, cx + w * 0.9, cy + 0.42 * s]), {
    width: 0.05 * s, color: CINNABAR, wash: 0.85, ink: 0.35, ...flat, seed,
  });
}

// ── 玩家：修好的牛 + 骑牛白衣高士 ─────────────────────────────────────────
export function ox(L, cx, cy, s) {
  const ln = (pts, o = {}) => L.stroke(pts, { width: 0.065 * s, color: INK, ink: 0.14, dry: 0.5, seed: 91, ...o });
  // 肩、腹、臀三笔短淡彩分段铺，起伏出来，不再是一条横扫的「桌面」
  L.stroke(P([cx - 1.05 * s, cy + 0.16 * s, cx - 0.35 * s, cy + 0.10 * s]), {
    width: 0.92 * s, color: [0.44, 0.33, 0.22], wash: 0.85, ink: 0.80, dry: 0.16, soft: true, seed: 90,
  });
  L.stroke(P([cx - 0.20 * s, cy - 0.04 * s, cx + 0.60 * s, cy - 0.02 * s]), {
    width: 1.00 * s, color: [0.46, 0.35, 0.24], wash: 0.85, ink: 0.80, dry: 0.16, soft: true, seed: 108,
  });
  L.stroke(P([cx + 0.75 * s, cy + 0.14 * s, cx + 1.15 * s, cy + 0.20 * s]), {
    width: 0.86 * s, color: [0.42, 0.31, 0.21], wash: 0.85, ink: 0.80, dry: 0.16, soft: true, seed: 109,
  });
  // 背线：肩峰 → 背 → 臀，一条劲秀长线
  ln(P([cx - 1.30 * s, cy + 0.20 * s, cx - 0.95 * s, cy + 0.62 * s, cx - 0.20 * s, cy + 0.70 * s,
        cx + 0.65 * s, cy + 0.58 * s, cx + 1.18 * s, cy + 0.32 * s, cx + 1.32 * s, cy - 0.02 * s]), {
    width: 0.095 * s, seed: 92,
  });
  // 腹线与胸
  ln(P([cx - 1.12 * s, cy - 0.34 * s, cx - 0.45 * s, cy - 0.58 * s,
        cx + 0.45 * s, cy - 0.56 * s, cx + 1.10 * s, cy - 0.34 * s]), { width: 0.08 * s, seed: 93 });
  ln(P([cx + 1.20 * s, cy + 0.28 * s, cx + 1.34 * s, cy - 0.20 * s, cx + 1.12 * s, cy - 0.42 * s]), {
    width: 0.07 * s, seed: 94,
  });
  // 颈：头与躯干连上，避免头悬在空中
  ln(P([cx - 1.28 * s, cy + 0.20 * s, cx - 1.42 * s, cy - 0.10 * s, cx - 1.24 * s, cy - 0.34 * s]), {
    width: 0.075 * s, seed: 112,
  });
  // 头：从肩往前下方伸，鼻口明确
  ln(P([cx - 1.28 * s, cy + 0.22 * s, cx - 1.62 * s, cy + 0.02 * s, cx - 1.92 * s, cy - 0.24 * s,
        cx - 2.02 * s, cy - 0.58 * s, cx - 1.84 * s, cy - 0.76 * s, cx - 1.56 * s, cy - 0.70 * s]), {
    width: 0.09 * s, seed: 95,
  });
  ln(P([cx - 1.84 * s, cy - 0.76 * s, cx - 1.66 * s, cy - 0.82 * s, cx - 1.52 * s, cy - 0.70 * s]), {
    width: 0.055 * s, seed: 96,
  });
  // 两只大弯角（牛最认得出的地方）
  ln(P([cx - 1.68 * s, cy + 0.06 * s, cx - 2.02 * s, cy + 0.44 * s, cx - 2.42 * s, cy + 0.40 * s,
        cx - 2.56 * s, cy + 0.18 * s]), { width: 0.085 * s, seed: 97 });
  ln(P([cx - 1.60 * s, cy + 0.10 * s, cx - 1.88 * s, cy + 0.58 * s, cx - 2.20 * s, cy + 0.62 * s,
        cx - 2.32 * s, cy + 0.48 * s]), { width: 0.075 * s, seed: 98 });
  // 耳、眼、鼻孔
  ln(P([cx - 1.62 * s, cy - 0.02 * s, cx - 1.88 * s, cy - 0.16 * s]), { width: 0.06 * s, seed: 99 });
  ln(P([cx - 1.80 * s, cy - 0.38 * s, cx - 1.74 * s, cy - 0.36 * s]), { width: 0.07 * s, ink: 0.02, seed: 100 });
  ln(P([cx - 1.92 * s, cy - 0.66 * s, cx - 1.88 * s, cy - 0.64 * s]), { width: 0.05 * s, ink: 0.05, seed: 101 });
  // 四条腿：带膝转折与蹄，前后错开，不再像凳子腿
  for (const [dx, dy, len, sd] of [[-0.92, -0.42, 0.95, 102], [-0.42, -0.52, 0.86, 103],
                                    [0.52, -0.48, 0.88, 104], [0.98, -0.34, 0.96, 105]]) {
    ln(P([cx + dx * s, cy + dy * s,
          cx + (dx + 0.06) * s, cy + (dy - len * 0.55) * s,
          cx + (dx - 0.02) * s, cy + (dy - len) * s,
          cx + (dx + 0.16) * s, cy + (dy - len) * s]), { width: 0.10 * s, seed: sd });
  }
  // 尾：从臀甩出，末端一撮
  ln(P([cx + 1.30 * s, cy + 0.30 * s, cx + 1.62 * s, cy - 0.06 * s,
        cx + 1.72 * s, cy - 0.46 * s, cx + 1.82 * s, cy - 0.62 * s]), {
    width: 0.05 * s, dry: 0.85, seed: 106,
  });
  // 牛背上一笔淡墨，坐骑的鞍感（不指定鞍具，等逐项定）
  L.stroke(P([cx - 0.45 * s, cy + 0.68 * s, cx + 0.35 * s, cy + 0.66 * s]), {
    width: 0.30 * s, color: [0.36, 0.28, 0.20], wash: 0.7, ink: 0.72,
    dry: 0.3, soft: true, seed: 107,
  });
}

export function seatedScholar(L, cx, cy, s) {
  const ln = (pts, o = {}) => L.stroke(pts, { width: 0.06 * s, color: INK, ink: 0.14, dry: 0.5, seed: 71, ...o });
  ln(P([cx - 0.42 * s, cy + 1.72 * s, cx - 0.30 * s, cy + 2.02 * s,
        cx + 0.30 * s, cy + 2.02 * s, cx + 0.42 * s, cy + 1.72 * s]),
    { width: 0.06 * s, ink: 0.12, dry: 0.3, flat: true, seed: 71 });
  ln(P([cx - 0.26 * s, cy + 1.68 * s, cx - 0.28 * s, cy + 1.38 * s, cx, cy + 1.20 * s,
        cx + 0.28 * s, cy + 1.38 * s, cx + 0.26 * s, cy + 1.68 * s]),
    { width: 0.042 * s, ink: 0.42, dry: 0.25, seed: 72 });
  L.stroke(P([cx - 0.35 * s, cy + 0.95 * s, cx + 0.35 * s, cy + 0.95 * s]), {
    width: 1.15 * s, color: [0.90, 0.90, 0.86], wash: 0.75, ink: 0.90, dry: 0.1, soft: true, seed: 77,
  });
  ln(P([cx - 0.30 * s, cy + 1.22 * s, cx - 0.58 * s, cy + 0.55 * s,
        cx - 0.50 * s, cy - 0.10 * s, cx - 0.30 * s, cy - 0.45 * s]), { width: 0.075 * s, seed: 73 });
  ln(P([cx + 0.30 * s, cy + 1.22 * s, cx + 0.56 * s, cy + 0.50 * s,
        cx + 0.46 * s, cy - 0.10 * s, cx + 0.32 * s, cy - 0.45 * s]), { width: 0.075 * s, seed: 74 });
  ln(P([cx - 0.62 * s, cy - 0.35 * s, cx - 0.10 * s, cy - 0.52 * s, cx + 0.55 * s, cy - 0.35 * s]),
    { width: 0.07 * s, ink: 0.20, seed: 75 });
  ln(P([cx + 0.34 * s, cy - 0.42 * s, cx + 0.46 * s, cy - 1.05 * s, cx + 0.30 * s, cy - 1.25 * s]),
    { width: 0.065 * s, ink: 0.24, seed: 79 });
  for (const dx of [-0.26, 0.04, 0.28]) {
    ln(P([cx + dx * s, cy + 0.9 * s, cx + dx * 1.15 * s, cy + 0.1 * s, cx + dx * 1.05 * s, cy - 0.35 * s]),
      { width: 0.032 * s, ink: 0.46, dry: 0.75, seed: 76 + dx * 10 });
  }
  ln(P([cx + 0.40 * s, cy + 0.45 * s, cx + 0.78 * s, cy + 0.05 * s, cx + 1.05 * s, cy - 0.30 * s]),
    { width: 0.045 * s, ink: 0.30, seed: 80 });
  ln(P([cx - 0.42 * s, cy + 0.10 * s, cx + 0.42 * s, cy + 0.10 * s]), {
    width: 0.085 * s, color: CINNABAR, wash: 0.7, ink: 0.40, dry: 0.2, flat: true, seed: 78,
  });
}

// ── NPC：三种身份，各自新画，不含任何旧模型 ────────────────────────────────
/** kind: woodcutter 樵夫 / attendant 书童 / lady 提篮仕女 / plain 白模 */
export function npc(L, cx, cy, s, kind = "plain", seed = 1) {
  const ln = (pts, o = {}) => L.stroke(pts, { width: 0.052 * s, color: INK, ink: 0.38, dry: 0.6, seed, ...o });
  const robe = kind === "lady" ? [0.94, 0.72, 0.72] : kind === "attendant" ? [0.55, 0.68, 0.62]
             : kind === "woodcutter" ? [0.62, 0.48, 0.30] : [0.86, 0.86, 0.82];
  L.stroke(P([cx - 0.22 * s, cy + 0.6 * s, cx + 0.22 * s, cy + 0.6 * s]), {
    width: 0.62 * s, color: robe, wash: 0.72, ink: 0.88, dry: 0.1, soft: true, seed: seed + 7,
  });
  ln(P([cx - 0.22 * s, cy + 1.55 * s, cx - 0.24 * s, cy + 1.30 * s, cx, cy + 1.16 * s,
        cx + 0.24 * s, cy + 1.30 * s, cx + 0.22 * s, cy + 1.55 * s]),
    { width: 0.04 * s, ink: 0.34, seed: seed + 1 });
  ln(P([cx - 0.20 * s, cy + 1.18 * s, cx - 0.34 * s, cy + 0.40 * s,
        cx - 0.28 * s, cy - 0.50 * s, cx - 0.42 * s, cy - 1.20 * s]), { seed: seed + 2 });
  ln(P([cx + 0.20 * s, cy + 1.18 * s, cx + 0.34 * s, cy + 0.40 * s,
        cx + 0.28 * s, cy - 0.50 * s, cx + 0.42 * s, cy - 1.20 * s]), { seed: seed + 3 });
  ln(P([cx - 0.42 * s, cy - 1.20 * s, cx, cy - 1.30 * s, cx + 0.42 * s, cy - 1.20 * s]),
    { ink: 0.48, seed: seed + 4 });
  ln(P([cx - 0.24 * s, cy + 1.05 * s, cx - 0.52 * s, cy + 0.25 * s]), { ink: 0.50, seed: seed + 5 });
  ln(P([cx + 0.24 * s, cy + 1.05 * s, cx + 0.52 * s, cy + 0.25 * s]), { ink: 0.50, seed: seed + 6 });

  if (kind === "woodcutter") {
    // 斗笠 + 肩上柴捆（短撇）
    ln(P([cx - 0.46 * s, cy + 1.60 * s, cx, cy + 1.86 * s, cx + 0.46 * s, cy + 1.60 * s]),
      { width: 0.06 * s, flat: true, seed: seed + 10 });
    for (let k = 0; k < 6; k++) {
      const y = cy + 0.85 * s + k * 0.10 * s;
      ln(P([cx + 0.42 * s, y, cx + 1.05 * s + (k % 2) * 0.12 * s, y + 0.28 * s]),
        { width: 0.045 * s, color: OCHRE, wash: 0.6, ink: 0.45, seed: seed + 20 + k });
    }
    ln(P([cx - 0.24 * s, cy + 1.05 * s, cx + 0.42 * s, cy + 0.85 * s]), { seed: seed + 11 });
  } else if (kind === "attendant") {
    // 总角双髻 + 怀抱书卷
    ln(P([cx - 0.20 * s, cy + 1.58 * s, cx - 0.34 * s, cy + 1.86 * s]), { seed: seed + 12 });
    ln(P([cx + 0.20 * s, cy + 1.58 * s, cx + 0.34 * s, cy + 1.86 * s]), { seed: seed + 13 });
    L.stroke(P([cx - 0.46 * s, cy + 0.42 * s, cx + 0.10 * s, cy + 0.36 * s]), {
      width: 0.22 * s, color: [0.94, 0.88, 0.72], wash: 0.9, ink: 0.72, dry: 0.15, soft: true, seed: seed + 14,
    });
    ln(P([cx - 0.46 * s, cy + 0.52 * s, cx + 0.10 * s, cy + 0.46 * s]),
      { width: 0.03 * s, flat: true, seed: seed + 15 });
  } else if (kind === "lady") {
    // 高髻、长裙、提篮
    ln(P([cx - 0.16 * s, cy + 1.56 * s, cx, cy + 1.92 * s, cx + 0.16 * s, cy + 1.56 * s]),
      { width: 0.05 * s, seed: seed + 16 });
    ln(P([cx - 0.42 * s, cy - 1.20 * s, cx - 0.52 * s, cy - 1.34 * s, cx + 0.52 * s, cy - 1.34 * s,
          cx + 0.42 * s, cy - 1.20 * s]), { width: 0.055 * s, seed: seed + 17 });
    ln(P([cx + 0.52 * s, cy + 0.25 * s, cx + 0.78 * s, cy - 0.30 * s]), { seed: seed + 18 });
    L.stroke(P([cx + 0.62 * s, cy - 0.36 * s, cx + 1.02 * s, cy - 0.36 * s]), {
      width: 0.24 * s, color: OCHRE, wash: 0.85, ink: 0.66, dry: 0.2, soft: true, seed: seed + 19,
    });
    ln(P([cx + 0.68 * s, cy - 0.24 * s, cx + 0.92 * s, cy - 0.10 * s]), { width: 0.03 * s, seed: seed + 21 });
    for (let k = 0; k < 5; k++) {
      L.stroke(P([cx + 0.66 * s + k * 0.08 * s, cy - 0.12 * s, cx + 0.70 * s + k * 0.08 * s, cy - 0.06 * s]), {
        width: 0.07 * s, color: PEACH, wash: 1, ink: 0.55, dry: 0.2, seed: seed + 30 + k,
      });
    }
  }
}

// ── 房屋：三种类型，各自新画 ──────────────────────────────────────────────
/** kind: dwelling 白墙黛瓦民居 / tavern 酒肆 / academy 书院亭榭 */
export function house(L, cx, cy, s, kind = "dwelling", seed = 1) {
  const w = (kind === "academy" ? 3.1 : 2.4) * s, h = 1.9 * s;
  const flat = { flat: true, dry: 0.18 };
  const roof = kind === "tavern" ? [0.32, 0.24, 0.18] : [0.20, 0.29, 0.35];
  L.stroke(P([cx - w, cy + h * 0.72, cx, cy + h * 1.08, cx + w, cy + h * 0.72]), {
    width: 0.68 * s, color: roof, wash: 0.9, ink: 0.52, dry: 0.22, soft: true, seed,
  });
  LN(L, P([cx - w * 1.08, cy + h * 0.66, cx, cy + h * 1.14, cx + w * 1.08, cy + h * 0.66]),
    { width: 0.05 * s, ink: 0.14, dry: 0.3, seed: seed + 1 });
  LN(L, P([cx - w * 0.82, cy + h * 0.66, cx - w * 0.82, cy - h * 0.5]),
    { width: 0.055 * s, ink: 0.26, ...flat, seed: seed + 2 });
  LN(L, P([cx + w * 0.82, cy + h * 0.66, cx + w * 0.82, cy - h * 0.5]),
    { width: 0.055 * s, ink: 0.26, ...flat, seed: seed + 3 });
  LN(L, P([cx - w * 0.88, cy - h * 0.5, cx + w * 0.88, cy - h * 0.5]),
    { width: 0.07 * s, ink: 0.22, ...flat, seed: seed + 4 });
  // 门
  LN(L, P([cx - 0.32 * s, cy - h * 0.5, cx - 0.32 * s, cy + h * 0.16,
           cx + 0.32 * s, cy + h * 0.16, cx + 0.32 * s, cy - h * 0.5]),
    { width: 0.045 * s, ink: 0.30, ...flat, seed: seed + 5 });
  LN(L, P([cx - 0.20 * s, cy + h * 0.12, cx + 0.20 * s, cy + h * 0.12]), {
    width: 0.07 * s, color: CINNABAR, wash: 0.8, ink: 0.40, ...flat, seed: seed + 6,
  });
  // 窗棂
  for (const sx of [-1, 1]) {
    const wx = cx + sx * w * 0.52;
    LN(L, P([wx - 0.34 * s, cy + h * 0.42, wx + 0.34 * s, cy + h * 0.42, wx + 0.34 * s, cy + h * 0.06,
             wx - 0.34 * s, cy + h * 0.06, wx - 0.34 * s, cy + h * 0.42]),
      { width: 0.035 * s, ink: 0.34, ...flat, seed: seed + 7 + sx });
    LN(L, P([wx, cy + h * 0.42, wx, cy + h * 0.06]), { width: 0.028 * s, ink: 0.42, ...flat, seed: seed + 9 + sx });
    LN(L, P([wx - 0.34 * s, cy + h * 0.24, wx + 0.34 * s, cy + h * 0.24]),
      { width: 0.028 * s, ink: 0.42, ...flat, seed: seed + 11 + sx });
  }
  LN(L, P([cx - 0.55 * s, cy - h * 0.58, cx + 0.55 * s, cy - h * 0.58]), {
    width: 0.05 * s, color: OCHRE, wash: 0.5, ink: 0.55, ...flat, seed: seed + 13,
  });

  if (kind === "tavern") {
    // 酒旗、幌子、柜台
    const px = cx + w * 0.95;
    LN(L, P([px, cy + h * 0.55, px, cy + h * 1.55]), { width: 0.05 * s, ink: 0.24, flat: true, seed: seed + 20 });
    L.stroke(P([px, cy + h * 1.42, px + 0.62 * s, cy + h * 1.38]), {
      width: 0.52 * s, color: CINNABAR, wash: 0.9, ink: 0.48, dry: 0.2, soft: true, seed: seed + 21,
    });
    for (let k = 0; k < 3; k++) {
      LN(L, P([px + 0.12 * s, cy + h * (1.30 - k * 0.10),
               px + 0.50 * s, cy + h * (1.28 - k * 0.10)]),
        { width: 0.035 * s, color: [0.98, 0.92, 0.76], ink: 0.30, flat: true, seed: seed + 22 + k });
    }
    LN(L, P([px - 0.10 * s, cy - h * 0.10, px + 0.10 * s, cy - h * 0.10]),
      { width: 0.05 * s, color: GOLD, wash: 0.7, ink: 0.42, seed: seed + 25 });
  } else if (kind === "academy") {
    // 开间更大：加一列柱、阶前两株、匾额
    for (const dx of [-0.62, 0, 0.62]) {
      LN(L, P([cx + dx * w, cy - h * 0.48, cx + dx * w, cy + h * 0.62]),
        { width: 0.07 * s, color: CINNABAR, wash: 0.8, ink: 0.42, flat: true, seed: seed + 30 + dx * 10 });
    }
    L.stroke(P([cx - 0.55 * s, cy + h * 0.92, cx + 0.55 * s, cy + h * 0.92]), {
      width: 0.30 * s, color: [0.20, 0.16, 0.12], wash: 0.8, ink: 0.42, dry: 0.15, soft: true, seed: seed + 34,
    });
    LN(L, P([cx - 0.42 * s, cy + h * 0.92, cx + 0.42 * s, cy + h * 0.92]),
      { width: 0.035 * s, color: GOLD, wash: 0.8, ink: 0.30, flat: true, seed: seed + 35 });
  }
}

// ── 新增场景件：桥、舟、松、竹、柳 ────────────────────────────────────────
export function bridge(L, cx, cy, s, seed) {
  const w = 3.4 * s;
  // 拱桥：一道上拱的桥面 + 一道下拱 + 栏杆立柱
  const arc = P([cx - w, cy, cx - w * 0.6, cy + 0.55 * s, cx, cy + 0.78 * s,
                 cx + w * 0.6, cy + 0.55 * s, cx + w, cy]);
  L.stroke(arc, { width: 0.12 * s, color: OCHRE, wash: 0.8, ink: 0.52, dry: 0.3, soft: true, seed });
  L.stroke(arc, { width: 0.05 * s, color: INK, ink: 0.18, dry: 0.5, seed: seed + 1 });
  L.stroke(arc.map((p) => ({ x: p.x, y: p.y - 0.30 * s })), {
    width: 0.045 * s, color: INK, ink: 0.40, dry: 0.7, seed: seed + 2,
  });
  for (let k = -4; k <= 4; k++) {
    const t = (k + 4) / 8, x = cx - w + t * 2 * w;
    const y = cy + 0.78 * s * Math.sin(t * Math.PI);
    L.stroke(P([x, y, x, y + 0.42 * s]), {
      width: 0.04 * s, color: INK, ink: 0.30, flat: true, seed: seed + 10 + k,
    });
    L.stroke(arc.map((p) => ({ x: p.x, y: p.y + 0.40 * s })), {
      width: 0.035 * s, color: CINNABAR, wash: 0.7, ink: 0.45, flat: true, seed: seed + 20,
    });
  }
}

export function boat(L, cx, cy, s, seed) {
  // 一叶扁舟：船身两笔 + 篷 + 撑篙人影
  L.stroke(P([cx - 1.2 * s, cy, cx - 0.5 * s, cy - 0.28 * s, cx + 0.7 * s, cy - 0.28 * s,
              cx + 1.35 * s, cy + 0.06 * s]), {
    width: 0.10 * s, color: INK, ink: 0.16, dry: 0.5, seed,
  });
  L.stroke(P([cx - 1.2 * s, cy, cx + 1.35 * s, cy + 0.06 * s]), {
    width: 0.05 * s, color: INK, ink: 0.22, seed: seed + 1,
  });
  L.stroke(P([cx - 0.35 * s, cy + 0.02 * s, cx - 0.20 * s, cy + 0.48 * s,
              cx + 0.45 * s, cy + 0.48 * s, cx + 0.60 * s, cy + 0.02 * s]), {
    width: 0.30 * s, color: OCHRE, wash: 0.85, ink: 0.70, dry: 0.2, soft: true, seed: seed + 2,
  });
  L.stroke(P([cx + 0.90 * s, cy + 0.06 * s, cx + 1.05 * s, cy + 0.62 * s]), {
    width: 0.04 * s, color: INK, ink: 0.30, seed: seed + 3,
  });
}

export function pine(L, cx, cy, s, seed) {
  const r = rand(seed);
  L.stroke(P([cx, cy, cx + 0.08 * s, cy + 0.9 * s, cx - 0.04 * s, cy + 1.8 * s,
              cx + 0.12 * s, cy + 2.5 * s]), { width: 0.13 * s, color: INK, ink: 0.16, dry: 0.6, seed });
  for (let k = 0; k < 5; k++) {
    const y = cy + (0.8 + k * 0.38) * s, dir = k % 2 ? 1 : -1;
    const len = (0.9 - k * 0.09) * s;
    L.stroke(P([cx, y, cx + dir * len * 0.6, y + 0.16 * s, cx + dir * len, y + 0.06 * s]), {
      width: 0.07 * s, color: INK, ink: 0.20, dry: 0.7, seed: seed + k,
    });
    for (let j = 0; j < 7; j++) {
      const t = 0.35 + 0.65 * r(), x = cx + dir * len * t, yy = y + 0.12 * s + (r() - 0.5) * 0.18 * s;
      L.stroke(P([x, yy, x + dir * 0.16 * s, yy + 0.12 * s]), {
        width: 0.028 * s, color: MALACHITE, wash: 0.9, ink: 0.42, dry: 0.8, seed: seed + 10 + k * 7 + j,
      });
    }
  }
}

export function bamboo(L, cx, cy, s, seed) {
  const r = rand(seed);
  for (let k = 0; k < 4; k++) {
    const x = cx + (k - 1.5) * 0.42 * s, h = (2.2 + r() * 1.2) * s;
    L.stroke(P([x, cy, x + 0.04 * s, cy + h * 0.5, x - 0.03 * s, cy + h]), {
      width: 0.075 * s, color: MALACHITE, wash: 0.8, ink: 0.42, dry: 0.5, seed: seed + k,
    });
    for (let j = 1; j <= 4; j++) {
      const y = cy + (j / 5) * h;
      L.stroke(P([x - 0.10 * s, y, x + 0.12 * s, y]), {
        width: 0.025 * s, color: INK, ink: 0.22, flat: true, seed: seed + 20 + k * 5 + j,
      });
      const dir = j % 2 ? 1 : -1;
      L.stroke(P([x, y, x + dir * 0.5 * s, y + 0.26 * s, x + dir * 0.85 * s, y + 0.18 * s]), {
        width: 0.045 * s, color: MALACHITE, wash: 0.9, ink: 0.38, dry: 0.7, seed: seed + 40 + k * 5 + j,
      });
    }
  }
}

export function willow(L, cx, cy, s, seed) {
  const r = rand(seed);
  L.stroke(P([cx, cy, cx + 0.10 * s, cy + 0.9 * s, cx - 0.05 * s, cy + 1.9 * s]), {
    width: 0.14 * s, color: INK, ink: 0.18, dry: 0.6, seed,
  });
  for (let k = 0; k < 9; k++) {
    const a = -1.1 + (k / 8) * 2.2, x0 = cx + Math.sin(a) * 0.35 * s, y0 = cy + 1.85 * s;
    const x1 = cx + Math.sin(a) * 1.5 * s, len = (0.9 + r() * 0.7) * s;
    L.stroke(P([x0, y0, (x0 + x1) / 2, y0 - len * 0.5, x1, y0 - len]), {
      width: 0.035 * s, color: MALACHITE, wash: 0.85, ink: 0.48, dry: 0.75, seed: seed + k,
    });
  }
}
