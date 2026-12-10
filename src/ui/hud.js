/**
 * ui/hud —— ⚠️ 名字是错的：这里没有 HUD 代码，全是「小地图底图的绘制原语」。
 *
 * 真正的小地图在 `ui/map.js`，它 import 本文件的 7 个东西：
 * 配色表、两种视野半径、区块 Path2D 缓存、地标图标。
 *
 * 内容分三块：
 *   1. 配色（Tc）—— 街道/城镇/房屋/屋脊/广场/林地/田/草甸/小丘/橄榄/柏树/水/教堂，
 *      一个地形一种颜色，小地图和 3D 场景用同一套世界数据，所以永远不会"地图上有条路、实际没有"。
 *   2. 区块路径（Mc）—— 按 (gx, gz) 生成该区块所有地物的 Path2D，缓存起来。
 *      缓存超过 500 条就整体清空：世界是无限延伸的，不清会漏内存。
 *      注意每个点都要过 warpX/warpZ，否则地图和地面会错位。
 *   3. 地标图标（Nc / Pc）—— 同一份 SVG path 给两种用途：Path2D 画在 canvas 上，
 *      字符串塞进 DOM。
 *
 * 为什么没改名：改名要动 import，属于后续「统一规范化」那一批，先在这里说清楚。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 19029–19123 行（已把 three 的压缩名还原）。
 */


import { warpX, warpZ } from "../lib/warp.js";
import { getBlock } from "../world/kitlib.js";
import { landmarkTypes } from "../game/landmarks.js";

var MINIMAP_PALETTE = {
    street: `#d6b876`,
    town: `#0e1945`,
    house: `#2c4494`,
    roofLine: `rgba(160, 190, 255, 0.20)`,
    plaza: `#b29a62`,
    grove: `#11393a`,
    field: `#57572a`,
    meadow: `#184a3f`,
    knoll: `#17454a`,
    olive: `#2f7c62`,
    cypress: `#0a2226`,
    water: `#8fd0ff`,
    hall: `#ffcf7a`,
  },
  NEAR_RADIUS = 205,
  FAR_RADIUS = 340,
  MAX_HIGHLIGHTS = 4,
  lerp = (e, t, n) => e + (t - e) * n,
  CHUNK_PATH_CACHE = new Map();

function chunkRect(e, t, n, r, i) {
  e.moveTo(warpX(t, n), warpZ(t, n)),
    e.lineTo(warpX(r, n), warpZ(r, n)),
    e.lineTo(warpX(r, i), warpZ(r, i)),
    e.lineTo(warpX(t, i), warpZ(t, i)),
    e.closePath();
}

function chunkPath(e, t) {
  let n = e * 65536 + t,
    r = CHUNK_PATH_CACHE.get(n);
  if (r) return r;
  CHUNK_PATH_CACHE.size > 500 && CHUNK_PATH_CACHE.clear();
  let i = getBlock(e, t),
    a = new Path2D(),
    o = [];
  for (let e = 0; e < 6; e++) o.push([lerp(i.x0, i.x1, e / 6), i.z0]);
  for (let e = 0; e < 6; e++) o.push([i.x1, lerp(i.z0, i.z1, e / 6)]);
  for (let e = 0; e < 6; e++) o.push([lerp(i.x1, i.x0, e / 6), i.z1]);
  for (let e = 0; e < 6; e++) o.push([i.x0, lerp(i.z1, i.z0, e / 6)]);
  if (
    (o.forEach(([e, t], n) => (n ? a.lineTo(warpX(e, t), warpZ(e, t)) : a.moveTo(warpX(e, t), warpZ(e, t)))),
    a.closePath(),
    (r = {
      kind: i.kind,
      ground: a,
      houses: null,
      ridges: null,
      hall: null,
      olives: null,
      cypresses: null,
      water: null,
    }),
    i.houses.length)
  ) {
    (r.houses = new Path2D()), (r.ridges = new Path2D());
    for (let e of i.houses) {
      chunkRect(r.houses, e.x0, e.z0, e.x1, e.z1);
      let t = (e.x0 + e.x1) / 2,
        n = (e.z0 + e.z1) / 2,
        [i, a, o, s] = e.ridge === `x` ? [e.x0 + 0.8, n, e.x1 - 0.8, n] : [t, e.z0 + 0.8, t, e.z1 - 0.8];
      r.ridges.moveTo(warpX(i, a), warpZ(i, a)), r.ridges.lineTo(warpX(o, s), warpZ(o, s));
    }
  }
  if (i.church) {
    r.houses || (r.houses = new Path2D());
    let e = i.church.tower,
      t = i.church.nave;
    chunkRect(r.houses, e.x0, e.z0, e.x1, e.z1),
      (r.hall = new Path2D()),
      chunkRect(r.hall, e.x0 - 0.5, i.church.tz - 1.3, t.x1 + 0.5, i.church.tz + 1.3);
  }
  if (i.hall) {
    let e = i.hall;
    (r.hall = new Path2D()), chunkRect(r.hall, e.x0 - 0.5, e.zc - 2.6, e.x1 + 0.5, e.zc + 2.6);
  }
  for (let e of i.trees) {
    let t = e.kind === `olive` ? `olives` : `cypresses`;
    r[t] || (r[t] = new Path2D());
    let n = warpX(e.x, e.z),
      i = warpZ(e.x, e.z),
      a = e.kind === `olive` ? Math.max(2.2, e.r * 0.95) : 2;
    r[t].moveTo(n + a, i), r[t].arc(n, i, a, 0, 6.2832);
  }
  let s = i.solids.find((e) => e.fountain);
  if (s) {
    r.water = new Path2D();
    let e = warpX((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2),
      t = warpZ((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2);
    r.water.arc(e, t, 2.6, 0, 6.2832);
  }
  return CHUNK_PATH_CACHE.set(n, r), r;
}

var LANDMARK_ICONS = {};

for (let e of Object.keys(landmarkTypes)) LANDMARK_ICONS[e] = new Path2D(landmarkTypes[e].icon);

var landmarkSvg = (e) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${landmarkTypes[e].icon}"/></svg>`;

export { MINIMAP_PALETTE, NEAR_RADIUS, FAR_RADIUS, MAX_HIGHLIGHTS, lerp, CHUNK_PATH_CACHE, chunkRect, chunkPath, LANDMARK_ICONS, landmarkSvg };
