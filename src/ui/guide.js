/**
 * ui/guide —— 那些"提示你该干什么"的小字。
 *
 * 关卡开始时的一句目标、操作按键的高亮、第一次遇到某物时的说明、
 * 以及 toast 式的短提示（"The river has the bicycle"）。
 *
 * 桌面和触屏两套文案，从 levels/loader.js 的 how / touch 字段取。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 19458–19588 行（已把 three 的压缩名还原）。
 */


import { Color, Group, Mesh, SRGBColorSpace } from "../../vendor/three.module.js";
import { MeshBuilder } from "../lib/mesh.js";
import { Eo as RIDER_PALETTE } from "../world/chunk.js";

function createBeaconMarkers(e, t = 12) {
  let n = new MeshBuilder(64);
  n.reset(0, 0, 0, 0);
  let r = 0.46;
  n.rgb(1, 1, 1).data(18, 0.5, 1, 0).noLamp();
  let i = [
    [r, 0, 0],
    [0, 0, r],
    [-0.46, 0, 0],
    [0, 0, -0.46],
  ];
  for (let e = 0; e < 4; e++) {
    let t = i[e],
      r = i[(e + 1) % 4];
    n.tri(n.pl(r[0], 0, r[2]), n.pl(t[0], 0, t[2]), n.pl(0, 0.66, 0), 0, 0, 1, 0, 0.5, 1),
      n.tri(n.pl(t[0], 0, t[2]), n.pl(r[0], 0, r[2]), n.pl(0, -0.66, 0), 0, 0, 1, 0, 0.5, 1);
  }
  let a = n.build(),
    o = new Group(),
    s = [];
  for (let n = 0; n < t; n++) {
    let t = new Mesh(a, e);
    (t.frustumCulled = !1), (t.visible = !1), (t.rotation.order = `YXZ`), o.add(t), s.push(t);
  }
  return {
    group: o,
    update(e, t) {
      for (let n = 0; n < s.length; n++) {
        let r = s[n],
          i = e[n];
        (r.visible = !!i),
          i &&
            (r.position.set(i.wx, i.y, i.wz),
            r.rotation.set(0.1, t * 1.1 + i.phase, 0.07),
            r.scale.setScalar(1 + 0.06 * Math.sin(t * 2.2 + i.phase)));
      }
    },
  };
}

var PRESENCE_INTERVAL_MS = 15e3;

function createPresence(e) {
  let t = `/api/presence`,
    n = Math.random().toString(36).slice(2, 12).padEnd(10, `0`) + Date.now().toString(36).slice(-4),
    r = 0,
    i = [];
  async function a() {
    if (!document.hidden)
      try {
        let a = await fetch(t, {
          method: `POST`,
          headers: { "content-type": `application/json` },
          body: JSON.stringify({ id: n, haul: r }),
          cache: `no-store`,
        });
        if (!a.ok) return;
        let o = await a.json();
        if (typeof o.count != `number`) return;
        i.push(Math.max(1, o.count)),
          i.length > 2 && i.shift(),
          e({ count: Math.max(...i), best: Math.max(o.best || 0, r) });
      } catch {}
  }
  return (
    a(),
    setInterval(a, PRESENCE_INTERVAL_MS),
    document.addEventListener(`visibilitychange`, () => {
      document.hidden || a();
    }),
    window.addEventListener(`pagehide`, () => {
      try {
        navigator.sendBeacon(t, JSON.stringify({ id: n, bye: !0 }));
      } catch {}
    }),
    {
      report(e) {
        e > r && ((r = Math.floor(e)), a());
      },
    }
  );
}

var RETRY_COOLDOWN = 1 / 5,
  IDLE_TIMEOUT = 20,
  MAX_RIDERS = 2e3,
  HEARD_TIMEOUT = 0.35,
  SNAP_WINDOW = 0.3,
  MAX_SNAPS = 8,
  HEARD_MAX_AGE = 3,
  MAX_VERTICAL_GAP = 1.7,
  CULL_DISTANCE = 1.6,
  KNOCK_TIME = 0.55,
  TMP_COLOR = new Color(),
  TMP_HSL = { h: 0, s: 0, l: 0 },
  hslColor = (e, t, n) => (TMP_COLOR.setHSL(e / 360, t, n, SRGBColorSpace), [TMP_COLOR.r, TMP_COLOR.g, TMP_COLOR.b]);

function shiftHue(e, t, n = 1) {
  return TMP_COLOR.setRGB(e[0], e[1], e[2]).getHSL(TMP_HSL, SRGBColorSpace), hslColor(t, Math.min(1, TMP_HSL.s * n), TMP_HSL.l);
}

function hash01(e, t) {
  let n = Math.imul(e ^ 2654435769, 2246822507) ^ Math.imul(t + 1, 3266489909);
  return (
    (n ^= n >>> 15),
    (n = Math.imul(n, 739982445)),
    (n ^= n >>> 12),
    (n = Math.imul(n, 695872825)),
    (n ^= n >>> 15),
    (n >>> 0) / 4294967296
  );
}

var HUE_TABLE = [
  [34, 1],
  [28, 0.6],
  [215, 0.35],
  [20, 0.25],
  [45, 0.8],
];

function riderPalette(e, t) {
  let n = hash01(e, 1) * 360,
    r = (n + 120 + hash01(e, 2) * 120) % 360,
    i = hash01(e, 3) < 0.75 ? 38 + hash01(e, 4) * 18 : 20 + hash01(e, 4) * 15,
    [a, o] = HUE_TABLE[Math.floor(hash01(e, 5) * HUE_TABLE.length)],
    s = i < 36 ? 0.55 : 1;
  return {
    frame: hslColor(t, 0.72, 0.5),
    smock: shiftHue(RIDER_PALETTE.smock, n),
    smockLight: shiftHue(RIDER_PALETTE.smockLight, n),
    smockDark: shiftHue(RIDER_PALETTE.smockDark, n),
    scarf: shiftHue(RIDER_PALETTE.scarf, r),
    hat: shiftHue(RIDER_PALETTE.hat, i, s),
    hatShade: shiftHue(RIDER_PALETTE.hatShade, i, s),
    trousers: shiftHue(RIDER_PALETTE.trousers, a, o),
  };
}

export { createBeaconMarkers, PRESENCE_INTERVAL_MS, createPresence, RETRY_COOLDOWN, IDLE_TIMEOUT, MAX_RIDERS, HEARD_TIMEOUT, SNAP_WINDOW, MAX_SNAPS, HEARD_MAX_AGE, MAX_VERTICAL_GAP, CULL_DISTANCE, KNOCK_TIME, TMP_COLOR, TMP_HSL, hslColor, shiftHue, hash01, HUE_TABLE, riderPalette };
