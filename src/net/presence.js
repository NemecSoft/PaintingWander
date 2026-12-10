/**
 * net/presence —— 同一时刻还有谁在路上。
 *
 * 原作是 PartyKit 的 WebSocket（wss://starry-nightrider-riders...workers.dev/ws），
 * 收到别人的位置就画成半透明的骑手。静态站连不上时，UI 会提示
 * "The other riders cannot be reached just now"，然后当作单人游戏继续——不阻塞任何流程。
 *
 * 房间里传的是 { id, x, z, th, world }，不含任何账号信息。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 19589–20109 行（已把 three 的压缩名还原）。
 */


import { Vector3, Vector4 } from "../../vendor/three.module.js";
import { angleDiff, clamp } from "../lib/mathx.js";
import { warpX, warpZ } from "../lib/warp.js";
import { buildBike } from "../ride/bike.js";
import { IDLE_TIMEOUT, HEARD_MAX_AGE, HEARD_TIMEOUT, KNOCK_TIME, MAX_VERTICAL_GAP, SNAP_WINDOW, MAX_RIDERS, MAX_SNAPS, CULL_DISTANCE, riderPalette, RETRY_COOLDOWN } from "../ui/guide.js";
import { WHEEL_RADIUS } from "../world/chunk.js";

function createPresence({
  scene: e,
  shared: t,
  paintMat: n,
  glowMat: r,
  url: i,
  models: a = 8,
  groundAt: o,
  lampAt: s,
  onCount: c,
  status: l = () => ({}),
  onLost: u,
  onKnocked: d,
  onGot: f,
  onBump: placeholder,
  onBumped: m,
  onSaid: h,
  onUnsaid: g,
}) {
  let pub = {
      me: null,
      count: 0,
      others: new Map(),
      dots: [],
      loose: [],
      on: !1,
      update() {},
      close() {},
      say() {
        return !1;
      },
      where() {
        return null;
      },
    },
    v = new Map();
  if (!i) return pub;
  let y = null,
    live = !1,
    x = 1,
    S = 0,
    sendTimer = 0,
    visible = !1,
    T = 0;
  function E() {
    // 画作包没配联机房间时直接当单人游戏，别拿空地址去构造 WebSocket
    if (!i) return;
    try {
      y = new WebSocket(i);
    } catch {
      y = null;
      return;
    }
    (y.onopen = () => {
      (live = !0), (pub.on = !0), (x = 1);
    }),
      (y.onclose = () => {
        (live = !1), (pub.on = !1), (y = null), (S = performance.now() / 1e3 + x), (x = Math.min(30, x * 2));
      }),
      (y.onerror = () => {}),
      (y.onmessage = (e) => {
        let t;
        try {
          t = JSON.parse(e.data);
        } catch {
          return;
        }
        if (t.t === `you`)
          (pub.me = { id: t.id, hue: t.hue }),
            pendingSay && O && performance.now() - pendingSay.t < 15e3 && sendSay(pendingSay.text),
            (pendingSay = null);
        else if (t.t === `s`) applyState(t);
        else if (t.t === `bump`) applyBump(t.a, t.v);
        else if (t.t === `said`)
          typeof t.text == `string` && h?.(t.id, t.hue, t.text, !!pub.me && t.id === pub.me.id);
        else if (t.t === `unsaid`) g?.();
        else if (t.t === `lost`) u?.(t.n, t.hue);
        else if (t.t === `knocked`) d?.(t.n, t.hue);
        else if (t.t === `got`) {
          let e = v.get(t.orb);
          v.delete(t.orb), f?.(t.v, e || null);
        }
      });
  }
  function applyState(e) {
    let t = performance.now() / 1e3;
    if (
      (typeof e.n == `number` && e.n !== pub.count && ((pub.count = e.n), (pub.onCount || c)?.(e.n)),
      Array.isArray(e.o))
    ) {
      let t = new Set();
      for (let [n, r, i, a] of e.o)
        t.add(n),
          v.has(n) ||
            v.set(n, {
              id: n,
              gx: r,
              gz: a,
              x: warpX(r, a),
              y: o(r, a) + 0.9,
              z: warpZ(r, a),
              phase: (n * 0.618) % 1,
              askedT: 0,
            });
      for (let e of v.keys()) t.has(e) || v.delete(e);
      pub.loose.length = 0;
      for (let e of v.values()) pub.loose.push(e);
    }
    if (Array.isArray(e.r))
      for (let n of e.r) {
        if (!Array.isArray(n) || n.length !== 16) continue;
        let [e, r, i] = n;
        if ((pub.me && e === pub.me.id) || !(i >= 0 && i < MAX_RIDERS)) continue;
        let a = pub.others.get(e);
        a ||
          ((a = {
            id: e,
            hue: r,
            snaps: [],
            heardT: 0,
            wheel: 0,
            crank: 0,
            stride: 0,
            flap: 0,
            park: null,
            model: null,
            d: 0,
          }),
          pub.others.set(e, a)),
          (a.hue = r),
          (a.heardT = t);
        let o = t - i / 1e3,
          s = a.snaps[a.snaps.length - 1];
        (s && o < s.t + 0.05) ||
          (a.snaps.push({ t: o, s: n.slice(3) }), a.snaps.length > MAX_SNAPS && a.snaps.shift());
      }
  }
  let O = null,
    sideOf = (e, t, n, r, i) => ((r - e) * -Math.sin(n) + (i - t) * Math.cos(n) >= 0 ? 1 : -1),
    anchorOf = (e) => {
      let t = e.snaps[e.snaps.length - 1].s;
      return e.gx === void 0 ? { gx: t[0], gz: t[1], h: t[3] } : { gx: e.gx, gz: e.gz, h: e.h };
    };
  function shove(e, t, n) {
    let r = anchorOf(e);
    (e.shoveT = 0.5), (e.shoveSide = sideOf(r.gx, r.gz, r.h, t, n));
  }
  function knock(e, t, n) {
    let r = anchorOf(e),
      i = r.gx - t,
      a = r.gz - n,
      o = Math.hypot(i, a) || 1;
    (e.wobbleT = 0.9), (e.knockT = KNOCK_TIME), (e.knockX = i / o), (e.knockZ = a / o);
  }
  function applyBump(e, t) {
    let n = pub.me ? pub.me.id : -1;
    if (e === n || !O) return;
    let r = pub.others.get(e),
      i = pub.others.get(t);
    if (t === n) {
      if (!r) {
        m?.(1);
        return;
      }
      let e = anchorOf(r);
      shove(r, O.gx, O.gz), m?.(sideOf(O.gx, O.gz, O.heading, e.gx, e.gz));
    } else if (i) {
      let e = anchorOf(r || i);
      r && shove(r, anchorOf(i).gx, anchorOf(i).gz), knock(i, e.gx, e.gz);
    }
  }
  let pool = [],
    lampScratch = new Vector4();
  function takeModel() {
    for (let e of pool) if (!e.rider) return e;
    if (pool.length >= a) return null;
    let i = buildBike(t, n, r);
    (i.root.visible = !1), e.add(i.root);
    let o = { bike: i, rider: null, who: -1 };
    return pool.push(o), o;
  }
  let poseBuf = Array(13);
  function interp(e, t) {
    let n = e.snaps;
    if (!n.length) return null;
    let r = n[0],
      i = n[0];
    for (let e = 0; e < n.length; e++) {
      if ((n[e].t <= t && (r = n[e]), n[e].t >= t)) {
        i = n[e];
        break;
      }
      i = n[e];
    }
    let a = i.t - r.t,
      o = a > 1e-4 ? clamp((t - r.t) / a, 0, 1) : 1;
    for (let e = 0; e < 13; e++) {
      let t = r.s[e],
        n = i.s[e];
      e === 3 || e === 8 || e === 9
        ? (poseBuf[e] = t + angleDiff(t, n) * o)
        : e === 7 || e === 10 || e === 12
          ? (poseBuf[e] = o < 0.5 ? t : n)
          : (poseBuf[e] = t + (n - t) * o);
    }
    let s = Math.min(SNAP_WINDOW, t - i.t);
    return s > 0 && poseBuf[7] & 1 && ((poseBuf[0] += Math.cos(poseBuf[3]) * poseBuf[4] * s), (poseBuf[1] += Math.sin(poseBuf[3]) * poseBuf[4] * s)), poseBuf;
  }
  function sendPos(e) {
    let t = l(),
      n = +!!e.grounded | (e.walking ? 2 : 0) | (e.wings ? 4 : 0) | (e.flying ? 8 : 0) | (t.theater ? 16 : 0);
    y.send(
      JSON.stringify([
        +e.gx.toFixed(2),
        +e.gz.toFixed(2),
        +e.y.toFixed(2),
        +e.heading.toFixed(3),
        +e.speed.toFixed(2),
        +e.steer.toFixed(3),
        +e.lean.toFixed(3),
        n,
        +(e.spin || 0).toFixed(3),
        +(e.flip || 0).toFixed(3),
        e.pose || 0,
        Math.floor(t.carried || 0),
        t.world || 0,
      ]),
    );
  }
  pub.update = (e, t, r) => {
    let i = performance.now() / 1e3;
    if (
      ((O = t), (visible = r), !y && visible && i >= S && !document.hidden && E(), (T = r ? 0 : T + e), y && live && T > IDLE_TIMEOUT)
    )
      try {
        y.close();
      } catch {}
    (sendTimer -= e), live && sendTimer <= 0 && ((sendTimer = RETRY_COOLDOWN), r && !document.hidden ? sendPos(t) : (y.send(`idle`), (sendTimer = 2)));
    let o = i - HEARD_TIMEOUT,
      c = [];
    for (let e of pub.others.values()) {
      let n = e.snaps[e.snaps.length - 1],
        a = !n || i - e.heardT > HEARD_MAX_AGE;
      a || !r
        ? ((e.model &&= ((e.model.rider = null), (e.model.bike.root.visible = !1), null)),
          a && pub.others.delete(e.id))
        : ((e.d = Math.hypot(n.s[0] - t.gx, n.s[1] - t.gz)), c.push(e));
    }
    c.sort((e, t) => e.d - t.d), (pub.dots.length = 0);
    for (let e of c) {
      let t = e.snaps[e.snaps.length - 1].s;
      (e.dot ||= { wx: 0, wz: 0, color: `hsl(${e.hue}, 80%, 62%)` }),
        (e.dot.wx = e.model ? e.model.bike.root.position.x : warpX(t[0], t[1])),
        (e.dot.wz = e.model ? e.model.bike.root.position.z : warpZ(t[0], t[1])),
        pub.dots.push(e.dot);
    }
    for (let e = a; e < c.length; e++) {
      let t = c[e];
      t.model &&= ((t.model.rider = null), (t.model.bike.root.visible = !1), null);
    }
    for (let n = 0; n < Math.min(a, c.length); n++) {
      let r = c[n];
      if (!r.model) {
        let e = takeModel();
        if (!e) break;
        (e.rider = r), (r.model = e);
      }
      r.model.who !== r.id && ((r.model.who = r.id), r.model.bike.setColors(riderPalette(r.id, r.hue))),
        applyPose(r, interp(r, o), e, t);
    }
    let u = r && live ? l() : null;
    if (u && !u.theater) {
      let e = !t.grounded && t.vy < 0;
      for (let n of c) {
        if (n.d > 6 || i < (n.bumpT || 0)) continue;
        let r = interp(n, o);
        if (!r || r[7] & 16) continue;
        let a = Math.hypot(r[0] - t.gx, r[1] - t.gz);
        if (a > MAX_VERTICAL_GAP || Math.abs(r[2] - t.y) > 2.2) continue;
        let s = (r[0] - t.gx) / (a || 1),
          c = (r[1] - t.gz) / (a || 1),
          l = (Math.cos(t.heading) * s + Math.sin(t.heading) * c) * t.speed,
          u = -(Math.cos(r[3]) * s + Math.sin(r[3]) * c) * r[4];
        if (!(e || (t.speed > 3.2 && l + u > 3 && l >= u - 0.5))) continue;
        (n.bumpT = i + 1.5), sendPos(t), y.send(JSON.stringify({ t: `hit`, id: n.id })), knock(n, t.gx, t.gz);
        let d = (t.gx + r[0]) / 2,
          f = (t.gz + r[1]) / 2;
        placeholder?.(sideOf(t.gx, t.gz, t.heading, r[0], r[1]), { x: warpX(d, f), y: t.y + 1, z: warpZ(d, f) });
      }
      for (let e of v.values())
        i - e.askedT < 0.8 ||
          Math.hypot(e.gx - t.gx, e.gz - t.gz) > CULL_DISTANCE ||
          Math.abs(e.y - 0.9 - t.y) > 2.5 ||
          ((e.askedT = i), sendPos(t), y.send(JSON.stringify({ t: `grab`, orb: e.id })));
    }
    pool.length && n.uniforms.uDynLamp.value.copy(s(t.gx, t.gz, lampScratch));
  };
  function applyPose(e, t, n, r) {
    if (!t) return;
    let [i, a, s, c, l, u, d, f, p, m, h] = t,
      g = !!(f & 1),
      _ = !!(f & 2),
      v = warpX(i, a),
      y = warpZ(i, a),
      b = Math.cos(c),
      x = Math.sin(c),
      retryAt = warpX(i + b * 0.5, a + x * 0.5) - v,
      C = warpZ(i + b * 0.5, a + x * 0.5) - y,
      w = Math.atan2(C, retryAt);
    (e.wheel += (l * n) / WHEEL_RADIUS),
      !_ && g && l > 0.3 && (e.crank += clamp(l * 0.62, 2, 9) * n),
      _ && g && (e.stride += (l * n * (Math.PI / 2)) / Math.min(0.34, 0.2 + 0.03 * l)),
      f & 8 && (e.flap += n * 4),
      _ && !e.park
        ? (e.park = {
            x: v - (C / Math.hypot(retryAt, C)) * 0.55,
            y: s,
            z: y + (retryAt / Math.hypot(retryAt, C)) * 0.55,
            yaw: -w,
            snap: !0,
          })
        : _ || (e.park = null);
    let idleTime = e.model.bike;
    (e.gx = i),
      (e.gz = a),
      (e.h = c),
      (e.shoveT = Math.max(0, (e.shoveT || 0) - n)),
      (e.wobbleT = Math.max(0, (e.wobbleT || 0) - n)),
      (e.knockT = Math.max(0, (e.knockT || 0) - n));
    let openSocket = e.knockT > 0 ? 0.75 * Math.sin(Math.PI * (1 - e.knockT / KNOCK_TIME)) : 0;
    (idleTime.root.visible = !0),
      idleTime.root.position.set(v + (e.knockX || 0) * openSocket, s, y + (e.knockZ || 0) * openSocket),
      (idleTime.root.rotation.y = -w);
    let D = o(i, a);
    idleTime.pose({
      wheel: e.wheel,
      crank: e.crank,
      steer: u,
      lean: d,
      pitch: 0,
      bob: 0,
      air: +!g,
      speed: Math.abs(l),
      dt: n,
      wings: f & 4 ? 1 : 0,
      flying: !!(f & 8),
      flap: e.flap,
      spin: p,
      flip: m,
      trickPose: h,
      grab: e.shoveT > 0 ? e.shoveSide : 0,
      bail: e.wobbleT > 0,
      walk: _,
      stride: e.stride,
      park: e.park,
    }),
      e.park && (e.park.snap = !1),
      (idleTime.shadow.position.y = g ? 0.03 : -(s - D) + 0.03);
  }
  let pendingSay = null,
    sendSay = (e) => {
      sendPos(O), y.send(JSON.stringify({ t: `say`, text: e }));
    };
  return (
    (pub.say = (e) => (
      (e = String(e).slice(0, 200)), live && O ? sendSay(e) : (pendingSay = { text: e, t: performance.now() }), !0
    )),
    (pub.where = (e, t) => {
      let n = pub.others.get(e);
      if (!n || !n.snaps.length) return null;
      if (n.model && n.model.bike.root.visible) {
        let e = n.model.bike.root.position;
        return t.set(e.x, e.y + 2.25, e.z);
      }
      let r = n.snaps[n.snaps.length - 1].s;
      return t.set(warpX(r[0], r[1]), r[2] + 2.25, warpZ(r[0], r[1]));
    }),
    (pub.close = () => {
      if (((visible = !1), y))
        try {
          y.close();
        } catch {}
    }),
    pub
  );
}

