/**
 * levels/wheat —— Wheatfield with Crows / 「Fly with the Crows」
 *
 * 玩法：这不是骑行关，是飞行关。按住 Space 拍翅膀往上爬，松手就往下沉，
 * 一路上收光球、躲开从画里飞出来的乌鸦。HUD 只给一个 "N m" 的剩余距离。
 *
 * 结构：整关没有地形，只有一层"麦田底板" + 乌鸦群 + 光球。
 * 底板的画（麦田与天空）来自 patches 里的 `plate`，乌鸦来自 `crows`。
 * 缺任何一张贴片都会让进关的 Promise.all reject，界面只显示
 * "That painting would not open"——所以这两张图一张都不能少。
 *
 * 改动注意：飞行手感全在升力/重力/水平漂移三个常数上，动一个就会改变整关难度；
 * 乌鸦的生成与俯冲轨迹是确定性的（同种子同轨迹），改随机源会让它变成另一关。
 *
 * 来源：dump/assets/wheat-*.js（Vite 的按需加载 chunk），已还原 three 的符号名。
 */


import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, Mesh, ShaderMaterial, Vector3 } from "../../vendor/three.module.js";
import { clamp, lerp, smoothstep } from "../lib/mathx.js";
import { buildGlowMesh as o, buildDabMesh as l, updateBikePose as u, buildSky as d, bikeDefaults as p } from "../world/kitlib.js";

