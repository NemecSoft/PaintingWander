/**
 * game/portal —— 画廊、画作卡片、以及"走进画里"的那段过场。
 *
 * 这是整个游戏的门面：首页那张《星月夜》画框、点 STEP INTO THE PAINTING 之后的推镜、
 * 选中一幅画后弹出的卡片（标题/年份/玩法说明/PLAY）、以及进画时的 cover → card → play 三阶段。
 *
 * 三个阶段的状态机在 #portal 的 class 上（hidden → card → play），CSS 靠它做动画。
 * **点 PLAY 必须等 class 变成 card**，在 hidden 阶段点是无效的（按钮文字还是初始的 "Play"，
 * 也不是 disabled，所以看不出问题）。
 *
 * 关卡资源是 Promise.all 一起等：画作大图、关卡模块、flow 图、每个 patch 贴片。
 * 任何一项 reject 就会把 D.failed 置真，界面上只弹一句 "That painting would not open"。
 * 少一张 patch 图就是这个下场——排查时先看网络面板，别怀疑渲染。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 20423–21127 行（已把 three 的压缩名还原）。
 */


import { Euler, Group, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Vector3 } from "../../vendor/three.module.js";
import { clamp, lerp, smootherstep } from "../lib/mathx.js";
import { warpX, warpZ } from "../lib/warp.js";
import { Surface } from "../lib/mesh.js";
import { hallSignSlots as r, getBlock, buildGlowMesh, worldColors, heightAt, buildMesh, StreetBuilder, TextureLoader } from "../world/kitlib.js";
import { env } from "../boot/env.js";
import { landmarkTypes, collectNearby } from "../game/landmarks.js";
import { DEC_SRGB_GLSL, LEVELS, UP, findLevel } from "../levels/loader.js";
import { currentPainting } from "../paintings/index.js";
import { buildBrushMaterial } from "../render/brushMaterial.js";

/**
 * 画中画卡片的署名。levels/ 下那四个小游戏目前仍是随星月夜套件一起救回来的
 * 示范内容（麦田 / 罗纳河 / 柏树路 / 咖啡馆），换了主画以后不能还署梵高的名，
 * 所以明确写成「示范关卡」。等某个画作包补上自己的专属小游戏，再按画作署名。
 */
function portalByline(level) {
  return currentPainting.id === `starry-night`
    ? `Vincent van Gogh, ${level.year}`
    : `示范关卡 · ${currentPainting.name}里的画中画`;
}