var bubbleHold = 6.5,
  maxBubbles = 10;

function createChat({ box: e, layer: t, camera: n, shared: r, where: i, send: a, onOpen: o, onMute: s }) {
  let c = e.querySelector(`input`),
    bubbles = new Map(),
    muted = new Set(),
    d = new Vector3(),
    chatApi = { open: !1, muted: muted },
    p = c.placeholder,
    m = null;
  chatApi.show = (t, n = null) => {
    t && ((m = n), (c.placeholder = n?.hint || p)),
      (chatApi.aside = t && !!n),
      chatApi.open !== t &&
        ((chatApi.open = t),
        e.classList.toggle(`on`, t),
        t ? ((c.value = ``), c.focus({ preventScroll: !0 })) : c.blur(),
        o?.(t));
  };
  for (let e of [`keydown`, `keyup`, `keypress`])
    c.addEventListener(e, (t) => {
      t.stopPropagation(), e === `keydown` && t.key === `Escape` && (t.preventDefault(), chatApi.show(!1));
    });
  return (
    e.addEventListener(`submit`, (e) => {
      e.preventDefault();
      let t = c.value.trim();
      t && (m?.send || a)(t), chatApi.show(!1);
    }),
    c.addEventListener(`blur`, () => {
      chatApi.open && chatApi.show(!1);
    }),
    (chatApi.heard = (e, n, r, i = !1, a = {}) => {
      if (muted.has(e)) return;
      let o = bubbles.get(e);
      if (r === null) o && (o.el.remove(), bubbles.delete(e));
      else {
        if (((i ||= !!a.plain), !o)) {
          if (bubbles.size >= maxBubbles) {
            let [e, t] = bubbles.entries().next().value;
            t.el.remove(), bubbles.delete(e);
          }
          let n = document.createElement(`button`);
          (n.type = `button`),
            (n.className = `bubble`),
            i
              ? n.classList.add(`mine`)
              : ((n.title = `Click to stop hearing this rider`),
                n.addEventListener(`click`, () => {
                  muted.add(e), n.remove(), bubbles.delete(e), s?.();
                })),
            t.appendChild(n),
            (o = { el: n, t: 0 }),
            bubbles.set(e, o);
        }
        if (o.el.textContent !== r) {
          o.el.textContent = r;
          let e = o.el.style.transform;
          (o.el.style.transform = `none`), (o.el.style.width = ``);
          let t = document.createRange();
          t.selectNodeContents(o.el);
          let n = t.getBoundingClientRect().width,
            i = getComputedStyle(o.el);
          n > 0 &&
            (o.el.style.width = `${Math.ceil(n + parseFloat(i.paddingLeft) + parseFloat(i.paddingRight)) + 1}px`),
            (o.el.style.transform = e);
        }
        o.el.style.setProperty(`--hue`, n),
          o.el.classList.remove(`going`),
          o.el.classList.toggle(`waiting`, !!a.wait),
          (o.kept = !!a.plain && !a.passing),
          (o.t = a.hold || bubbleHold);
      }
    }),
    (chatApi.refused = () => {}),
    (chatApi.update = (e, t, a) => {
      for (let [o, s] of bubbles) {
        if (((s.t -= e), s.t <= 0)) {
          s.el.remove(), bubbles.delete(o);
          continue;
        }
        s.t < 0.6 && s.el.classList.add(`going`);
        let input = i(o, d);
        if (!input) {
          s.el.style.display = `none`;
          continue;
        }
        let u = input.x - n.position.x,
          f = input.z - n.position.z;
        input.y += r.uBend.value * (u * u + f * f);
        let p = Math.hypot(u, f);
        if ((input.project(n), (input.z > 1 || input.z < -1 || Math.abs(input.x) > 1.1 || Math.abs(input.y) > 1.1) && !s.kept)) {
          s.el.style.display = `none`;
          continue;
        }
        s.el.style.display = ``;
        let target = (input.x * 0.5 + 0.5) * t,
          h = (-input.y * 0.5 + 0.5) * a,
          g = Math.max(0.62, Math.min(1, 14 / Math.max(p, 1)));
        s.kept &&
          ((input.z > 1 || input.z < -1) && ((target = t / 2), (h = a * 0.34)),
          (target = Math.max(150, Math.min(t - 150, target))),
          (h = Math.max(96, Math.min(a * 0.72, h))),
          (g = Math.max(g, 0.9))),
          (s.el.style.transform = `translate(-50%, -100%) translate(${target.toFixed(1)}px, ${h.toFixed(1)}px) scale(${g.toFixed(3)})`);
      }
    }),
    (chatApi.clear = () => {
      for (let e of bubbles.values()) e.el.remove();
      bubbles.clear();
    }),
    chatApi
  );
}

var greetRadius = 6.5,
  farewellDist = 16,
  spokenCooldown = 12,
  slowSpeed = 17,
  historyLimit = 8,
  minFireGap = 2.5,
  fireDelay = 0.6,
  hearRadius = 11,
  hailsUrl = `/hails`,
  holdTime = 30,
  kindNames = {
    postman: `the postman`,
    waiter: `the waiter`,
    patron: `the café keeper`,
    painter: `the painter`,
    zouave: `a soldier`,
    gent: `a gentleman`,
    lady: `a lady`,
    arlesienne: `a lady of Arles`,
    worker: `a workman`,
  },
  doingNames = { lamplighting: `the lamplighter`, fiddling: `the fiddler`, selling: `a market seller` },
  personName = (e) => doingNames[e.doing] || kindNames[e.kind] || `someone`;

export { createPresence, bubbleHold, maxBubbles, createChat, greetRadius, farewellDist, spokenCooldown, slowSpeed, historyLimit, minFireGap, fireDelay, hearRadius, hailsUrl, holdTime, kindNames, doingNames, personName };
