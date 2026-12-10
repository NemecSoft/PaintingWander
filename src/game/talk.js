/**
 * game/talk —— 路上那些 NPC 会扭头跟你说话。
 *
 * 台词本身在 audio/hails.js（每人 12 句，带配音 mp3），这里管的是"什么时候说、对谁说、
 * 气泡在屏幕上停多久、说完怎么接下一句"。
 *
 * 触发条件是距离 + 朝向 + 冷却：你骑过去、他看见你，才会开口。
 * 气泡是 DOM 不是 3D 文字，所以永远正对镜头、也不会被雾吃掉。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 20110–20275 行（已把 three 的压缩名还原）。
 */


import { buildDabMesh, hexToLinearRGB3 } from "../audio/hails.js";
import { spokenCooldown, minFireGap, fireDelay, holdTime, slowSpeed, hailsUrl, greetRadius, hearRadius, farewellDist, historyLimit, personName } from "../net/presence.js";

function createTalk({
  world: e,
  time: t,
  town: n,
  show: r,
  seen: i,
  quiet: a,
  onNear: o,
  onError: s,
  onUnheard: c,
  url: l = `/api/talk`,
}) {
  let state = { near: null, with: null, busy: !1 },
    d = new Map(),
    f = new Map(),
    p = { x: 0, y: 0, z: 0 },
    cooldown = 0,
    lastLabel = null,
    audio = null,
    lastFire = -2.5,
    holdUntil = 0,
    y = 0,
    clock = 0,
    x = 0,
    muted = !1,
    muteOnce = () => {
      muted || ((muted = !0), c?.());
    },
    spoken = new Map(),
    npcKey = (e) => `npc:${e}`;
  (state.update = (n, s, c, l = !1) => {
    if (((clock += n), (cooldown -= n), cooldown > 0)) return;
    cooldown = 0.15;
    let d = t(),
      positions = c && Math.abs(s.speed) < slowSpeed ? e.personNear(s.wx, s.wz, s.y, greetRadius, d) : null;
    if (state.with) {
      let t = Math.hypot(e.personAt(state.with.p, d, p).x - s.wx, p.z - s.wz);
      !c || t > farewellDist || (!state.busy && !l && clock - y > holdTime)
        ? ((state.with = null), e.hold(null))
        : (positions && positions.cid === state.with.cid) || (positions = state.engaged() || l || t < greetRadius * 1.6 ? state.with : positions);
    }
    state.near = positions;
    let x = positions ? personName(positions.p) : null;
    x !== lastLabel && ((lastLabel = x), o?.(x));
    let S =
      !c || Math.abs(s.speed) >= slowSpeed
        ? null
        : e.personNear(s.wx, s.wz, s.y, hearRadius, d, (e, t) =>
            spoken.has(e) && clock - spoken.get(e) <= spokenCooldown ? (spoken.set(e, clock), !1) : !i || i(t.x, t.y + 1.7, t.z),
          );
    if (S && !state.with && !state.busy && !l && clock - lastFire > minFireGap && clock > holdUntil + fireDelay) {
      (positions = S), spoken.delete(positions.cid), spoken.set(positions.cid, clock), spoken.size > 400 && spoken.delete(spoken.keys().next().value), (lastFire = clock);
      let e = buildDabMesh(hexToLinearRGB3(positions.p.kind, positions.p.seed)),
        t = npcKey(positions.cid);
      remember(t, positions.p);
      let n = Math.max(2.6, Math.min(6, e.text.split(/\s+/).length * 0.36 + 1.2));
      r(t, e.text, { hold: n, passing: !0 }),
        (holdUntil = clock + n - 1),
        a()
          ? muteOnce()
          : (playAudio(`${hailsUrl}/${e.clip}.mp3`, 0.9),
            audio.addEventListener(
              `ended`,
              () => {
                holdUntil = Math.min(holdUntil, clock);
              },
              { once: !0 },
            ));
    }
  }),
    (state.engaged = () => state.busy || clock < x),
    (state.facing = (n) =>
      state.with ? (e.personAt(state.with.p, t(), p), (n.x = p.x), (n.y = p.y), (n.z = p.z), n) : null),
    (state.leave = () => {
      !state.busy && clock >= x && state.with && ((state.with = null), e.hold(null));
    });
  let remember = (e, t) => {
    f.set(e, t), f.size > 40 && f.delete(f.keys().next().value);
  };
  function playAudio(e, t) {
    try {
      audio?.pause();
    } catch {}
    (audio = new Audio(e)), (audio.volume = t), audio.play().catch(() => {});
  }
  function speak(e, t, n, i) {
    playAudio(`${l}?speak=${encodeURIComponent(e)}`, 0.95);
    let a = audio;
    a.addEventListener(
      `playing`,
      () => {
        r(t, n, { hold: i + 6 }), (y = clock + i), (x = clock + Math.min(i + 3, 16));
      },
      { once: !0 },
    ),
      a.addEventListener(
        `ended`,
        () => {
          r(t, n, { hold: 1.4 }), (y = clock), (x = clock);
        },
        { once: !0 },
      ),
      a.addEventListener(
        `error`,
        () => {
          x = Math.min(x, clock + 1);
        },
        { once: !0 },
      );
  }
  return (
    (state.begin = () => {
      let n = state.near;
      return n ? ((state.with && state.with.cid === n.cid) || ((state.with = n), e.hold(n.p, t())), (y = clock), !0) : !1;
    }),
    (state.where = (n, r) => {
      let i = f.get(n);
      return i ? (e.personAt(i, t(), p), r.set(p.x, p.y + (i.tall || 1.7) + 0.42, p.z)) : null;
    }),
    (state.say = async (i) => {
      let o = state.with || state.near;
      if (!o || state.busy) return !1;
      (state.with && state.with.cid === o.cid) || ((state.with = o), e.hold(o.p, t())), (state.busy = !0), (y = clock);
      let c = npcKey(o.cid);
      remember(c, o.p);
      let f = d.get(o.cid) || [];
      r(c, `…`, { hold: 12, wait: !0 });
      try {
        let e = await fetch(l, {
            method: `POST`,
            headers: { "content-type": `application/json` },
            body: JSON.stringify({
              who: { kind: o.p.kind, seed: o.p.seed, doing: o.p.doing },
              say: i,
              history: f,
              town: n(),
              voice: !a(),
            }),
          }),
          t = await e.json().catch(() => ({}));
        if (!e.ok || !t.text) return r(c, null), s?.(t.message || `They did not seem to hear you.`), !1;
        for (f.push({ by: `rider`, text: i }, { by: `villager`, text: t.text }); f.length > historyLimit; ) f.shift();
        d.set(o.cid, f), d.size > 60 && d.delete(d.keys().next().value);
        let u = Math.max(4.5, Math.min(16, t.text.split(/\s+/).length * 0.42 + 1.5));
        return (
          r(c, t.text, { hold: u }),
          (y = clock + u),
          (x = clock + Math.min(u, 9)),
          t.speak && !a() ? speak(t.speak, c, t.text, u) : a() && muteOnce(),
          !0
        );
      } catch {
        return r(c, null), s?.(`They did not seem to hear you.`), !1;
      } finally {
        state.busy = !1;
      }
    }),
    (state.hush = () => {
      try {
        audio?.pause();
      } catch {}
      (state.with = null), e.hold(null);
    }),
    state
  );
}

export { createTalk };