function createPortal(e) {
  let {
      scene: t,
      camera: n,
      shared: i,
      post: a,
      game: o,
      player: s,
      bike: c,
      chase: l,
      input: input,
      audio: d,
      glowMat: f,
      paintMat: p,
      walkerMat: m,
      toast: h,
      note: g,
      setProjection: setProjection,
      rideFocal: v,
      layout: y,
      townView: b,
      award: x,
    } = e,
    byId = (e) => document.getElementById(e),
    C = byId(`portal`),
    w = a.composite.uniforms,
    T = new Scene(),
    api = { scene: null, world: 0, active: !1, PORTALS: LEVELS },
    state = {
      phase: `off`,
      t: 0,
      def: null,
      mod: null,
      tex: null,
      realm: null,
      loaded: !1,
      failed: !1,
      hole: null,
      from: null,
      earned: 0,
      booted: !1,
      coverT: -1,
      keepTex: null,
      keep: null,
      result: null,
      s: 0,
      mix0: 0,
    },
    O = new TextureLoader(),
    texCache = new Map(),
    loadTex = (e) => {
      let t = texCache.get(e);
      return (
        t ||
          ((t = new Promise((t, n) => {
            O.load(
              `/` + e,
              (e) => {
                (e.colorSpace = ``),
                  (e.generateMipmaps = !0),
                  (e.minFilter = LinearMipmapLinearFilter),
                  (e.magFilter = LinearFilter),
                  (e.anisotropy = 4),
                  t(e);
              },
              void 0,
              () => {
                texCache.delete(e), n(Error(`could not load ${e}`));
              },
            );
          })),
          texCache.set(e, t)),
        t
      );
    },
    dynMat = buildBrushMaterial(i, { dynamic: !0 }),
    frames = new Map(),
    loadingKeys = new Set(),
    nearKeys = new Set(),
    picMatCache = new Map(),
    townTimer = 0,
    noted = !1,
    galleryList = [],
    markPortalsSeen = () => {
      landmarkTypes.gallery.label = `gallery · four canvases to step into`;
      try {
        localStorage.setItem(`nightrider-portals`, `1`);
      } catch {}
    };
  try {
    localStorage.getItem(`nightrider-portals`) === `1` && markPortalsSeen();
  } catch {}
  function paintingMaterial(e, t) {
    let n = picMatCache.get(e.id);
    return (
      n ||
        ((n = new ShaderMaterial({
          uniforms: { tMap: { value: t }, uTime: i.uTime },
          vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `
          precision highp float;
          uniform sampler2D tMap; uniform float uTime; varying vec2 vUv;
          ${DEC_SRGB_GLSL}
          void main() {
            vec2 w = vec2(sin(vUv.y * 13.0 + uTime * 0.7) + sin(vUv.x * 9.0 - uTime * 0.5), cos(vUv.x * 11.0 + uTime * 0.6) + cos(vUv.y * 7.0 + uTime * 0.4));
            vec3 c = dec(texture2D(tMap, vUv + w * 0.003).rgb);
            gl_FragColor = vec4(c * (1.05 + 0.22 * sin(uTime * 1.7)), 1.0);
          }`,
        })),
        picMatCache.set(e.id, n)),
      n
    );
  }
  function loadGalleryPaintings(e) {
    let t = getBlock(e.i, e.j).hall;
    if (t && t.theme === `gallery`) for (let n of r(t)) placePainting(`${e.key}/${n.n}`, e.key, t, n);
  }
  function placePainting(e, n, r, i) {
    if (frames.has(e) || loadingKeys.has(e)) return;
    let a = LEVELS[i.n % LEVELS.length];
    loadingKeys.add(e),
      loadTex(`worlds/${a.id}-t.webp`)
        .then((o) => {
          if ((loadingKeys.delete(e), frames.has(e) || !nearKeys.has(n))) return;
          let s = i.side < 0 ? r.z0 + r.wall : r.z1 - r.wall,
            c = warpX(i.x, s),
            l = warpZ(i.x, s),
            u = warpX(i.x + 0.5, s) - warpX(i.x - 0.5, s),
            d = warpZ(i.x + 0.5, s) - warpZ(i.x - 0.5, s),
            p = Math.hypot(u, d);
          (u /= p), (d /= p);
          let walkerMat = warpX(i.x, r.zc) - c,
            h = warpZ(i.x, r.zc) - l,
            g = walkerMat * u + h * d;
          (walkerMat -= g * u), (h -= g * d);
          let _ = Math.hypot(walkerMat, h);
          (walkerMat /= _), (h /= _);
          let rideFocal = new Group(),
            y = heightAt(i.x, s);
          rideFocal.position.set(c + walkerMat * 0.03, y, l + h * 0.03), (rideFocal.rotation.y = Math.atan2(walkerMat, h));
          let townView = 2.6,
            x = townView * a.aspect;
          x > 4.2 && ((x = 4.2), (townView = x / a.aspect));
          let S = 2.45,
            portalEl = 0.17,
            w = 0.1,
            realmScene = new StreetBuilder(256);
          realmScene.color(worldColors.gold).data(Surface.PLAIN, 2.8, 0.7, 0),
            realmScene.box(-x / 2 - portalEl, x / 2 + portalEl, 0, w, S + townView / 2, S + townView / 2 + portalEl),
            realmScene.box(-x / 2 - portalEl, x / 2 + portalEl, 0, w, S - townView / 2 - portalEl, S - townView / 2),
            realmScene.box(-x / 2 - portalEl, -x / 2, 0, w, S - townView / 2, S + townView / 2),
            realmScene.box(x / 2, x / 2 + portalEl, 0, w, S - townView / 2, S + townView / 2);
          let E = buildMesh(realmScene, dynMat),
            D = new Mesh(new PlaneGeometry(x, townView), paintingMaterial(a, o));
          D.position.set(0, S, 0.05), (D.frustumCulled = !1);
          let loader = E.geometry.attributes.color,
            k = Float32Array.from(loader.array),
            A = buildGlowMesh(f, 12);
          rideFocal.add(E, D),
            t.add(rideFocal, A.mesh),
            frames.set(e, {
              key: e,
              gallery: n,
              group: rideFocal,
              gilt: E,
              pic: D,
              gold: loader,
              gold0: k,
              motes: A,
              def: a,
              h: r,
              fy: y,
              ax: c,
              az: l,
              tx: u,
              tz: d,
              nx: walkerMat,
              nz: h,
              half: x / 2,
              ph: townView,
              yc: S,
              seed: i.n / 4 + 0.1,
            });
        })
        .catch(() => {
          loadingKeys.delete(e);
        });
  }
  function removePainting(e) {
    let n = frames.get(e);
    n &&
      (t.remove(n.group, n.motes.mesh),
      n.gilt.geometry.dispose(),
      n.pic.geometry.dispose(),
      n.motes.mesh.geometry.dispose(),
      frames.delete(e));
  }
  api.town = (e, t = !0) => {
    if (!state.booted) {
      state.booted = !0;
      let e = findLevel(new URLSearchParams(location.search).get(`portal`));
      if (e) {
        openRealm(e, null);
        return;
      }
    }
    if (((townTimer -= e), townTimer <= 0)) {
      (townTimer = 0.6), (galleryList.length = 0), collectNearby(s.gx, s.gz, 2, galleryList);
      let e = galleryList
        .filter((e) => e.type === `gallery`)
        .sort((e, t) => Math.hypot(e.wx - s.wx, e.wz - s.wz) - Math.hypot(t.wx - s.wx, t.wz - s.wz))
        .slice(0, 2);
      nearKeys.clear();
      for (let t of e) nearKeys.add(t.key);
      for (let e of [...frames.values()]) nearKeys.has(e.gallery) || removePainting(e.key);
      for (let t of e) loadGalleryPaintings(t);
    }
    let n = null,
      r = 1e9;
    for (let e of frames.values()) {
      let a = s.wx - e.ax,
        o = s.wz - e.az,
        c = a * e.tx + o * e.tz,
        l = a * e.nx + o * e.nz,
        u = !!s.hall && s.hall.key === e.h.key,
        d = Math.hypot(a, o);
      d < r && ((r = d), (n = e));
      {
        let t = 0.5 + 0.5 * Math.sin(i.uTime.value * 2.6 + e.seed * 6),
          n = 1 + 2.2 * t * t * (3 - 2 * t),
          r = e.gold.array;
        for (let t = 0; t < r.length; t++) r[t] = e.gold0[t] * n;
        e.gold.needsUpdate = !0;
      }
      if (
        (e.motes.begin(),
        e.motes.end(),
        !(!u || Math.abs(s.y - e.fy) > 1.4) &&
          (!noted &&
            l < 9 &&
            Math.abs(c) < 9 &&
            ((noted = !0), markPortalsSeen(), h(`Paintings within the painting — ride into one`, 4600)),
          t && l < 1.3 && l > -0.6 && Math.abs(c) < e.half + 0.1))
      ) {
        openRealm(e.def, {
          gx: s.gx,
          gz: s.gz + Math.sign(e.h.zc - s.gz) * 1.2,
          heading: Math.cos(s.heading) >= 0 ? 0 : Math.PI,
        });
        return;
      }
    }
    n && dynMat.uniforms.uDynLamp.value.set(n.ax + n.nx * 2.6, n.fy + 3.6, n.az + n.nz * 2.6, 1);
  };
  function layoutHole() {
    if (!state.def) return;
    let e = window.innerWidth,
      t = window.innerHeight,
      n = state.def.aspect,
      r = clamp(t * 0.3, 196, 280),
      i = Math.min(t * 0.95 - r, t * 0.64),
      a = i * n;
    a > e * 0.86 && ((a = e * 0.86), (i = a / n));
    let o = clamp(Math.min(a, i) * 0.05, 8, 26);
    (a -= 2 * o), (i = a / n);
    let s = i + 2 * o + r,
      c = Math.max(t * 0.03, (t - s) / 2),
      l = e / 2,
      u = c + o + i / 2;
    (state.hole = { cx: l, cy: u, w: a, h: i, b: o }),
      w.uHole.value.set((l - a / 2) / e, 1 - (u + i / 2) / t, (l + a / 2) / e, 1 - (u - i / 2) / t);
    let audio = (e) => `${e.toFixed(1)}px`,
      glowMat = { l: l - a / 2 - o, t: u - i / 2 - o, w: a + 2 * o, h: i + 2 * o };
    for (let e of [byId(`p-frame`), byId(`p-shadow`)])
      (e.style.left = audio(glowMat.l)), (e.style.top = audio(glowMat.t)), (e.style.width = audio(glowMat.w)), (e.style.height = audio(glowMat.h));
    byId(`p-frame`).style.borderWidth = audio(o);
    let paintMat = byId(`p-lip`);
    (paintMat.style.left = audio(l - a / 2)),
      (paintMat.style.top = audio(u - i / 2)),
      (paintMat.style.width = audio(a)),
      (paintMat.style.height = audio(i));
    let m = byId(`p-wall`),
      h = glowMat.l + glowMat.w,
      note = glowMat.t + glowMat.h;
    (m.style.transformOrigin = `${audio(l)} ${audio(u)}`),
      (m.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${audio(glowMat.l)} ${audio(glowMat.t)}, ${audio(glowMat.l)} ${audio(note)}, ${audio(h)} ${audio(note)}, ${audio(h)} ${audio(glowMat.t)}, ${audio(glowMat.l)} ${audio(glowMat.t)})`),
      (byId(`p-plaque`).style.top = audio(note + clamp(t * 0.022, 10, 24)));
  }
  window.addEventListener(`resize`, () => {
    state.phase !== `off` && layoutHole();
  });
  let getBest = (e) => {
      try {
        return parseInt(localStorage.getItem(`nightrider-best-${e}`) || `0`, 10) || 0;
      } catch {
        return 0;
      }
    },
    setBest = (e, t) => {
      try {
        localStorage.setItem(`nightrider-best-${e}`, String(t));
      } catch {}
    },
    setPhase = (e) => {
      C.className = e;
    },
    noteTimer = 0,
    hud = {
      points(e) {
        byId(`p-points`).textContent = Math.round(e).toLocaleString();
      },
      clock(e) {
        byId(`p-clock`).textContent = e;
      },
      lives(e, t = 3) {
        byId(`p-lives`).innerHTML =
          `${`<b>●</b>`.repeat(Math.max(0, e))}${`<i>●</i>`.repeat(Math.max(0, t - e))}`;
      },
      note(e, t = 2.2) {
        let n = byId(`p-note`);
        (n.textContent = e),
          n.classList.add(`on`),
          clearTimeout(noteTimer),
          (noteTimer = setTimeout(() => n.classList.remove(`on`), t * 1e3));
      },
      custom: byId(`p-custom`),
      labels: byId(`p-labels`),
    },
    lookSet = {
      fog: (e) => i.uFogColor.value.setRGB(...e),
      fogRange: (e) => i.uFogRange.value.set(...e),
      moonDir: (e) => i.uMoonDir.value.set(...e).normalize(),
      moonCol: (e) => i.uMoonCol.value.setRGB(...e),
      ambSky: (e) => i.uAmbSky.value.setRGB(...e),
      ambGround: (e) => i.uAmbGround.value.setRGB(...e),
      warm: (e) => i.uWarmCol.value.setRGB(...e),
      glow: (e) => {
        i.uGlow.value = e;
      },
      exposure: (e) => {
        w.uExposure.value = e;
      },
      outline: (e) => {
        w.uOutline.value = e;
      },
      vignette: (e) => {
        w.uVignette.value = e;
      },
      ao: (e) => {
        w.uAO.value = e;
      },
      bloom: (e) => {
        w.uBloom.value = e;
      },
      reach: (e) => {
        w.uReach.value.set(...e);
      },
    };
  function applyLook(e) {
    state.keep = {
      fog: i.uFogColor.value.toArray(),
      fogRange: i.uFogRange.value.toArray(),
      moonDir: i.uMoonDir.value.toArray(),
      moonCol: i.uMoonCol.value.toArray(),
      ambSky: i.uAmbSky.value.toArray(),
      ambGround: i.uAmbGround.value.toArray(),
      warm: i.uWarmCol.value.toArray(),
      glow: i.uGlow.value,
      exposure: w.uExposure.value,
      outline: w.uOutline.value,
      vignette: w.uVignette.value,
      ao: w.uAO.value,
      bloom: w.uBloom.value,
      reach: w.uReach.value.toArray(),
    };
    for (let t of Object.keys(e || {})) lookSet[t] && lookSet[t](e[t]);
    i.uHeadPower.value = 0;
  }
  function restoreLook() {
    if (state.keep) {
      for (let e of Object.keys(state.keep)) lookSet[e](state.keep[e]);
      state.keep = null;
    }
  }
  function openRealm(e, t) {
    if (state.phase !== `off` || o.state !== `ride`) return;
    Object.assign(state, {
      phase: `cover`,
      t: 0,
      def: e,
      from: t,
      mod: null,
      tex: null,
      loaded: !1,
      failed: !1,
      earned: 0,
      coverT: -1,
      result: null,
    }),
      (o.state = `realm`),
      (api.active = !0),
      (api.world = LEVELS.indexOf(e) + 1),
      input.clear(),
      (s.speed = Math.min(s.speed, 3)),
      (byId(`p-title`).textContent = e.title),
      (byId(`p-sub`).innerHTML = `${portalByline(e)} &middot; <em>${e.game}</em>`),
      (byId(`p-how`).innerHTML = env.touch ? e.touch : e.how),
      (byId(`p-how`).hidden = !(env.touch ? e.touch : e.how));
    let n = getBest(e.id);
    (byId(`p-best`).textContent = !e.place && n > 0 ? `Your best here: ${n.toLocaleString()}` : ``),
      C.toggleAttribute(`data-place`, !!e.place),
      (byId(`p-play`).disabled = !0),
      (byId(`p-play`).textContent = `Opening…`),
      (state.keepTex = w.tPainting.value),
      layoutHole(),
      document.getElementById(`hud`).classList.add(`realm`),
      setPhase(`leaving`),
      C.offsetWidth,
      setPhase(`card`),
      d.arrive(),
      markPortalsSeen(),
      g(`portal`, { world: e.id }),
      loadTex(`worlds/${e.id}-t.webp`)
        .then((t) => {
          state.def === e && !state.tex && ((w.tPainting.value = t), state.coverT < 0 && (state.coverT = state.t));
        })
        .catch(() => {}),
      Promise.all([
        loadTex(`worlds/${e.id}${env.small ? `-s` : ``}.webp`),
        e.load(),
        loadTex(`worlds/${e.id}-f.png`),
        ...(e.patches || []).map((t) =>
          loadTex(`worlds/p-${e.id}-${t}${env.small && (e.small || []).includes(t) ? `-s` : ``}.webp`),
        ),
      ])
        .then(([t, n, r, ...i]) => {
          state.def === e &&
            ((state.tex = t),
            (state.mod = n),
            (state.flow = r),
            (state.loaded = !0),
            (state.patch = {}),
            (e.patches || []).forEach((e, t) => {
              state.patch[e] = i[t];
            }),
            (w.tPainting.value = t),
            state.coverT < 0 && (state.coverT = state.t));
        })
        .catch(() => {
          state.def === e && (state.failed = !0);
        });
  }
  function buildRealm() {
    let e = state.def,
      t = {
        def: e,
        tex: state.tex,
        flow: state.flow,
        patch: state.patch || {},
        camera: n,
        shared: i,
        bike: c,
        audio: d,
        device: env,
        input: input,
        glowMat: f,
        paintMat: p,
        walkerMat: m,
        hud: hud,
        dynMat: () => buildBrushMaterial(i, { dynamic: !0 }),
        walkMat: () => buildBrushMaterial(i, { walker: !0 }),
        view: () => o.view,
        tone: {
          uExposure: w.uExposure,
          uSaturation: w.uSaturation,
          uContrast: w.uContrast,
          uHdrPeak: w.uHdrPeak,
        },
        res: () => ({ w: a.width, h: a.height }),
        tune: (e) => {
          for (let t of Object.keys(e)) lookSet[t] && lookSet[t](e[t]);
        },
      };
    hud.points(0),
      hud.clock(``),
      (byId(`p-lives`).innerHTML = ``),
      (hud.custom.innerHTML = ``),
      (hud.labels.innerHTML = ``),
      (state.realm = state.mod.default(t)),
      T.add(state.realm.group),
      T.add(c.root),
      applyLook(state.realm.look),
      (api.scene = T),
      state.realm.start(),
      (byId(`p-play`).disabled = !1),
      (byId(`p-play`).textContent = e.enter || `Play`),
      C.toggleAttribute(`data-fly`, !!state.realm.frame);
  }
  function onPlay() {
    state.phase === `card` && state.realm && ((state.phase = `open`), (state.t = 0), input.clear(), setPhase(`opening`), d.wings());
  }
  function onAgain() {
    state.phase === `result` && (state.realm.start(), (state.phase = `play`), (state.t = 0), input.clear(), setPhase(`play`));
  }
  function onLeave() {
    state.phase !== `off` &&
      state.phase !== `close` &&
      state.phase !== `uncover` &&
      state.phase !== `cover` &&
      (state.realm && state.realm.frame && (resetHoleTransform(), layoutHole()),
      (state.phase = `close`),
      (state.t = 0),
      (state.mix0 = o.titleMix),
      input.clear(),
      setPhase(`closing`));
  }
  function showResult(e) {
    (state.result = e), (state.phase = `result`), (state.t = 0);
    let t = state.def,
      n = Math.max(0, Math.round(e.score)),
      r = getBest(t.id),
      i = n > r;
    i && setBest(t.id, n);
    let a = Math.min(1500, Math.round(n / 20) * 10);
    (state.earned = Math.max(state.earned, a)),
      (byId(`p-r-title`).textContent = e.title || t.game),
      (byId(`p-r-score`).textContent = n.toLocaleString()),
      (byId(`p-r-lines`).innerHTML = (e.lines || []).map((e) => `<span>${e}</span>`).join(``)),
      (byId(`p-r-best`).textContent =
        i && r > 0
          ? `A new best — it was ${r.toLocaleString()}`
          : i
            ? `Your first score here`
            : `Your best here: ${r.toLocaleString()}`),
      (byId(`p-r-reward`).textContent =
        state.earned > 0 ? `${state.earned.toLocaleString()} orbs go back to the town with you` : ``),
      setPhase(`result`),
      input.clear(),
      i ? d.deliver() : d.arrive(),
      g(`portal_score`, { world: t.id, score: n });
  }
  function exitRealm() {
    (state.realm &&= (T.remove(state.realm.group), state.realm.dispose?.(), null)),
      t.add(c.root),
      restoreLook(),
      (api.scene = null),
      state.from && ((s.gx = state.from.gx), (s.gz = state.from.gz), (s.heading = state.from.heading)),
      (s.speed = 0),
      (s.vy = 0),
      (s.steer = 0),
      (s.lean = 0),
      s.syncWorld(),
      l.snap(s),
      (hud.custom.innerHTML = ``),
      (hud.labels.innerHTML = ``);
  }
  function closeRealm() {
    let e = state.def,
      t = state.earned;
    (w.tPainting.value = state.keepTex),
      (o.titleMix = 0),
      y(),
      document.getElementById(`hud`).classList.remove(`realm`),
      setPhase(`hidden`),
      C.removeAttribute(`data-place`),
      C.removeAttribute(`data-fly`),
      Object.assign(state, { phase: `off`, def: null, mod: null, tex: null, loaded: !1, result: null }),
      (api.active = !1),
      (api.world = 0),
      (o.state = `ride`),
      input.clear(),
      t > 0 && x(t, e);
  }
  byId(`p-play`).addEventListener(`click`, onPlay),
    byId(`p-back`).addEventListener(`click`, onLeave),
    byId(`p-again`).addEventListener(`click`, onAgain),
    byId(`p-done`).addEventListener(`click`, onLeave),
    byId(`p-leave`).addEventListener(`click`, (e) => {
      onLeave(), e.currentTarget.blur();
    }),
    (api.key = (e) => {
      if (!api.active || e.repeat) return !1;
      let t = e.code === `Enter` || e.code === `Space`;
      return e.code === `Escape`
        ? (onLeave(), !0)
        : t && state.phase === `card`
          ? (onPlay(), !0)
          : t && state.phase === `result` && state.t > 0.7
            ? (onAgain(), !0)
            : !1;
    });
  let qCover = new Quaternion(),
    qTarget = new Quaternion(),
    camMatrix = new Matrix4(),
    holeEuler = new Euler(0, 0, 0, `YXZ`),
    lerpPos = new Vector3(),
    rollQuat = new Quaternion(),
    rollAxis = new Vector3(0, 0, 1),
    frameEls = [`p-wall`, `p-frame`, `p-lip`, `p-shadow`];
  function setHoleTransform(e, t, n) {
    let r = state.hole,
      i = window.innerWidth,
      a = window.innerHeight,
      o = r.w * e,
      s = r.h * e;
    w.uHole.value.set((r.cx - o / 2) / i, 1 - (t + s / 2) / a, (r.cx + o / 2) / i, 1 - (t - s / 2) / a);
    for (let n of frameEls)
      byId(n).style.transform = `translate(0px, ${(t - r.cy).toFixed(2)}px) scale(${e.toFixed(4)})`;
    byId(`p-card`).style.opacity = state.covers ? `` : String(1 - smootherstep(0.72, 1, n));
  }
  function resetHoleTransform() {
    for (let e of frameEls) byId(e).style.transform = ``;
    byId(`p-card`).style.opacity = ``;
  }
  function blendCameraOpen(e, t) {
    let hallSignSlots = state.realm,
      i = hallSignSlots.pose,
      a = o.view.H,
      s = window.innerWidth,
      bike = Math.tan(i.vfov / 2),
      l = state.hole.h / 2 / bike,
      u = hallSignSlots.fit
        ? Math.min(a / 2 / bike, s / 2 / (bike * state.def.aspect))
        : Math.max(a / 2 / bike, s / 2 / (bike * state.def.aspect)),
      d = v(hallSignSlots.cam.fov),
      f = Math.exp(lerp(Math.log(l), Math.log(u), e)),
      p = lerp(state.hole.cy, a / 2, e);
    qCover.setFromEuler(holeEuler.set(i.pitch, -i.yaw, 0)),
      camMatrix.lookAt(hallSignSlots.cam.pos, hallSignSlots.cam.look, UP),
      qTarget.setFromRotationMatrix(camMatrix),
      hallSignSlots.cam.roll && qTarget.multiply(rollQuat.setFromAxisAngle(rollAxis, hallSignSlots.cam.roll)),
      n.position.copy(lerpPos.set(i.pos[0], i.pos[1], i.pos[2]).lerp(hallSignSlots.cam.pos, t)),
      n.quaternion.copy(qCover).slerp(qTarget, t),
      setProjection(Math.exp(lerp(Math.log(f), Math.log(d), t)), p),
      (state.s = t),
      (state.covers = !hallSignSlots.fit),
      state.phase === `open` && setHoleTransform(f / l, p, e);
  }
  function setCameraOpen(e) {
    let t = state.realm,
      r = t.pose,
      i = o.view.H;
    qCover.setFromEuler(holeEuler.set(r.pitch, -r.yaw, 0));
    let a = state.hole.h / 2 / Math.tan(r.vfov / 2);
    if (((state.s = e), e <= 0)) {
      n.position.set(r.pos[0], r.pos[1], r.pos[2]),
        n.quaternion.copy(qCover),
        setProjection(a, state.hole.cy),
        t.frame && state.phase === `open` && setHoleTransform(1, state.hole.cy, 0);
      return;
    }
    camMatrix.lookAt(t.cam.pos, t.cam.look, UP),
      qTarget.setFromRotationMatrix(camMatrix),
      t.cam.roll && qTarget.multiply(rollQuat.setFromAxisAngle(rollAxis, t.cam.roll)),
      n.position.copy(lerpPos.set(r.pos[0], r.pos[1], r.pos[2]).lerp(t.cam.pos, e)),
      n.quaternion.copy(qCover).slerp(qTarget, e);
    let s = v(t.cam.fov),
      c = Math.exp(lerp(Math.log(a), Math.log(s), e)),
      l = lerp(state.hole.cy, i / 2, e);
    setProjection(c, l),
      t.frame &&
        state.phase === `open` &&
        ((state.covers = state.hole.h * (s / a) >= i - 1 && state.hole.w * (s / a) >= window.innerWidth - 1),
        setHoleTransform(c / a, l, e));
  }
  return (
    (api.step = (e) => {
      state.t += e;
      let t = state.realm;
      if (state.phase === `cover`) {
        if ((b(e), (o.titleMix = state.coverT < 0 ? 0 : smootherstep(0, 0.6, state.t - state.coverT)), state.failed)) {
          h(`That painting would not open — try it again`, 3600), (state.earned = 0), closeRealm();
          return;
        }
        state.loaded && o.titleMix >= 1 && state.t > 0.8 && (buildRealm(), (state.phase = `card`), (state.t = 0));
      } else if (state.phase === `card`) (o.titleMix = 1), t.update(e, input, !1, 0), setCameraOpen(0);
      else if (state.phase === `open`) {
        (o.titleMix = 1 - smootherstep(0.25, 1.65, state.t)),
          t.update(e, input, !1, smootherstep(1, t.frame === `then` ? (t.leave ? 4.4 : 3.6) : 2.8, state.t));
        let n = t.frame === `then`,
          r = t.leave || [2.5, 4.4];
        n ? blendCameraOpen(smootherstep(0.3, 1.9, state.t), smootherstep(r[0], r[1], state.t)) : setCameraOpen(smootherstep(1, 3.4, state.t)),
          state.t >= (n ? r[1] : 3.4) && ((state.phase = `play`), (state.t = 0), setPhase(`play`), input.clear());
      } else if (state.phase === `play`) {
        o.titleMix = 0;
        let n = t.update(e, input, !0, 1);
        setCameraOpen(1), n && showResult(n);
      } else
        state.phase === `result`
          ? ((o.titleMix = 0), t.update(e, input, !1, 1), setCameraOpen(1))
          : state.phase === `close`
            ? ((o.titleMix = Math.max(state.mix0, smootherstep(0, 0.45, state.t))),
              t && (t.update(e, input, !1, 1), setCameraOpen(state.s)),
              state.t >= 0.55 && (exitRealm(), (state.phase = `uncover`), (state.t = 0), setPhase(`leaving`), b(e)))
            : state.phase === `uncover` && (b(e), (o.titleMix = 1 - smootherstep(0.1, 0.8, state.t)), state.t >= 0.85 && closeRealm());
    }),
    (api.frames = frames),
    (api.begin = (e) => {
      let t = findLevel(e);
      t && openRealm(t, null);
    }),
    (api.state = state),
    api
  );
}

export { createPortal };