var h = [
    {
      x: 0.30701,
      y: 0.5021,
      w: 0.08438,
      h: 0.04793,
      s: [0.16602, 0.59961, 0.45508, 0.75586],
      p: 0.479,
      q: 0.465,
      g: 1,
    },
    {
      x: 0.68415,
      y: 0.49611,
      w: 0.07184,
      h: 0.05033,
      s: [0.6543, 0.82812, 0.90039, 0.99219],
      p: 0.516,
      q: 0.553,
      g: 1,
    },
    {
      x: 0.26126,
      y: 0.69772,
      w: 0.06984,
      h: 0.0701,
      s: [0.00391, 0.76367, 0.24316, 0.99219],
      p: 0.488,
      q: 0.516,
      g: 0,
    },
    {
      x: 0.44413,
      y: 0.64829,
      w: 0.06442,
      h: 0.04673,
      s: [0.45898, 0.60352, 0.67969, 0.75586],
      p: 0.522,
      q: 0.465,
      g: 1,
    },
    {
      x: 0.46693,
      y: 0.53954,
      w: 0.06214,
      h: 0.04374,
      s: [0.68359, 0.61328, 0.89648, 0.75586],
      p: 0.459,
      q: 0.512,
      g: 1,
    },
    {
      x: 0.80944,
      y: 0.70671,
      w: 0.06129,
      h: 0.05692,
      s: [0.24707, 0.80664, 0.45703, 0.99219],
      p: 0.547,
      q: 0.55,
      g: 1,
    },
    {
      x: 0.38369,
      y: 0.58119,
      w: 0.0553,
      h: 0.05512,
      s: [0.46094, 0.8125, 0.65039, 0.99219],
      p: 0.412,
      q: 0.527,
      g: 0,
    },
    {
      x: 0.67104,
      y: 0.7121,
      w: 0.05359,
      h: 0.03056,
      s: [0.00391, 0.22461, 0.1875, 0.32422],
      p: 0.472,
      q: 0.488,
      g: 1,
    },
    {
      x: 0.73589,
      y: 0.55452,
      w: 0.05274,
      h: 0.03655,
      s: [0.42676, 0.4668, 0.60742, 0.58594],
      p: 0.585,
      q: 0.471,
      g: 1,
    },
    {
      x: 0.61018,
      y: 0.62582,
      w: 0.05217,
      h: 0.03775,
      s: [0.24414, 0.46289, 0.42285, 0.58594],
      p: 0.572,
      q: 0.531,
      g: 1,
    },
    {
      x: 0.71822,
      y: 0.73128,
      w: 0.05046,
      h: 0.03535,
      s: [0.61133, 0.4707, 0.78418, 0.58594],
      p: 0.498,
      q: 0.512,
      g: 1,
    },
    {
      x: 0.51226,
      y: 0.60725,
      w: 0.04618,
      h: 0.04973,
      s: [0.00391, 0.59375, 0.16211, 0.75586],
      p: 0.496,
      q: 0.513,
      g: 1,
    },
    {
      x: 0.79518,
      y: 0.77082,
      w: 0.04475,
      h: 0.03295,
      s: [0.23145, 0.33203, 0.38477, 0.43945],
      p: 0.495,
      q: 0.442,
      g: 1,
    },
    {
      x: 0.9303,
      y: 0.91372,
      w: 0.04304,
      h: 0.02636,
      s: [0.00391, 0.13086, 0.15137, 0.2168],
      p: 0.522,
      q: 0.575,
      g: 1,
    },
    {
      x: 0.62942,
      y: 0.60126,
      w: 0.04276,
      h: 0.03056,
      s: [0.72363, 0.33984, 0.87012, 0.43945],
      p: 0.451,
      q: 0.531,
      g: 1,
    },
    {
      x: 0.66063,
      y: 0.62552,
      w: 0.03962,
      h: 0.03355,
      s: [0.78809, 0.47656, 0.92383, 0.58594],
      p: 0.462,
      q: 0.484,
      g: 1,
    },
    {
      x: 0.65037,
      y: 0.67076,
      w: 0.03791,
      h: 0.04254,
      s: [0.00391, 0.44727, 0.13379, 0.58594],
      p: 0.46,
      q: 0.522,
      g: 1,
    },
    {
      x: 0.70624,
      y: 0.66896,
      w: 0.03791,
      h: 0.02936,
      s: [0.34082, 0.22852, 0.4707, 0.32422],
      p: 0.452,
      q: 0.513,
      g: 0,
    },
    {
      x: 0.73062,
      y: 0.61803,
      w: 0.03763,
      h: 0.03295,
      s: [0.09863, 0.33203, 0.22754, 0.43945],
      p: 0.469,
      q: 0.503,
      g: 1,
    },
    {
      x: 0.74074,
      y: 0.67675,
      w: 0.02993,
      h: 0.04134,
      s: [0.1377, 0.45117, 0.24023, 0.58594],
      p: 0.482,
      q: 0.536,
      g: 1,
    },
    {
      x: 0.7929,
      y: 0.66806,
      w: 0.02765,
      h: 0.02756,
      s: [0.61426, 0.23438, 0.70898, 0.32422],
      p: 0.5,
      q: 0.502,
      g: 1,
    },
    {
      x: 0.77166,
      y: 0.63691,
      w: 0.02737,
      h: 0.02996,
      s: [0.19141, 0.22656, 0.28516, 0.32422],
      p: 0.501,
      q: 0.509,
      g: 1,
    },
    {
      x: 0.35476,
      y: 0.65818,
      w: 0.02651,
      h: 0.03295,
      s: [0.00391, 0.33203, 0.09473, 0.43945],
      p: 0.452,
      q: 0.52,
      g: 0,
    },
    {
      x: 0.85761,
      y: 0.77322,
      w: 0.02651,
      h: 0.02576,
      s: [0.15527, 0.13281, 0.24609, 0.2168],
      p: 0.523,
      q: 0.526,
      g: 1,
    },
    {
      x: 0.96408,
      y: 0.86459,
      w: 0.02566,
      h: 0.03235,
      s: [0.46191, 0.33398, 0.5498, 0.43945],
      p: 0.446,
      q: 0.489,
      g: 1,
    },
    {
      x: 0.87543,
      y: 0.81366,
      w: 0.02566,
      h: 0.03116,
      s: [0.55371, 0.33789, 0.6416, 0.43945],
      p: 0.473,
      q: 0.469,
      g: 1,
    },
    {
      x: 0.89552,
      y: 0.80288,
      w: 0.02366,
      h: 0.02756,
      s: [0.71289, 0.23438, 0.79395, 0.32422],
      p: 0.49,
      q: 0.479,
      g: 1,
    },
    {
      x: 0.89809,
      y: 0.70731,
      w: 0.02366,
      h: 0.02816,
      s: [0.47461, 0.23242, 0.55566, 0.32422],
      p: 0.494,
      q: 0.506,
      g: 0,
    },
    {
      x: 0.79148,
      y: 0.61534,
      w: 0.02309,
      h: 0.02397,
      s: [0.33105, 0.13867, 0.41016, 0.2168],
      p: 0.519,
      q: 0.454,
      g: 1,
    },
    {
      x: 0.83623,
      y: 0.74416,
      w: 0.02252,
      h: 0.02756,
      s: [0.87109, 0.23438, 0.94824, 0.32422],
      p: 0.498,
      q: 0.571,
      g: 1,
    },
    {
      x: 0.96394,
      y: 0.7828,
      w: 0.02252,
      h: 0.02576,
      s: [0.25, 0.13281, 0.32715, 0.2168],
      p: 0.44,
      q: 0.501,
      g: 1,
    },
    {
      x: 0.88455,
      y: 0.77472,
      w: 0.02166,
      h: 0.03116,
      s: [0.64551, 0.33789, 0.71973, 0.43945],
      p: 0.497,
      q: 0.488,
      g: 1,
    },
    {
      x: 0.96864,
      y: 0.83463,
      w: 0.02052,
      h: 0.02037,
      s: [0.00391, 0.05664, 0.07422, 0.12305],
      p: 0.492,
      q: 0.509,
      g: 1,
    },
    {
      x: 0.94085,
      y: 0.82834,
      w: 0.02024,
      h: 0.02217,
      s: [0.69434, 0.14453, 0.76367, 0.2168],
      p: 0.453,
      q: 0.514,
      g: 1,
    },
    {
      x: 0.83937,
      y: 0.81336,
      w: 0.02024,
      h: 0.03295,
      s: [0.38867, 0.33203, 0.45801, 0.43945],
      p: 0.426,
      q: 0.556,
      g: 0,
    },
    {
      x: 0.91149,
      y: 0.75494,
      w: 0.02024,
      h: 0.02756,
      s: [0.79785, 0.23438, 0.86719, 0.32422],
      p: 0.535,
      q: 0.463,
      g: 1,
    },
    {
      x: 0.86873,
      y: 0.73008,
      w: 0.02024,
      h: 0.02337,
      s: [0.62109, 0.14062, 0.69043, 0.2168],
      p: 0.467,
      q: 0.435,
      g: 1,
    },
    {
      x: 0.91876,
      y: 0.86309,
      w: 0.01938,
      h: 0.02337,
      s: [0.48145, 0.14062, 0.54785, 0.2168],
      p: 0.491,
      q: 0.49,
      g: 1,
    },
    {
      x: 0.94227,
      y: 0.76842,
      w: 0.0191,
      h: 0.02337,
      s: [0.55176, 0.14062, 0.61719, 0.2168],
      p: 0.464,
      q: 0.463,
      g: 1,
    },
    {
      x: 0.81172,
      y: 0.63661,
      w: 0.01853,
      h: 0.02337,
      s: [0.41406, 0.14062, 0.47754, 0.2168],
      p: 0.504,
      q: 0.456,
      g: 1,
    },
    {
      x: 0.92261,
      y: 0.84362,
      w: 0.01796,
      h: 0.02157,
      s: [0.86133, 0.14648, 0.92285, 0.2168],
      p: 0.497,
      q: 0.478,
      g: 1,
    },
    {
      x: 0.94299,
      y: 0.80587,
      w: 0.01767,
      h: 0.01917,
      s: [0.17188, 0.06055, 0.23242, 0.12305],
      p: 0.517,
      q: 0.467,
      g: 1,
    },
    {
      x: 0.96921,
      y: 0.76243,
      w: 0.01482,
      h: 0.02816,
      s: [0.55957, 0.23242, 0.61035, 0.32422],
      p: 0.431,
      q: 0.432,
      g: 1,
    },
    {
      x: 0.94498,
      y: 0.74086,
      w: 0.01482,
      h: 0.01977,
      s: [0.11719, 0.05859, 0.16797, 0.12305],
      p: 0.422,
      q: 0.512,
      g: 1,
    },
    {
      x: 0.92432,
      y: 0.79509,
      w: 0.01397,
      h: 0.02996,
      s: [0.28906, 0.22656, 0.33691, 0.32422],
      p: 0.353,
      q: 0.551,
      g: 1,
    },
    {
      x: 0.92987,
      y: 0.75105,
      w: 0.01254,
      h: 0.02217,
      s: [0.76758, 0.14453, 0.81055, 0.2168],
      p: 0.49,
      q: 0.501,
      g: 1,
    },
    {
      x: 0.95068,
      y: 0.74566,
      w: 0.01254,
      h: 0.02217,
      s: [0.81445, 0.14453, 0.85742, 0.2168],
      p: 0.54,
      q: 0.462,
      g: 1,
    },
    {
      x: 0.96522,
      y: 0.74476,
      w: 0.01197,
      h: 0.01797,
      s: [0.23633, 0.06445, 0.27734, 0.12305],
      p: 0.492,
      q: 0.549,
      g: 1,
    },
    {
      x: 0.95525,
      y: 0.76872,
      w: 0.01026,
      h: 0.02037,
      s: [0.07812, 0.05664, 0.11328, 0.12305],
      p: 0.517,
      q: 0.49,
      g: 1,
    },
    {
      x: 0.97221,
      y: 0.74925,
      w: 0.00884,
      h: 0.01498,
      s: [0.31445, 0.07422, 0.34473, 0.12305],
      p: 0.479,
      q: 0.465,
      g: 1,
    },
    {
      x: 0.938,
      y: 0.75345,
      w: 0.00884,
      h: 0.01258,
      s: [0.34863, 0.08203, 0.37891, 0.12305],
      p: 0.502,
      q: 0.474,
      g: 1,
    },
    {
      x: 0.95781,
      y: 0.74116,
      w: 0.00855,
      h: 0.01678,
      s: [0.28125, 0.06836, 0.31055, 0.12305],
      p: 0.48,
      q: 0.517,
      g: 1,
    },
  ],
  g = Math.PI / 180,
  sheetHeight = 10,
  vHeight = sheetHeight / 2 / Math.tan(10 * g),
  y = 0.9,
  b = 9.35,
  x = 2.6,
  crowdDim = [0.012, 0.012, 0.022],
  crowdBig = [0.02, 0.035, 0.11],
  w = [1, 0.86, 0.46],
  orbCol = [0.95, 0.72, 0.22],
  crowdSegs = 10,
  D = `
attribute vec2 aCorner;
attribute vec4 aRect;      // where on the sheet it is: left, bottom, right, top
attribute vec4 aShape;     // how wide and how high (m); how far up it its body is (0…1); turned by (radians)
attribute vec3 aBeat;      // its wings: how far up (+) or down (−) they are, as a slope; −1 if it is seen in a mirror; how far across it its body is (0…1)
varying vec2 vUv;
void main() {
  vec2 c = aCorner * 0.5 + 0.5;
  float out_ = (c.x - aBeat.z) * aShape.x;                       // how far along a wing, from the body
  vec2 o = vec2(out_ * (1.0 - 0.22 * aBeat.x * aBeat.x) * aBeat.y, (c.y - aShape.z) * aShape.y + abs(out_) * aBeat.x);
  float cs = cos(aShape.w), sn = sin(aShape.w);
  vUv = mix(aRect.xy, aRect.zw, c);
  gl_Position = projectionMatrix * (viewMatrix * vec4(position + vec3(o.x * cs - o.y * sn, o.x * sn + o.y * cs, 0.0), 1.0));
}
`,
  O = `
precision highp float;
uniform sampler2D tMap;
varying vec2 vUv;
vec3 dec(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
void main() {
  vec4 t = texture2D(tMap, vUv);
  if (t.a < 0.004) discard;
  gl_FragColor = vec4(dec(t.rgb), t.a);     // (decoded as the canvas behind it is: over the plate, where it was, it is the scan again)
}
`;
function k(n, i = 160) {
  let a = new Float32Array(i * 22 * 3),
    buildGlowMesh = new Float32Array(i * 22 * 2),
    buildDabMesh = new Float32Array(i * 22 * 4),
    updateBikePose = new Float32Array(i * 22 * 4),
    buildSky = new Float32Array(i * 22 * 3),
    f = new Uint16Array(i * crowdSegs * 6);
  for (let e = 0; e < i; e++) {
    for (let t = 0; t <= crowdSegs; t++)
      for (let n = 0; n < 2; n++) {
        let r = e * 22 + t * 2 + n;
        (buildGlowMesh[r * 2] = (t / crowdSegs) * 2 - 1), (buildGlowMesh[r * 2 + 1] = n ? 1 : -1);
      }
    for (let t = 0; t < crowdSegs; t++) {
      let n = e * 22 + t * 2,
        r = (e * crowdSegs + t) * 6;
      (f[r] = n),
        (f[r + 1] = n + 2),
        (f[r + 2] = n + 3),
        (f[r + 3] = n),
        (f[r + 4] = n + 3),
        (f[r + 5] = n + 1);
    }
  }
  let bikeDefaults = new BufferGeometry(),
    m = new BufferAttribute(a, 3),
    h = new BufferAttribute(buildDabMesh, 4),
    g = new BufferAttribute(updateBikePose, 4),
    _ = new BufferAttribute(buildSky, 3);
  for (let e of [m, h, g, _]) e.setUsage(DynamicDrawUsage);
  bikeDefaults.setAttribute(`position`, m),
    bikeDefaults.setAttribute(`aCorner`, new BufferAttribute(buildGlowMesh, 2)),
    bikeDefaults.setAttribute(`aRect`, h),
    bikeDefaults.setAttribute(`aShape`, g),
    bikeDefaults.setAttribute(`aBeat`, _),
    bikeDefaults.setIndex(new BufferAttribute(f, 1));
  let v = new ShaderMaterial({
      vertexShader: D,
      fragmentShader: O,
      uniforms: { tMap: { value: n } },
      transparent: !0,
      depthWrite: !1,
      side: 2,
    }),
    y = new Mesh(bikeDefaults, v);
  (y.frustumCulled = !1), (y.renderOrder = 56);
  let b = 0;
  return {
    mesh: y,
    begin() {
      b = 0;
    },
    put(e, t, n, r, o, s = 0, c = 0, f = 1) {
      if (b >= i) return;
      let p = o * (e.h / e.w) * A;
      for (let i = 0; i < 22; i++) {
        let m = b * 22 + i;
        (a[m * 3] = t),
          (a[m * 3 + 1] = n),
          (a[m * 3 + 2] = r),
          (buildDabMesh[m * 4] = e.s[0]),
          (buildDabMesh[m * 4 + 1] = e.s[1]),
          (buildDabMesh[m * 4 + 2] = e.s[2]),
          (buildDabMesh[m * 4 + 3] = e.s[3]),
          (updateBikePose[m * 4] = o),
          (updateBikePose[m * 4 + 1] = p),
          (updateBikePose[m * 4 + 2] = e.p),
          (updateBikePose[m * 4 + 3] = c),
          (buildSky[m * 3] = s),
          (buildSky[m * 3 + 1] = f),
          (buildSky[m * 3 + 2] = e.q);
      }
      b++;
    },
    end() {
      bikeDefaults.setDrawRange(0, b * crowdSegs * 6),
        (m.needsUpdate = !0),
        (h.needsUpdate = !0),
        (g.needsUpdate = !0),
        (_.needsUpdate = !0);
    },
  };
}
var A = 1;
function buildLevel(e) {
  let { def: t, bike: r, audio: s, hud: c, device: E } = e,
    D = new Group(),
    O = sheetHeight * t.aspect;
  A = 1 / t.aspect;
  let buildLevel = d(e.patch.plate, {
      vfov: 20 * g,
      aspect: t.aspect,
      win: [0.006, 0.006, 0.994, 0.994],
      feather: [0.035, 0.05],
      haze: [0.016, 0.03, 0.1],
      hazeLow: [0.16, 0.07, 0.03],
      fill: [0.05, 0.7, 0.95, 0.97],
      fillScatter: !0,
      fillLow: [0.6, 0.05, 0.98, 0.42],
      horizon: [0.042, 0.012],
      flow: e.flow,
      flowAmp: 0.0105,
      flowRate: 0.2,
      wind: [1, 0.12],
      flowGate: [0.28, 0.7],
    }),
    crowdMesh = k(e.patch.crows, 200),
    orbMesh = l(320, [1, 1, 1]),
    glowMesh = o(e.glowMat, 160);
  D.add(buildLevel.mesh, crowdMesh.mesh, orbMesh.mesh, glowMesh.mesh);
  let F = h.map((e) => ({
      c: e,
      x: (e.x + (e.q - 0.5) * e.w - 0.5) * O,
      y: (e.y + (e.p - 0.5) * e.h) * sheetHeight,
      wide: e.w * O,
    })),
    I = h.filter((e) => e.g && e.w * O > 0.72),
    leftEdge = Math.min(...F.map((e) => e.x)),
    R = Math.max(...F.map((e) => e.x)),
    z = { pos: new Vector3(0, sheetHeight / 2, vHeight), look: new Vector3(0, sheetHeight / 2, 0), fov: 20, roll: 0 },
    pose = p();
  Object.assign(pose, { heading: 0, wings: !0, flying: !0, air: 4, speed: 14, ground: -200 });
  let stickEl = document.getElementById(`stick`),
    state = {
      t: 0,
      clock: 0,
      y: x,
      vy: 0,
      lives: 3,
      score: 0,
      streak: 0,
      got: 0,
      dist: 0,
      crows: [],
      drops: [],
      bits: [],
      next: 0,
      safe: 0,
      shake: 0,
      over: 0,
      told: 0,
      up: !1,
      flap: 0,
      lastBeat: 0,
      halfW: 9,
      hold: !1,
    },
    spawnCrow = (e, t, n = {}) => {
      let r = n.c || I[Math.floor(Math.random() * I.length)],
        i = n.wide || Math.min(r.w * O * 2.3, (1.5 + Math.random() * 0.4) * (n.size || 1));
      state.crows.push({
        c: r,
        at: e,
        y: t,
        y0: t,
        wide: i,
        bob: n.bob || 0,
        ph: n.ph || Math.random() * 6,
        rate: n.rate || 1,
        stoop: !!n.stoop,
        vy: 0,
        sd: Math.random(),
        mir: n.c ? 1 : Math.random() < 0.5 ? -1 : 1,
        up: 1,
        hit: !1,
      });
    },
    dropOrb = (e, t) => state.drops.push({ at: e, y: t, sd: Math.random(), got: !1 });
  function seedCrows() {
    for (let e of F)
      state.crows.push({
        c: e.c,
        at: 0,
        y: e.y,
        y0: e.y,
        wide: e.wide,
        bob: 0,
        ph: Math.random() * 6,
        rate: 1,
        stoop: !1,
        vy: 0,
        sd: Math.random(),
        mir: 1,
        up: 0,
        rest: e.x,
        wait: Math.random() * 0.5,
        hit: !1,
      });
  }
  function reset() {
    Object.assign(state, {
      t: 0,
      clock: 0,
      y: x,
      vy: 0,
      lives: 3,
      score: 0,
      streak: 0,
      got: 0,
      dist: 0,
      next: 2.4,
      safe: 0,
      shake: 0,
      over: 0,
      told: 0,
      up: !1,
    }),
      (state.crows.length = 0),
      (state.drops.length = 0),
      (state.bits.length = 0),
      seedCrows(),
      c.points(0),
      c.lives(3),
      c.clock(`0 m`);
  }
  function q(e, t) {
    let n = smoothstep(0, 80, state.clock),
      r = Math.random();
    if (r < 0.28) {
      let t = lerp(4.1, 3.3, n),
        r = 1.7000000000000002 + t / 2 + Math.random() * (6.85 - t);
      for (let n = 1.4; n < b; n += 1.5) Math.abs(n - r) > t / 2 && spawnCrow(e + (Math.random() - 0.5) * 0.08, n);
      for (let t = -1; t <= 1; t++) dropOrb(e + t * 0.2, r);
      return 0.25;
    }
    if (r < 0.48) {
      let t = 2.6 + Math.random() * 5,
        n = 3 + Math.floor(Math.random() * 3),
        r = t < 5.2;
      for (let r = 0; r < n; r++) spawnCrow(e + r * 0.3, t + Math.sin(r * 1.3) * 0.3);
      for (let i = 0; i < n; i++)
        dropOrb(
          e + i * 0.3,
          clamp(t + (r ? 2.3 : -2.3) + Math.sin((i / (n - 1)) * Math.PI) * (r ? 0.8 : -0.8), 1.4, 8.95),
        );
      return n * 0.3;
    }
    if (r < 0.66) {
      let t = Math.random() < 0.5 ? 1 : -1,
        n = t > 0 ? 1.9 : 8.3;
      for (let r = 0; r < 5; r++) spawnCrow(e + r * 0.24, n + t * r * 1.25);
      for (let r = 0; r < 5; r++) dropOrb(e + r * 0.24, clamp(n + t * r * 1.25 - t * 3.1, 1.4, 8.95));
      return 1.2;
    }
    if (r < 0.82) {
      let t = 4 + Math.floor(n * 3);
      for (let n = 0; n < t; n++)
        spawnCrow(e + n * 0.34, 2.4 + Math.random() * 5.4, {
          bob: 1.1 + Math.random() * 0.8,
          rate: 0.8 + Math.random() * 0.6,
        });
      for (let t = 0; t < 4; t++) dropOrb(e + 0.17 + t * 0.34, 3 + Math.random() * 4.5);
      return t * 0.34;
    }
    if (r < 0.91 || state.clock < 16) {
      spawnCrow(e + 0.25, 8.85, { stoop: !0, size: 1.2 });
      for (let t = 0; t < 5; t++) dropOrb(e + t * 0.16, 3.2 + Math.sin(t * 0.9) * 1.4);
      return 0.7;
    }
    for (let n of F) spawnCrow(e + (n.x - leftEdge) / t, n.y, { c: n.c, wide: n.wide });
    let i = (R - leftEdge) / t;
    for (let t = 0; t < 9; t++) dropOrb(e + (t / 8) * i, 2.3 + Math.sin(t * 0.8) * 1);
    return i;
  }
  function burst(e, t, n, r, i = 3) {
    for (let a = 0; a < n; a++) {
      let n = Math.random() * Math.PI * 2,
        a = i * (0.4 + Math.random());
      state.bits.push({
        x: e,
        y: t,
        vx: Math.cos(n) * a - 2,
        vy: Math.sin(n) * a + 1.5,
        a: n,
        life: 0.5 + Math.random() * 0.5,
        t: 0,
        color: r,
        len: 0.22 + Math.random() * 0.3,
      });
    }
  }
  function updateFn(t, n, i, o) {
    let { W: l, H: d } = e.view(),
      p = l / d,
      h = Math.max(sheetHeight, 8 / p),
      crowdVertexShader = (h * p) / 2;
    (state.halfW = crowdVertexShader), (z.fov = (2 * Math.atan(h / 2 / vHeight)) / g);
    let crowdFragShader = -crowdVertexShader * 0.52;
    (state.shake = Math.max(0, state.shake - t * 2.4)),
      z.pos.set(0, sheetHeight / 2 + state.shake * 0.25 * Math.sin(state.t * 50), vHeight),
      (buildLevel.uniforms.uTime.value += t),
      (buildLevel.uniforms.uLive.value = o);
    let buildCrowMesh = lerp(2.5, 1.55, smoothstep(0, 85, state.clock)),
      sheetScale = (crowdVertexShader - crowdFragShader + 1.5) / buildCrowMesh;
    state.t += t;
    let crowdMapped = i && state.over <= 0;
    crowdMapped && (state.clock += t);
    let bigCrows = crowdMapped
      ? n.jump > 0 || n.throttle > 0 || (E.touch && (n.looking || (stickEl && stickEl.classList.contains(`on`))))
      : state.over > 0
        ? !1
        : state.y < x + Math.sin(state.t * 0.7) * 0.4;
    if (
      ((state.hold = bigCrows),
      state.over > 0
        ? ((state.over += t), (state.vy -= 14 * t), (state.y += state.vy * t), (pose.flip += t * 5.5), (pose.bail = !0))
        : ((state.vy += (bigCrows ? 21 : -15) * t),
          (state.vy = clamp(state.vy, -6.6, 6.2)),
          (state.y += state.vy * t),
          state.y < y &&
            ((state.y = y), state.vy < -2 && crowdMapped && (burst(crowdFragShader, 0.7, 7, orbCol, 2.4), (state.streak = 0)), (state.vy = Math.max(state.vy, 0))),
          state.y > b && ((state.y = b), (state.vy = Math.min(state.vy, -0.5))),
          (pose.flip = 0),
          (pose.bail = state.safe > 1.1)),
      crowdMapped &&
        state.told === 0 &&
        state.clock > 0.25 &&
        ((state.told = 1), c.note(`The crows are up — keep under them`, 2.6)),
      crowdMapped &&
        state.told === 1 &&
        state.clock > 3.1 &&
        ((state.told = 2),
        c.note(E.touch ? `Hold to climb — let go to sink` : `Hold SPACE to climb — let go to sink`, 3.4)),
      (state.safe = Math.max(0, state.safe - t)),
      (state.flap += t * (bigCrows ? 10.5 : 2.4)),
      bigCrows && crowdMapped)
    ) {
      let e = Math.floor(state.flap / (Math.PI * 2));
      e !== state.lastBeat && ((state.lastBeat = e), s.flapSound());
    }
    Object.assign(pose, {
      x: crowdFragShader,
      y: state.y - 0.75,
      z: 0,
      climb: bigCrows,
      flap: state.flap,
      pitch: state.over > 0 ? 0 : clamp(state.vy * 0.055, -0.42, 0.45),
      crank: pose.crank + t * 7,
      wheel: pose.wheel + t * 30,
    }),
      (r.root.visible = state.over > 0 ? state.y > -3 : !(state.safe > 0 && Math.floor(state.t * 14) % 2 == 0)),
      u(r, pose, t),
      s.update({ speed: 9, grounded: !1, walking: !1 }, 1),
      crowdMapped &&
        ((state.dist += t * 8),
        (state.next -= t),
        state.next <= 0 && (state.next = q(buildCrowMesh, sheetScale) + lerp(1.75, 0.95, smoothstep(0, 85, state.clock))),
        c.clock(`${Math.round(state.dist)} m`),
        state.up || ((state.up = !0), s.wings())),
      crowdMesh.begin(),
      orbMesh.begin(),
      glowMesh.begin();
    let L = crowdFragShader + 0.15,
      rightEdge = state.y + 0.1;
    for (let e = state.crows.length - 1; e >= 0; e--) {
      let n = state.crows[e],
        r;
      if (
        (n.rest === void 0
          ? ((n.up = Math.min(1, n.up + t * 2.2)),
            (n.at -= t * (n.up * n.up * (3 - 2 * n.up))),
            (r = crowdFragShader + n.at * sheetScale))
          : ((r = n.rest), state.up && (n.wait -= t) <= 0 && ((n.at = (n.rest - crowdFragShader) / sheetScale), (n.rest = void 0))),
        n.stoop
          ? (n.at < 1.25 &&
              n.at > 0.15 &&
              !n.vy &&
              ((n.vy = (state.y - n.y) / Math.max(0.3, n.at - 0.1)), s.bump(8)),
            (n.y += n.vy * t))
          : n.bob && (n.y = clamp(n.y0 + Math.sin(state.t * n.rate * 1.9 + n.ph) * n.bob, 1.2, b)),
        r < -crowdVertexShader - 2.5 - n.wide || n.y < -1)
      ) {
        state.crows.splice(e, 1);
        continue;
      }
      let i = 15 - 4 * clamp(n.wide - 0.4, 0, 1.4),
        a = state.t * i + n.ph * 3,
        o = n.vy ? 0.85 : n.up * (n.c.g ? 0.6 : 0.16) * Math.sin(a + 0.45 * Math.sin(a)),
        l = n.vy ? clamp(Math.atan2(n.vy, sheetScale) * 0.8, -1.1, 1.1) * n.mir : 0;
      crowdMesh.put(n.c, r, n.y + (n.vy ? 0 : -n.up * 0.05 * n.wide * Math.sin(a)), 0.02, n.wide, o, l, n.mir),
        crowdMapped &&
          !n.hit &&
          n.rest === void 0 &&
          state.safe <= 0 &&
          Math.hypot(r - L, n.y - rightEdge) < 0.3 * n.wide + 0.5 &&
          ((n.hit = !0),
          state.lives--,
          (state.streak = 0),
          (state.safe = 1.7),
          (state.shake = 1),
          (state.vy = Math.min(state.vy, 0) - 2.5),
          c.lives(state.lives),
          burst(r, n.y, 12, crowdDim, 4),
          s.bail(),
          state.crows.splice(e, 1),
          state.lives <= 0 && ((state.over = 0.001), (state.vy = 4), s.bump(14)));
    }
    for (let e = state.drops.length - 1; e >= 0; e--) {
      let n = state.drops[e];
      n.at -= t;
      let r = crowdFragShader + n.at * sheetScale,
        i = n.y + Math.sin(state.t * 2.2 + n.sd * 9) * 0.12;
      if (r < -crowdVertexShader - 1.5) state.drops.splice(e, 1), crowdMapped && (state.streak = 0);
      else if (
        (orbMesh.put(r, i, 0.2, 0.62, 0.62, n.sd * 3, crowdBig, 0.55, n.sd),
        glowMesh.put(r, i, 0.3, 0.42, w, 1.5, 5, n.sd),
        crowdMapped && Math.hypot(r - L, i - rightEdge) < 1)
      ) {
        state.streak++, state.got++;
        let t = Math.min(5, 1 + Math.floor(state.streak / 6));
        (state.score += 10 * t), s.orb(state.streak), burst(r, i, 4, w, 2), state.drops.splice(e, 1);
      }
    }
    for (let e = state.bits.length - 1; e >= 0; e--) {
      let n = state.bits[e];
      (n.t += t),
        n.t > n.life
          ? state.bits.splice(e, 1)
          : ((n.vy -= 9 * t),
            (n.x += n.vx * t),
            (n.y += n.vy * t),
            orbMesh.put(n.x, n.y, 0.6, n.len, 0.07, n.a + n.t * 6, n.color, 1 - n.t / n.life, n.a));
    }
    return (
      crowdMesh.end(),
      orbMesh.end(),
      glowMesh.end(),
      crowdMapped && c.points(state.score + state.dist),
      state.over > 1.5 && i
        ? {
            score: Math.round(state.score + state.dist),
            title: `Down among the wheat`,
            lines: [`${Math.round(state.dist)} m flown`, `${state.got} orbs gathered`],
          }
        : null
    );
  }
  return {
    group: D,
    cam: z,
    start: reset,
    update: updateFn,
    g: state,
    frame: !0,
    pose: { pos: [0, sheetHeight / 2, vHeight], yaw: 0, pitch: 0, vfov: 20 * g },
    look: {
      moonDir: [-0.35, 0.72, 0.6],
      moonCol: [1.05, 0.98, 0.8],
      ambSky: [0.3, 0.38, 0.62],
      ambGround: [0.42, 0.33, 0.15],
      warm: [1, 0.8, 0.5],
      glow: 1,
      outline: 0.7,
      vignette: 0.25,
      ao: 0,
    },
    dispose() {
      r.root.visible = !0;
      for (let t of [buildLevel.mesh, crowdMesh.mesh, orbMesh.mesh, glowMesh.mesh])
        t.geometry.dispose(), t.material !== e.glowMat && t.material.dispose();
    },
  };
}
export { buildLevel as default };
