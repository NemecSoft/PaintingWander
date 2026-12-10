/**
 * main —— 入口。所有东西在这里被造出来、串起来、然后开转。
 *
 * 顺序不能乱：
 *   1. 建 renderer 和 canvas（#gl），按 env 定分辨率
 *   2. 装载画作与天空贴图
 *   3. 造世界（城镇、天空、植被、地标）
 *   4. 造骑手与自行车，接上输入
 *   5. 接上 UI（HUD / 小地图 / 排行榜 / 对话）
 *   6. 进主循环：每帧 update(dt) → render
 *
 * 主循环里 dt 有上限（防止切回标签页时一帧跳几秒，把物理弹飞）。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 21590–22785 行（已把 three 的压缩名还原）。
 */


import { ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, PerspectiveCamera, Scene, Vector3, Vector4, WebGLRenderer } from "../vendor/three.module.js";
import { angleDiff, clamp, damp, lerp, smootherstep, smoothstep } from "./lib/mathx.js";
import { warpX, warpZ } from "./lib/warp.js";
import { worldConstants, wsUrl, worldLayout, paintingFov, heightAt, multiplayerDisabled, TextureLoader, RAD2DEG } from "./world/kitlib.js";
import { createAudio } from "./audio/synth.js";
import { env } from "./boot/env.js";
import { landmarkTypes, collectNearby } from "./game/landmarks.js";
import { createPortal } from "./game/portal.js";
import { createTalk } from "./game/talk.js";
import { buildCypress, createSharedUniforms, Composer, buildSky, buildRidgeHills, applyStyle } from "./lib/core.js";
import { currentPainting, paintingTextureUrl, applyPaintingToDocument, buildPaintingPicker } from "./paintings/index.js";
import { createBoard } from "./net/leaderboard.js";
import { createChat, createPresence } from "./net/presence.js";
import { buildFogMaterial, buildBrushMaterial } from "./render/brushMaterial.js";
import { CameraRig } from "./render/camera.js";
import { buildBike } from "./ride/bike.js";
import { createInput } from "./ride/input.js";
import { HYPER_MAX, Bike, CRUISE_SPEED } from "./ride/physics.js";
import { createGlowMaterial } from "./shaders/brush.js";
import { createBeaconMarkers, createPresence as Rc } from "./ui/guide.js";
import { createMapUI } from "./ui/map.js";
import { note } from "./util/misc.js";
import { ChunkManager } from "./world/chunk.js";
import { createFoliage } from "./world/foliage.js";
import { createSky } from "./world/sky.js";

var params = new URLSearchParams(location.search),
  byId = (e) => document.getElementById(e),
  baseUrl = `/`;

function showFatal(e) {
  let t = byId(`fatal`);
  (t.textContent = e), t.classList.remove(`hidden`), byId(`loading`).classList.add(`done`);
}

// 画作包：先摆好首页的选画按钮，再把标题/副标题/资源说明按当前画作写进页面。
// 模块脚本是 defer 执行的，到这里 DOM 已经齐了。
buildPaintingPicker(byId(`painting-picker`));
applyPaintingToDocument();

var glCanvas = byId(`gl`),
  renderer;

try {
  renderer = new WebGLRenderer({
    canvas: glCanvas,
    antialias: !1,
    alpha: !1,
    depth: !1,
    stencil: !1,
    powerPreference: `high-performance`,
  });
} catch (e) {
  throw (showFatal(`This painting needs WebGL 2 — your browser could not start it.`), e);
}

(renderer.outputColorSpace = LinearSRGBColorSpace), (renderer.autoClear = !1), renderer.setClearColor(0, 1);

var sharedUniforms = createSharedUniforms(),
  scene = new Scene(),
  camera = new PerspectiveCamera(60, 1, 0.25, 2600);

// 风格管理器：?style=cel（赛璐璐）| ink1（彩墨写意）| ink2（卷轴淡墨）| ink3（千里江山青绿）| 缺省=原作。
// applyStyle 通过单例 STYLE 一次设置 uStyle/uCel/uInk/uInkMode 与全部风格参数（三套水墨调色板），
// 所有材质、合成器、glow 共享同一引用 → 全场同步，不再有脱钩副本。
applyStyle(params.get(`style`));

camera.rotation.order = `YXZ`;

var sky = buildSky(sharedUniforms);

scene.add(sky.mesh);

var hills = buildRidgeHills(sharedUniforms);

scene.add(hills.group), sharedUniforms.uMoonDir.value.copy(sky.moonDir);

var composer = new Composer(renderer),
  textureLoader = new TextureLoader(),
  loadTexture = (e, { mips: t = !0 } = {}) =>
    new Promise((r, i) => {
      textureLoader.load(
        // data:/blob: 是画作包运行时生成的示例贴图，不能再拼上 baseUrl
        /^(data:|blob:)/.test(e) ? e : baseUrl + e,
        (e) => {
          (e.colorSpace = ``),
            (e.wrapS = e.wrapT = ClampToEdgeWrapping),
            (e.generateMipmaps = t),
            (e.minFilter = t ? LinearMipmapLinearFilter : LinearFilter),
            (e.magFilter = LinearFilter),
            (e.anisotropy = t ? renderer.capabilities.getMaxAnisotropy() : 1),
            r(e);
        },
        void 0,
        () => i(Error(`could not load ${e}`)),
      );
    }),
  paintingTex,
  skyTex,
  flowTex,
  cypressTex,
  fillTex;

try {
  [paintingTex, skyTex, flowTex, cypressTex, fillTex] = await Promise.all([
    loadTexture(paintingTextureUrl(currentPainting, env.small)),
    loadTexture(env.small ? `sky-s.webp` : `sky.webp`),
    loadTexture(`flow.png`, { mips: !1 }),
    loadTexture(`cypress.png`),
    loadTexture(`fill.png`),
  ]);
} catch (e) {
  throw (showFatal(`The canvas could not be loaded. Check your connection and reload.`), e);
}

sky.setCanvas(skyTex, flowTex, fillTex), (sharedUniforms.tCanvas.value = paintingTex), (composer.composite.uniforms.tPainting.value = paintingTex);

var cypressMesh = buildCypress(sharedUniforms, paintingTex, cypressTex);

scene.add(cypressMesh);

var paintMat = buildBrushMaterial(sharedUniforms),
  paintMatDynamic = buildBrushMaterial(sharedUniforms, { dynamic: !0 }),
  glowMat = createGlowMaterial(sharedUniforms),
  walkerMat = buildBrushMaterial(sharedUniforms, { walker: !0 }),
  chunks = new ChunkManager(scene, paintMat, glowMat, walkerMat);

composer.depthMaterial = env.touch ? null : buildFogMaterial(sharedUniforms);

var bike = new Bike(),
  bikeMesh = buildBike(sharedUniforms, paintMatDynamic, glowMat);

scene.add(bikeMesh.root);

var portal = null,
  presence = createPresence({
    scene: scene,
    shared: sharedUniforms,
    glowMat: glowMat,
    paintMat: buildBrushMaterial(sharedUniforms, { dynamic: !0 }),
    url: wsUrl,
    models: env.touch ? 5 : 8,
    groundAt: (e, t) => bike.groundAt(e, t),
    lampAt: (e, t, n) => chunks.nearestLamp(e, t, n),
    status: () => ({ theater: game.theater, carried: score.points, world: portal ? portal.world : 0 }),
    onLost: (e, t) => {
      (score.points = Math.max(0, score.points - e)),
        guide.burst(bike.wx, bike.y + 1.1, bike.wz, 16),
        toast(`${colorName(t, !0)} rider knocked ${e.toLocaleString()} loose — grab them back!`, 3800),
        note(`knocked_loose`, { n: e });
    },
    onKnocked: (e, t) => {
      (fx.cheerT = 1.2),
        toast(`You knocked ${e.toLocaleString()} loose from ${colorName(t).toLowerCase()} rider — grab them!`, 3400),
        note(`knock`, { n: e });
    },
    onBump: (e, t) => {
      (fx.grabT = 0.45),
        (fx.grabSide = e),
        (cameraRig.shake = Math.max(cameraRig.shake, 0.5)),
        audio.bump(9),
        guide.burst(t.x, t.y, t.z, 9);
    },
    onBumped: (e) => {
      (bike.bail = Math.max(bike.bail, 0.8)),
        (bike.speed *= 0.75),
        (bike.heading -= e * 0.16),
        (cameraRig.shake = Math.max(cameraRig.shake, 0.85)),
        audio.bail(),
        guide.burst(bike.wx, bike.y + 1, bike.wz, 12);
    },
    onSaid: (e, t, n, r) => {
      chat.heard(r ? selfId : e, t, n, r), r || audio.jump();
    },
    onUnsaid: () => toast(`That line was not passed on`, 2600),
    onGot: (e, t) => {
      score.points += e;
      let n = byId(`stars`);
      n.classList.add(`on`, `bump`),
        setTimeout(() => n.classList.remove(`bump`), 160),
        audio.orb(++score.streak),
        (score.streakT = 3.4),
        t && guide.burst(t.x, t.y, t.z, 7);
    },
  }),
  selfId = -1,
  chat = createChat({
    box: byId(`chat`),
    layer: byId(`bubbles`),
    camera: camera,
    shared: sharedUniforms,
    where: (e, t) =>
      e === selfId ? t.set(bike.wx, bike.y + 2.25, bike.wz) : typeof e == `string` ? talk.where(e, t) : presence.where(e, t),
    send: (e) => {
      (game.joined = !0), presence.say(e) ? note(`chat`) : toast(`The other riders cannot be reached just now`, 2600);
    },
    onOpen: (e) => {
      if ((byId(`hud`).classList.toggle(`chatting`, e), !e)) talk.leave();
      else {
        input.clear();
        for (let e of document.querySelectorAll(`#hint kbd.down`)) e.classList.remove(`down`);
      }
    },
    onMute: () => toast(`You will not hear that rider again this ride`, 3e3),
  }),
  sights = [],
  tmpVec = new Vector3(),
  compassDirs = [`north`, `north-east`, `east`, `south-east`, `south`, `south-west`, `west`, `north-west`],
  talk = createTalk({
    world: chunks,
    time: () => game.time,
    quiet: () => audio.muted,
    town: () => {
      (sights.length = 0), collectNearby(bike.gx, bike.gz, 5, sights);
      for (let e of sights) e._m = Math.hypot(e.wx - bike.wx, e.wz - bike.wz);
      return {
        sights: sights.sort((e, t) => e._m - t._m)
          .slice(0, 5)
          .map((e) => ({
            name: e.name,
            type: e.type,
            m: Math.round(e._m),
            way: compassDirs[Math.round(Math.atan2(e.wx - bike.wx, -(e.wz - bike.wz)) / (Math.PI / 4) + 8) % 8],
          })),
        going: guide.target ? guide.target.name : ``,
        carried: Math.round(score.points),
        others: Math.max(0, presence.count - 1),
      };
    },
    show: (e, t, n = {}) => chat.heard(e, 42, t, !1, { ...n, plain: !0 }),
    onNear: (e) => {
      byId(`talk-tip`).classList.toggle(`on`, !1), e && (byId(`talk-who`).textContent = `talk to ${e}`);
    },
    onError: (e) => toast(e, 3e3),
    onUnheard: () => toast(`Sound is off — press M to hear the townsfolk`, 4200),
    seen: (e, t, n) => {
      let r = e - camera.position.x,
        i = n - camera.position.z;
      return (
        tmpVec.set(e, t + sharedUniforms.uBend.value * (r * r + i * i), n).project(camera),
        tmpVec.z > -1 && tmpVec.z < 1 && Math.abs(tmpVec.x) < 0.86 && tmpVec.y > -0.9 && tmpVec.y < 0.8
      );
    },
  });

{
  (byId(`btn-chat`).style.display = `none`), document.querySelector(`#hint [data-code="Enter"]`)?.remove();
  let e = document.querySelector(`#hint [data-code="KeyR"]`);
  e && (e.classList.add(`blank`), delete e.dataset.code);
}

function colorName(e) {
  for (let [t, n] of [
    [15, `A red`],
    [40, `An orange`],
    [65, `A yellow`],
    [150, `A green`],
    [190, `A teal`],
    [250, `A blue`],
    [290, `A violet`],
    [335, `A pink`],
    [360, `A red`],
  ])
    if (e < t) return n;
  return `A red`;
}

var cameraRig = new CameraRig(),
  input = createInput(glCanvas),
  guide = createFoliage(glowMat);

scene.add(guide.mesh);

var audio = createAudio(),
  glowGroup = createBeaconMarkers(paintMatDynamic);

scene.add(glowGroup.group);

var courses = createSky(sharedUniforms);

scene.add(courses.group);

var mapUI = createMapUI(byId(`map`), {
    onPick: (e) => chooseLandmark(e),
    onNext: () => {
      let e = mapUI.cycle(guide);
      e && chooseLandmark(e);
    },
  }),
  game = {
    state: `title`,
    doneT: 0,
    time: 0,
    diveT: 0,
    rideT: 0,
    titleMix: 1,
    alive: 0,
    reveal: 0,
    quality: clamp(parseFloat(params.get(`q`) || `1`), 0.4, 2),
    view: { W: 1, H: 1, hole: { cx: 0, cy: 0, w: 1, h: 1 } },
    loading: !0,
  },
  titleCam = { pos: new Vector3(worldLayout.camWorld.x, worldLayout.camY, worldLayout.camWorld.z), yaw: 0, pitch: paintingFov.pitch };

cypressMesh.position.copy(titleCam.pos), (cypressMesh.rotation.order = `YXZ`), cypressMesh.rotation.set(titleCam.pitch, titleCam.yaw, 0);

var forwardVec = new Vector3(0, Math.sin(paintingFov.pitch), -Math.cos(paintingFov.pitch)),
  diveStart = { gx: worldLayout.church.gx, gz: worldLayout.church.gz - 60 };

function layout() {
  let e = window.innerWidth,
    t = window.innerHeight;
  (game.view.W = e), (game.view.H = t);
  let n = Math.sqrt((env.touch ? 17e5 : 33e5) / (e * t)),
    r = Math.min(window.devicePixelRatio || 1, n, 2) * game.quality;
  renderer.setPixelRatio(r), renderer.setSize(e, t, !1), composer.setSize(e * r, t * r);
  let i = clamp(t * 0.2, 128, 190),
    a = Math.min(t * 0.95 - i, t * 0.78),
    o = a * paintingFov.aspect;
  o > e * 0.86 && ((o = e * 0.86), (a = o / paintingFov.aspect));
  let s = clamp(o * 0.034, 10, 34);
  (a -= 2 * s), (o = a * paintingFov.aspect);
  let c = a + 2 * s + i,
    l = Math.max(t * 0.03, (t - c) / 2),
    u = e / 2,
    d = l + s + a / 2;
  (game.view.hole = { cx: u, cy: d, w: o, h: a, b: s }),
    composer.composite.uniforms.uHole.value.set(
      (u - o / 2) / e,
      1 - (d + a / 2) / t,
      (u + o / 2) / e,
      1 - (d - a / 2) / t,
    );
  let f = (e) => `${e.toFixed(1)}px`,
    p = { l: u - o / 2 - s, t: d - a / 2 - s, w: o + 2 * s, h: a + 2 * s },
    m = byId(`frame`),
    h = byId(`frame-shadow`),
    g = byId(`frame-lip`),
    _ = byId(`wall`),
    v = byId(`plaque`);
  for (let e of [m, h])
    (e.style.left = f(p.l)), (e.style.top = f(p.t)), (e.style.width = f(p.w)), (e.style.height = f(p.h));
  (m.style.borderWidth = f(s)),
    (g.style.left = f(u - o / 2)),
    (g.style.top = f(d - a / 2)),
    (g.style.width = f(o)),
    (g.style.height = f(a)),
    (_.style.transformOrigin = `${f(u)} ${f(d)}`);
  let y = p.l + p.w,
    b = p.t + p.h;
  (_.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${f(p.l)} ${f(p.t)}, ${f(p.l)} ${f(b)}, ${f(y)} ${f(b)}, ${f(y)} ${f(p.t)}, ${f(p.l)} ${f(p.t)})`),
    (v.style.top = f(b + clamp(t * 0.026, 12, 28)));
}

function setProjection(e, t) {
  let { W: n, H: r } = game.view,
    i = 2 * Math.max(t, r - t);
  (camera.fov = (2 * Math.atan(i / 2 / e)) / RAD2DEG),
    (camera.aspect = n / i),
    Math.abs(i - r) < 0.5 ? camera.clearViewOffset() : camera.setViewOffset(n, i, 0, i / 2 - t, n, r),
    camera.updateProjectionMatrix();
}

var titleFocal = () => game.view.hole.h / 2 / paintingFov.tanV,
  focalLength = (e) => game.view.H / 2 / Math.tan((e * RAD2DEG) / 2);

window.addEventListener(`resize`, layout), layout();

var revealDelay = 0.15,
  revealDuration = 8.2,
  joinTime = 12,
  joinDist = 45;

function startDive() {
  if (game.state !== `title` || game.loading) return;
  (game.state = `dive`), (game.diveT = 0), (game.joined = !1);
  let e = byId(`gallery`);
  e.classList.add(`leaving`),
    clearTimeout(galleryTimer),
    (galleryTimer = setTimeout(() => {
      (game.state === `dive` || game.state === `ride`) && e.classList.add(`gone`);
    }, 2100)),
    bike.reset(),
    (bike.auto = !0),
    (bike.autoSpeed = 0),
    cameraRig.snap(bike),
    input.clear(),
    audio.start(),
    board.start(),
    note(`ride_start`, { device: env.small ? `phone` : env.touch ? `tablet` : `desktop` }),
    resetScore(),
    guide.reset(),
    guide.start({ gx: bike.gx, gz: startGz, heading: bike.heading }),
    (byId(`guide-label`).textContent = guide.target.name);
}

var diveScale = 2.1,
  diveCam = { top: new Vector3(), far: !0, speed: 0, stage: 0 },
  galleryTimer = 0;

function toGallery() {
  if (game.state === `ride` || game.state === `done` || game.state === `dive`) {
    if (
      (board.close(),
      hideFinish(),
      game.theater && setTheater(!1),
      byId(`hud`).classList.add(`hidden`),
      clearTimeout(galleryTimer),
      game.state === `dive`)
    )
      diveCam.top.copy(titleCam.pos), (diveCam.far = !1), (diveCam.speed = 0);
    else {
      let e = bike.gx,
        t = bike.gz + 62;
      diveCam.top.set(warpX(e, t), Math.max(heightAt(e, t) + 20, bike.y + 26), warpZ(e, t)),
        (diveCam.far = !0),
        (diveCam.speed = Math.min(bike.speed, CRUISE_SPEED)),
        (game.diveT = 8.35);
    }
    (diveCam.stage = 0), (bike.auto = !0), input.clear(), (game.state = `rise`);
  }
}

function toTitle() {
  (game.state = `title`),
    (game.titleMix = 1),
    (game.alive = 0),
    (game.reveal = 0),
    byId(`gallery`).classList.remove(`gone`, `leaving`),
    bike.reset(),
    (bike.auto = !0),
    (bike.autoSpeed = 0),
    input.clear(),
    guide.reset(),
    resetScore();
}

function showFinish() {
  (fx.finishT = 14),
    (fx.briefT = 0),
    byId(`brief`).classList.remove(`on`),
    (byId(`finish-score`).textContent = score.banked.toLocaleString()),
    byId(`finish`).classList.add(`on`);
}

function hideFinish() {
  (fx.finishT = 0),
    byId(`finish`).classList.remove(`on`),
    document.activeElement && document.activeElement !== document.body && document.activeElement.blur();
}

function finishRide() {
  game.state === `ride` &&
    (note(`ride_finish`, { score: Math.round(score.banked), minutes: Math.round(game.rideT / 6) / 10 }),
    (game.state = `done`),
    (game.doneT = 0),
    (bike.auto = !0),
    (bike.autoSpeed = 0),
    input.clear(),
    hideFinish(),
    byId(`hud`).classList.add(`hidden`),
    audio.arrive(),
    board.show(`finish`, score.banked));
}

function resumeRide() {
  board.close(),
    game.state === `done` &&
      ((game.state = `ride`),
      (bike.auto = !1),
      input.clear(),
      (input.lookYaw = doneCam.lookYaw),
      (input.lookPitch = doneCam.lookPitch),
      (input.lastLook = -10),
      byId(`hud`).classList.remove(`hidden`));
}

byId(`finish-yes`).addEventListener(`click`, finishRide),
  byId(`finish-no`).addEventListener(`click`, hideFinish),
  byId(`open-board`).addEventListener(`click`, () => board.show(`view`)),
  byId(`enter`).addEventListener(`click`, startDive),
  glCanvas.addEventListener(`click`, () => {
    game.state === `title` && startDive();
  }),
  byId(`btn-gallery`).addEventListener(`click`, toGallery),
  window.addEventListener(`keydown`, (e) => {
    game.state === `realm`
      ? portal && portal.key(e) && e.preventDefault()
      : board.open
        ? e.code === `Escape` && (game.state === `done` ? resumeRide() : board.close())
        : (e.code === `Enter` && game.state === `title`
            ? startDive()
            : e.code === `Enter` && game.state === `ride` && fx.finishT > 0 && finishRide(),
          e.code === `Escape` && (game.state === `ride` && fx.finishT > 0 ? hideFinish() : toGallery()));
  });

var toastTimer = 0;

function toast(e, t = 4200, n = !1) {
  if (game.theater && !n) return;
  let r = byId(`toast`);
  (r.textContent = e),
    r.classList.add(`on`),
    clearTimeout(toastTimer),
    (toastTimer = setTimeout(() => r.classList.remove(`on`), t));
}

var score = {
    points: 0,
    shown: 0,
    banked: 0,
    bankShown: 0,
    caught: 0,
    streak: 0,
    streakT: 0,
    mult: 1,
    strayToast: !1,
    meter: 0,
    skyGain: 1,
  },
  fx = { cheerT: 0, grabT: 0, grabSide: 0, look: 0, trickT: 0, briefT: 0, finishT: 0, hints: {} },
  hudCache = { fill: ``, mult: 0, dist: ``, hl: `` };

function resetScore() {
  Object.assign(score, {
    points: 0,
    shown: 0,
    banked: 0,
    bankShown: 0,
    caught: 0,
    streak: 0,
    streakT: 0,
    mult: 1,
    meter: 0,
  }),
    (byId(`star-count`).textContent = `0`),
    (byId(`bank-count`).textContent = `0`),
    (hudCache.mult = 0);
  for (let e of [`stars`, `mult`, `guide`, `bank`, `hyper`, `trick`, `brief`, `finish`])
    byId(e).classList.remove(`on`, `live`);
  (fx.finishT = 0), syncSkyGain();
}

function syncSkyGain() {
  let e = Math.min(score.caught, 160);
  (score.skyGain = 1 + e * 0.0045), (sharedUniforms.uGlow.value = 1 + e * 0.002);
}

function addPoints(e) {
  score.points += Math.round(e * (bike.hyper > 0 ? 2 : 1));
  let t = byId(`stars`);
  t.classList.add(`on`, `bump`), setTimeout(() => t.classList.remove(`bump`), 160);
}

function addMeter(e) {
  bike.hyper <= 0 && (score.meter = Math.min(1, score.meter + e));
}

function showTrick(e, t, n = ``) {
  let r = byId(`trick`);
  (byId(`trick-name`).textContent = e),
    (byId(`trick-points`).textContent = t),
    (r.className = `on ${n}`),
    (fx.trickT = n === `live` ? 0.25 : 2.6);
}

function showHint(e, t, n) {
  fx.hints[e] || ((fx.hints[e] = !0), toast(t, n));
}

function deliver(e, t) {
  let n = score.points;
  (score.banked += n + t),
    (score.points = 0),
    byId(`bank`).classList.add(`on`),
    audio.deliver(),
    (fx.cheerT = 1.8),
    leaderboard.report(score.banked);
  let r = e.home ? `the steeple of the Starry Night` : `the steeple of ${e.name}`;
  toast(
    n > 0
      ? `${n.toLocaleString()} delivered to ${r}${t ? `  +${t}` : ``}`
      : `${r[0].toUpperCase()}${r.slice(1)}${t ? `  +${t}` : ``}`,
    5600,
  );
}

function syncSoundButton() {
  byId(`btn-sound`).classList.toggle(`off`, audio.muted);
}

byId(`btn-sound`).addEventListener(`click`, () => {
  audio.toggle(), syncSoundButton();
}),
  window.addEventListener(`keydown`, (e) => {
    e.code === `KeyM` && (audio.toggle(), syncSoundButton());
  }),
  window.addEventListener(`keydown`, (e) => {
    e.code === `Enter` &&
      !e.repeat &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      game.state === `ride` &&
      fx.finishT <= 0 &&
      !board.open &&
      e.preventDefault();
  }),
  byId(`btn-chat`).addEventListener(`pointerdown`, (e) => e.preventDefault()),
  window.addEventListener(`keydown`, (e) => {
    e.code !== `KeyR` || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.preventDefault();
  }),
  byId(`talk-tip`).addEventListener(`pointerdown`, (e) => e.preventDefault()),
  byId(`talk-tip`).addEventListener(`click`, () => void 0),
  byId(`btn-chat`).addEventListener(`click`, () => {
    chat.open && chat.show(!1);
  });

{
  let e = {
      ArrowUp: `KeyW`,
      ArrowLeft: `KeyA`,
      ArrowDown: `KeyS`,
      ArrowRight: `KeyD`,
      ShiftLeft: `KeyE`,
      ShiftRight: `KeyE`,
    },
    t = new Map();
  for (let e of document.querySelectorAll(`#hint [data-code]`)) t.set(e.dataset.code, e);
  let n = (n, r) => {
    if (r && chat.open) return;
    let i = t.get(e[n.code] || n.code);
    i && i.classList.toggle(`down`, r);
  };
  window.addEventListener(`keydown`, (e) => {
    n(e, !0),
      e.code !== `KeyH` ||
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        game.state !== `ride` ||
        (clearTimeout(hintTimer), byId(`hint`).classList.toggle(`faded`));
  }),
    window.addEventListener(`keyup`, (e) => n(e, !1)),
    window.addEventListener(`blur`, () => {
      for (let e of t.values()) e.classList.remove(`down`);
    });
}

syncSoundButton();

var startGz = 10,
  leapTimes = [],
  flapCount = 0;

function grantWings() {
  if (game.state !== `ride` || bike.wings || bike.walking) return;
  let e = performance.now();
  for (leapTimes.push(e); leapTimes.length && e - leapTimes[0] > 1100; ) leapTimes.shift();
  leapTimes.length >= 3 &&
    ((leapTimes.length = 0),
    (bike.wings = !0),
    bike.takeOff(11),
    audio.wings(),
    note(`wings`),
    toast(`Wings!  Hold SPACE to fly`, 5200));
}

window.addEventListener(`keydown`, (e) => {
  e.code === `Space` && !e.repeat && grantWings();
}),
  byId(`pad-jump`).addEventListener(`pointerdown`, () => grantWings()),
  (input.onLeap = () => {
    game.state === `title` && !board.open ? startDive() : grantWings();
  });

var controllerShown = !1;

function noteController() {
  controllerShown ||
    game.state !== `ride` ||
    ((controllerShown = !0),
    note(`controller`),
    toast(`Controller — A leap (×3 fly) · RT pedal · LT brake · X tricks · B walk · Y theater`, 6500, !0));
}

window.addEventListener(`gamepadconnected`, () => noteController());

var guideVec = new Vector3(),
  walkToastShown = !1;

function toggleWalk() {
  game.state !== `ride` ||
    board.open ||
    fx.finishT > 0 ||
    (bike.setWalking(!bike.walking) &&
      (byId(`btn-walk`).classList.toggle(`on`, bike.walking),
      bike.walking &&
        !walkToastShown &&
        ((walkToastShown = !0),
        note(`on_foot`),
        toast(
          env.touch
            ? `On foot — the same button to ride again`
            : `On foot — E runs · leap at a wall and hold W to climb it · F to ride again`,
          4600,
        ))));
}

window.addEventListener(`keydown`, (e) => {
  e.code !== `KeyF` || e.repeat || e.metaKey || e.ctrlKey || e.altKey || toggleWalk();
}),
  byId(`btn-walk`).addEventListener(`click`, (e) => {
    toggleWalk(), e.currentTarget.blur();
  });

var peekTimer = 0;

function setTheater(e) {
  (game.theater = e),
    byId(`hud`).classList.toggle(`theater`, e),
    byId(`btn-theater`).classList.toggle(`on`, e),
    (guide.mesh.visible = glowGroup.group.visible = courses.group.visible = !e),
    e
      ? (hideFinish(),
        (fx.briefT = 0),
        byId(`brief`).classList.remove(`on`),
        note(`theater`),
        toast(
          env.touch
            ? `Theater mode — tap the moon to bring the game back`
            : `Theater mode — T to bring the game back`,
          3200,
          !0,
        ))
      : byId(`toast`).classList.remove(`on`);
}

function toggleTheater() {
  game.state === `ride` && !board.open && setTheater(!game.theater);
}

window.addEventListener(`keydown`, (e) => {
  e.code !== `KeyT` || e.repeat || e.metaKey || e.ctrlKey || e.altKey || board.open || toggleTheater();
}),
  byId(`btn-theater`).addEventListener(`click`, (e) => {
    toggleTheater(), e.currentTarget.blur();
  }),
  window.addEventListener(`mousemove`, () => {
    game.theater &&
      (byId(`hud`).classList.add(`peek`),
      clearTimeout(peekTimer),
      (peekTimer = setTimeout(() => byId(`hud`).classList.remove(`peek`), 2200)));
  });

var landmarkName = (e) => (e.type === `steeple` && !e.home ? `the steeple of ${e.name}` : e.name);

function chooseLandmark(e) {
  game.state === `ride` &&
    guide.choose(e, bike) &&
    ((byId(`guide-label`).textContent = e.name), toast(`To ${landmarkName(e)} — follow the orbs`, 3400), audio.jump());
}

window.addEventListener(`keydown`, (e) => {
  if (e.code !== `Tab` || board.open || (e.preventDefault(), game.state !== `ride` || e.repeat)) return;
  let t = mapUI.cycle(guide);
  t && chooseLandmark(t);
});

function updateGuide(e) {
  let t = game.state === `ride` && !game.theater,
    n = guide.update(e, game.time, bike, t);
  if (n.orbs) {
    for (let e = 0; e < n.orbs; e++)
      score.streak++,
        (score.mult = Math.min(5, 1 + Math.floor(score.streak / 6))),
        addPoints(10 * score.mult),
        audio.orb(score.streak),
        score.streak % 12 == 0 && (fx.cheerT = 0.9);
    (score.caught += n.orbs), (score.streakT = 3.4), addMeter(0.014 * n.orbs), (fx.grabT = 0.2), (fx.grabSide = n.side), syncSkyGain();
  }
  if (
    (n.strays &&
      (addPoints(50 * score.mult * n.strays),
      (score.caught += 3 * n.strays),
      (score.streak += 2),
      (score.streakT = 3.4),
      addMeter(0.07 * n.strays),
      audio.star(),
      syncSkyGain(),
      score.strayToast || ((score.strayToast = !0), toast(`A stray star from the rooftops  +50`))),
    n.prisms &&
      (addPoints(150 * score.mult * n.prisms),
      (score.caught += 5 * n.prisms),
      (score.streakT = 3.4),
      addMeter(0.16 * n.prisms),
      audio.prism(),
      (fx.cheerT = 0.8),
      syncSkyGain(),
      n.prismAll
        ? (addPoints(400), toast(`${n.prismAll.name} — all three prisms  +400`, 4200))
        : toast(`A prism  +${150 * score.mult}`, 2400)),
    n.arrived)
  ) {
    let e = guide.target,
      t = e.seen ? 0 : e.type === `steeple` ? 500 * Math.min(guide.leg, 6) : 250;
    (score.caught += 12),
      syncSkyGain(),
      audio.arrive(),
      e.type === `steeple`
        ? deliver(e, t)
        : (t && addPoints(t), (fx.cheerT = 1.4), toast(t ? `${e.name}  +${t}` : e.name, 4600));
  }
  if (n.found) {
    let e = n.found;
    (score.caught += 4),
      syncSkyGain(),
      audio.star(),
      e.type === `steeple`
        ? deliver(e, 250)
        : (addPoints(150), e.type !== `cafe` && e.type !== `gallery` && toast(`${e.name} — found  +150`, 3600));
  }
  let r = courses.update(e, bike);
  if (
    (t && r.entered && (score.points > 0 && deliver(r.at, 0), score.banked > 0 && showFinish()),
    fx.finishT > 0 &&
      ((fx.finishT -= e), r.near && (fx.finishT = Math.max(fx.finishT, 1.5)), (fx.finishT <= 0 || !t) && hideFinish()),
    n.courseOrbs)
  ) {
    for (let e = 0; e < n.courseOrbs; e++)
      score.streak++, (score.mult = Math.min(5, 1 + Math.floor(score.streak / 6))), addPoints(25 * score.mult), audio.orb(score.streak);
    (score.caught += n.courseOrbs), (score.streakT = 3.4), addMeter(0.02 * n.courseOrbs), syncSkyGain();
  }
  if (n.course) {
    let e = (e) => (e === `cafe` ? `The Night Café` : e === `church` ? `The nave` : `The Gallery`);
    n.course.entered && n.course.fresh && !n.arrived
      ? toast(`${e(n.course.entered)} — interior course unlocked`, 3600)
      : n.course.cleared && (addPoints(300), audio.star(), toast(`${e(n.course.cleared)} cleared  +300`, 4200));
  }
  if (guide.arrivedFor > 4.2 && t) {
    guide.start(bike);
    let e = guide.target;
    (byId(`guide-label`).textContent = e.name), toast(`Next: ${landmarkName(e)} — carry your orbs there`);
  }
  if (bike.trick && game.theater) bike.trick.clean ? audio.trick(bike.trick.points) : audio.bail(), (bike.trick = null);
  else if (bike.trick) {
    let e = bike.trick;
    e.clean
      ? (addPoints(e.points),
        addMeter(e.points / 430 + 0.05 * e.combo),
        showTrick(
          e.names.join(` + `),
          `+${(e.points * (bike.hyper > 0 ? 2 : 1)).toLocaleString()}`,
          e.combo > 1 ? `combo` : ``,
        ),
        audio.trick(e.points),
        (fx.cheerT = 1.1))
      : (showTrick(e.names.length ? `${e.names.join(` + `)} — bailed` : `Bailed`, ``, `bail`), audio.bail()),
      (bike.trick = null);
  } else if (t && !bike.grounded && !bike.wings && bike.airTime > 0.3) {
    let e = bike.peek();
    e.length && showTrick(e.join(` + `), ``, `live`);
  }
  fx.trickT > 0 && ((fx.trickT -= e), fx.trickT <= 0 && byId(`trick`).classList.remove(`on`)),
    t &&
      score.meter >= 1 &&
      bike.hyper <= 0 &&
      bike.grounded &&
      !bike.hall &&
      !bike.walking &&
      ((score.meter = 0), (bike.hyper = HYPER_MAX), audio.hyper());
  {
    let n = byId(`hyper`),
      r = bike.hyper > 0;
    n.classList.toggle(`on`, t && (r || score.meter > 0.03)), n.classList.toggle(`live`, r);
    let i = `scaleX(${(r ? bike.hyper / HYPER_MAX : score.meter).toFixed(3)})`;
    i !== hudCache.fill && ((hudCache.fill = i), (byId(`hyper-fill`).style.transform = i)),
      r &&
        bike.grounded &&
        bike.speed > 6 &&
        Math.random() < e * 34 &&
        guide.emit(bike.wx - bike.fx * 0.75, bike.y + 0.12 + Math.random() * 0.3, bike.wz - bike.fz * 0.75, 1, 0.3);
  }
  if (
    ((fx.cheerT = Math.max(0, fx.cheerT - e)),
    (fx.grabT = Math.max(0, fx.grabT - e)),
    (fx.look = 0),
    t && guide.trail.length && guide.arrivedFor < 0)
  ) {
    let e = guide.trail[Math.min(guide.trail.length - 1, guide.progress + 1)],
      t = e.gx - bike.gx,
      n = e.gz - bike.gz;
    if (t * t + n * n < 2025) {
      let e = Math.atan2(n, t) - bike.heading;
      fx.look = Math.atan2(Math.sin(e), Math.cos(e));
    }
  }
  t &&
    bike.onRoof &&
    !bike.hall &&
    showHint(`roof`, `Tonight the rooftops are streets too — leap off them:  W/S flip · A/D spin · E style`, 6500),
    t &&
      fx.briefT > 0 &&
      ((fx.briefT -= e),
      (fx.briefT <= 0 || (fx.briefT < 6.5 && (input.jumpPressed || input.throttle > 0))) &&
        ((fx.briefT = 0), byId(`brief`).classList.remove(`on`))),
    score.streakT > 0 && ((score.streakT -= e), score.streakT <= 0 && ((score.streak = 0), (score.mult = 1)));
  let i = byId(`mult`);
  if (
    (i.classList.toggle(`on`, score.mult > 1),
    score.mult > 1 && score.mult !== hudCache.mult && ((hudCache.mult = score.mult), (i.textContent = `×${score.mult}`)),
    score.shown !== score.points)
  ) {
    let t = score.points - score.shown;
    (score.shown += t > 0 ? Math.ceil(t * Math.min(1, e * 9)) : Math.floor(t * Math.min(1, e * 5))),
      (byId(`star-count`).textContent = score.shown.toLocaleString());
  }
  score.bankShown !== score.banked &&
    ((score.bankShown += Math.ceil((score.banked - score.bankShown) * Math.min(1, e * 5))),
    (byId(`bank-count`).textContent = score.bankShown.toLocaleString()));
  let a = byId(`guide`);
  if ((a.classList.toggle(`on`, t && !!guide.target), t && guide.target)) {
    camera.getWorldDirection(guideVec);
    let e = guide.info.bearing - Math.atan2(guideVec.z, guideVec.x);
    (e = Math.atan2(Math.sin(e), Math.cos(e))),
      (byId(`guide-arrow`).style.transform = `rotate(${e.toFixed(3)}rad)`);
    let t = guide.arrivedFor >= 0 ? `reached` : `${Math.round(guide.info.dist)} m`;
    t !== hudCache.dist && ((hudCache.dist = t), (byId(`guide-dist`).textContent = t));
    let n = landmarkTypes[guide.target.type].color;
    n !== hudCache.hl && ((hudCache.hl = n), a.style.setProperty(`--hl`, n));
  }
  if (
    (mapUI.show(t),
    t && (camera.getWorldDirection(guideVec), mapUI.update(e, game.time, bike, guide, guideVec.x, guideVec.z, presence.dots)),
    glowGroup.update(guide.prisms, game.time),
    audio.update(bike, game.alive),
    bike.landed && audio.land(bike.landed),
    bike.bump && audio.bump(bike.bump),
    (bike.jumped || bike.launched) && audio.jump(),
    bike.flying && bike.climbing)
  ) {
    let e = Math.floor(bike.flap / (Math.PI * 2));
    e !== flapCount && ((flapCount = e), audio.flapSound());
  }
  bike.wingsFolded && audio.fold();
}

var riderCounts = { page: 0, riding: 0 };

function updateRiders() {
  let e = Math.max(riderCounts.page, riderCounts.riding);
  e &&
    (byId(`riders`).classList.add(`on`),
    (byId(`riders-count`).textContent = e.toLocaleString()),
    (byId(`riders-label`).textContent = e === 1 ? `rider in the painting` : `riders in the painting`));
}

presence.onCount = (e) => {
  (riderCounts.riding = e), updateRiders();
};

var leaderboard = Rc(({ count: e }) => {
    (riderCounts.page = e), updateRiders();
  }),
  board = createBoard({
    onAgain: () => toGallery(),
    onResume: () => resumeRide(),
    onTop: (e) => {
      byId(`riders-best`).textContent = e > 0 ? `top score ${e.toLocaleString()}` : ``;
    },
  }),
  gamepad = { steer: 0, throttle: 0, brake: 1, jump: 0, jumpPressed: !1, trick: 0, trickPressed: !1 },
  lookState = { lookYaw: 0, lookPitch: 0.05, zoom: 1, on: !1 },
  facingTarget = { x: 0, y: 0, z: 0 },
  doneCam = { lookYaw: 0, lookPitch: 0.1, zoom: 1.2 };

function townView(e) {
  bike.update(e, gamepad),
    bike.grounded && (bike.speed *= Math.exp(-7 * e)),
    syncBike(e),
    cameraRig.update(e, bike, input),
    camera.position.set(cameraRig.pos.x, cameraRig.pos.y, cameraRig.pos.z),
    camera.lookAt(cameraRig.target.x, cameraRig.target.y, cameraRig.target.z),
    setProjection(focalLength(cameraRig.fov), game.view.H / 2);
}

multiplayerDisabled &&
  (portal = createPortal({
    scene: scene,
    camera: camera,
    shared: sharedUniforms,
    post: composer,
    game: game,
    player: bike,
    bike: bikeMesh,
    chase: cameraRig,
    input: input,
    audio: audio,
    glowMat: glowMat,
    paintMat: paintMat,
    walkerMat: walkerMat,
    toast: toast,
    note: note,
    setProjection: setProjection,
    rideFocal: focalLength,
    layout: layout,
    townView: townView,
    award: (e, t) => {
      (score.points += e),
        byId(`stars`).classList.add(`on`),
        audio.star(),
        toast(`${e.toLocaleString()} orbs from ${t.title} — carry them to a steeple`, 5200, !0);
    },
  }));

var hintTimer = 0;

function startBrief() {
  if (
    (byId(`hud`).classList.remove(`hidden`),
    byId(`brief`).classList.add(`on`),
    (fx.briefT = 11),
    byId(`hint`).classList.remove(`faded`),
    input.pad && setTimeout(noteController, 1500),
    clearTimeout(hintTimer),
    (hintTimer = setTimeout(() => {
      byId(`hint`).classList.add(`faded`);
    }, 16e3)),
    env.touch)
  ) {
    let e = 0;
    try {
      e = Number(localStorage.getItem(`nightrider-stick-shown`)) || 0;
    } catch {}
    if (e < 3) {
      try {
        localStorage.setItem(`nightrider-stick-shown`, String(e + 1));
      } catch {}
      let t = byId(`stick-demo`);
      clearTimeout(stickTimer),
        (stickTimer = setTimeout(() => {
          game.state === `ride` &&
            (t.classList.add(`on`), (stickTimer = setTimeout(() => t.classList.remove(`on`), 7e3)));
        }, 900));
    }
  }
}

var stickTimer = 0,
  deltaVec = new Vector3(),
  camFrom = new Vector3(),
  aimVec = new Vector3(),
  rigPos = new Vector3(),
  lookFrom = new Vector3(),
  of = new Vector3(),
  lampVec = new Vector4();

function cubicBezier(e, t, n, r, i, a) {
  let o = 1 - a,
    s = o * o * o,
    c = 3 * o * o * a,
    l = 3 * o * a * a,
    u = a * a * a;
  return e.set(
    t.x * s + n.x * c + r.x * l + i.x * u,
    t.y * s + n.y * c + r.y * l + i.y * u,
    t.z * s + n.z * c + r.z * l + i.z * u,
  );
}

function syncBike(e = 0.016) {
  bikeMesh.root.position.set(bike.wx, bike.y, bike.wz),
    (bikeMesh.root.rotation.y = -bike.worldHeading),
    bikeMesh.pose({
      wheel: bike.wheel,
      crank: bike.crank,
      steer: bike.steer,
      lean: bike.lean,
      pitch: bike.pitch,
      bob: bike.bob,
      air: bike.grounded ? 0 : Math.min(4, bike.airTime * 3),
      speed: bike.speed,
      dt: e,
      wings: bike.wings,
      flying: bike.flying,
      climb: bike.climbing,
      flap: bike.flap,
      sprint: bike.sprinting,
      squash: bike.squash,
      hyper: bike.hyperK,
      spin: bike.spin,
      flip: bike.flip,
      whip: bike.whip,
      trickPose: bike.pose,
      bail: bike.bail > 0,
      look: fx.look,
      cheer: fx.cheerT > 0,
      grab: fx.grabT > 0 ? fx.grabSide : 0,
      walk: bike.walking,
      stride: bike.stride,
      park: bike.park,
      flipV: bike.flipV,
      spinV: bike.spinV,
      scramble: bike.scramble,
    }),
    (bikeMesh.shadow.position.y = bike.grounded ? 0.03 : -(bike.y - bike.groundAt(bike.gx, bike.gz)) + 0.03),
    bikeMesh.setLamp(chunks.nearestLamp(bike.gx, bike.gz, lampVec)),
    sharedUniforms.uHeadPos.value.set(bike.wx + bike.fx * 0.7, bike.y + 0.85, bike.wz + bike.fz * 0.7),
    sharedUniforms.uHeadDir.value.set(bike.fx, -0.16, bike.fz).normalize(),
    (sharedUniforms.uHeadPower.value = 2.4 * game.alive);
}

function frame(e) {
  (game.time += e), (sharedUniforms.uTime.value = game.time), input.update(game.time);
  let t = diveStart.gx,
    n = diveStart.gz,
    r = 0;
  if (game.state === `title`)
    camera.position.copy(titleCam.pos),
      camera.rotation.set(titleCam.pitch, titleCam.yaw, 0),
      setProjection(titleFocal(), game.view.hole.cy),
      bike.update(e, input),
      syncBike(e),
      guide.update(e, game.time, bike, !1);
  else if (game.state === `dive` || game.state === `rise`) {
    let i = game.state === `rise`;
    game.diveT += i ? -e * diveScale : e;
    let a = Math.max(game.diveT, 0);
    (game.titleMix = 1 - smootherstep(0, 1.4, a)), (game.alive = smootherstep(0.1, 2.4, a));
    let o = smootherstep(0, 1, (a - revealDelay) / revealDuration);
    (game.reveal = smootherstep(0.5, 4.6, a)),
      (r = worldConstants.bend * smoothstep(0.2, 0.95, o)),
      (bike.autoSpeed = i ? diveCam.speed : a > 2.2 ? CRUISE_SPEED * 0.9 : 0),
      bike.update(e, input),
      syncBike(e),
      updateGuide(e),
      cameraRig.update(e, bike, input);
    let s = i ? diveCam.top : titleCam.pos,
      l = rigPos.set(cameraRig.pos.x, cameraRig.pos.y, cameraRig.pos.z);
    of.set(cameraRig.target.x, cameraRig.target.y, cameraRig.target.z);
    let u = deltaVec.subVectors(l, of);
    (u.y = 0), u.normalize();
    let d = aimVec.copy(l).addScaledVector(u, 20);
    d.y += 8.5;
    let f = camFrom.set(s.x + 2.6, s.y - 2.2, s.z - 30);
    cubicBezier(camera.position, s, f, d, l, o), lookFrom.copy(s).addScaledVector(forwardVec, 300);
    let p = lookFrom.lerp(of, smootherstep(0.05, 0.92, o));
    camera.lookAt(p);
    let m = Math.log(titleFocal()),
      h = Math.log(focalLength(cameraRig.fov));
    setProjection(Math.exp(lerp(m, h, o)), lerp(game.view.hole.cy, game.view.H / 2, o));
    let g = i && diveCam.far;
    if (((t = g ? bike.gx : lerp(diveStart.gx, bike.gx, o)), (n = g ? bike.gz : lerp(diveStart.gz, bike.gz, o)), i)) {
      let e = byId(`gallery`);
      diveCam.stage === 0 && a < 1.95 * diveScale
        ? (e.classList.remove(`gone`), (diveCam.stage = 1))
        : diveCam.stage === 1 && (e.offsetWidth, e.classList.remove(`leaving`), (diveCam.stage = 2)),
        game.diveT <= 0 && toTitle();
    } else a >= 8.35 && ((game.state = `ride`), (game.rideT = 0), (bike.auto = !1), startBrief());
  } else if (game.state === `ride`) {
    (game.rideT += e),
      (game.titleMix = 0),
      (game.alive = 1),
      (game.reveal = 1),
      (r = worldConstants.bend),
      params.has(`wings`) && game.rideT < 0.05 && !bike.wings && ((bike.wings = !0), (bike.vy = 9), (bike.grounded = !1));
    let i = chat.aside || talk.engaged();
    if (
      (bike.update(e, i ? gamepad : input),
      i && bike.grounded && (bike.speed *= Math.exp(-7 * e)),
      syncBike(e),
      updateGuide(e),
      portal && portal.town(e, !game.theater && !board.open && fx.finishT <= 0 && !i),
      chunks.easeHold(e),
      i && talk.facing(facingTarget))
    ) {
      let t = angleDiff(bike.worldHeading, Math.atan2(facingTarget.z - bike.wz, facingTarget.x - bike.wx));
      bike.grounded && Math.abs(t) > 0.3 && (bike.heading += clamp(t - Math.sign(t) * 0.3, -2.4 * e, 2.4 * e)),
        (fx.look = clamp(t, -1.1, 1.1)),
        (lookState.lookYaw = damp(lookState.lookYaw, t * 0.55, 4, e)),
        (lookState.on = !0);
    } else
      lookState.on
        ? ((lookState.lookYaw = damp(lookState.lookYaw, 0, 3, e)), (Math.abs(lookState.lookYaw) < 0.02 || input.looking) && (lookState.on = !1))
        : (lookState.lookYaw = input.lookYaw);
    (lookState.zoom = input.zoom),
      cameraRig.update(e, bike, lookState.on ? lookState : input),
      bike.landed > 6 && (cameraRig.shake = Math.min(1, bike.landed / 14)),
      camera.position.set(cameraRig.pos.x, cameraRig.pos.y, cameraRig.pos.z),
      camera.lookAt(cameraRig.target.x, cameraRig.target.y, cameraRig.target.z),
      camera.rotateZ(cameraRig.roll),
      setProjection(focalLength(cameraRig.fov), game.view.H / 2),
      (t = bike.gx),
      (n = bike.gz);
  } else if (game.state === `done`)
    (game.doneT += e),
      (game.titleMix = 0),
      (game.alive = 1),
      (game.reveal = 1),
      (r = worldConstants.bend),
      bike.update(e, gamepad),
      syncBike(e),
      updateGuide(e),
      (doneCam.lookYaw = 0.55 * Math.sin(game.doneT * 0.22)),
      cameraRig.update(e, bike, doneCam),
      camera.position.set(cameraRig.pos.x, cameraRig.pos.y, cameraRig.pos.z),
      camera.lookAt(cameraRig.target.x, cameraRig.target.y, cameraRig.target.z),
      setProjection(focalLength(cameraRig.fov), game.view.H / 2),
      (t = bike.gx),
      (n = bike.gz);
  else if (game.state === `realm`)
    (game.alive = 1), (game.reveal = 1), portal.step(e), (r = portal.scene ? 0 : worldConstants.bend), (t = bike.gx), (n = bike.gz);
  else if (game.state === `free`) {
    let e = game.free;
    camera.position.set(e.x, e.y, e.z),
      camera.rotation.set(e.pitch * RAD2DEG, e.yaw * RAD2DEG, 0),
      setProjection(focalLength(e.fov), game.view.H / 2),
      (r = e.bend),
      (t = e.gx ?? e.x),
      (n = e.gz ?? e.z),
      syncBike();
  }
  game.director && game.director(e);
  let i = game.state === `ride` ? bike.hyperK : 0;
  (composer.composite.uniforms.uRush.value = i * smoothstep(7, 19, bike.speed)),
    (composer.composite.uniforms.uBloom.value = 0.7 + 0.3 * i),
    (composer.composite.uniforms.uSaturation.value = 1.18 + 0.14 * i),
    (sky.material.uniforms.uStarGain.value = score.skyGain * (1 + 0.5 * i)),
    game.state === `ride` &&
      !game.joined &&
      (game.joined = game.rideT > joinTime || Math.hypot(bike.gx - worldLayout.bike.gx, bike.gz - worldLayout.bike.gz) > joinDist),
    presence.update(e, bike, game.state === `ride` && game.joined),
    game.state !== `ride` && chat.open && chat.show(!1),
    talk.update(e, bike, game.state === `ride` && !game.theater && !bike.flying, chat.open),
    chat.update(e, window.innerWidth, window.innerHeight),
    (guide.loose = game.theater ? [] : presence.loose),
    (sharedUniforms.uBend.value = r),
    (sharedUniforms.uAlive.value = game.alive),
    (sharedUniforms.uHillReveal.value = game.reveal),
    hills.setReveal(game.reveal),
    (composer.composite.uniforms.uTitleMix.value = game.titleMix),
    (sharedUniforms.uSkyLift.value = Math.atan(r * worldConstants.hillRadius - Math.max(0, camera.position.y - titleCam.pos.y) / worldConstants.hillRadius)),
    sharedUniforms.uBendCenter.value.copy(camera.position),
    (sharedUniforms.uPixel.value =
      (2 * Math.tan((camera.fov * RAD2DEG) / 2)) /
      (composer.height * (camera.view && camera.view.enabled ? camera.view.fullHeight / camera.view.height : 1)));
  let a = portal ? portal.scene : null;
  a || (chunks.retarget(t, n), chunks.work(game.loading ? 30 : game.manual ? 12 : env.touch ? 3 : 4.5), chunks.cull(camera)),
    camera.updateMatrixWorld(),
    sky.update(camera);
  let o = game.state === `title` && game.titleMix >= 0.999 && !game.loading;
  game.blind || composer.render(a || scene, camera, game.time, o);
}

var lastTime = performance.now(),
  perf = { acc: 0, n: 0, beat: 1 / 30, calm: 0, wait: 4, tried: !1, relayout: !1 };

function loop(e) {
  requestAnimationFrame(loop);
  let t = (e - lastTime) / 1e3;
  if (
    ((lastTime = e),
    !(t <= 0 || game.manual) &&
      (perf.relayout && ((perf.relayout = !1), layout()),
      frame(Math.min(t, 0.05)),
      game.state === `ride` && !document.hidden && t < 0.25 && ((perf.acc += t), perf.n++, perf.n >= 90)))
  ) {
    let e = perf.acc / perf.n;
    (perf.acc = 0), (perf.n = 0), (perf.beat = Math.max(1 / 240, Math.min(perf.beat, e)));
    let t = e < Math.max(perf.beat * 1.12, 0.0125);
    perf.tried && !t
      ? ((game.quality = Math.max(0.55, game.quality - 0.06)),
        (perf.wait = Math.min(perf.wait * 2, 64)),
        (perf.calm = 0),
        (perf.tried = !1),
        (perf.relayout = !0))
      : e > 0.02 && game.quality > 0.55
        ? ((game.quality = Math.max(0.55, game.quality - 0.12)), (perf.calm = 0), (perf.tried = !1), (perf.relayout = !0))
        : t && game.quality < 1 && !params.has(`q`)
          ? ((perf.tried = !1),
            ++perf.calm >= perf.wait &&
              ((game.quality = Math.min(1, game.quality + 0.06)),
              (perf.calm = 0),
              (perf.tried = !0),
              (perf.relayout = !0)))
          : ((perf.calm = 0), (perf.tried = !1));
  }
}

if (params.has(`cam`)) {
  let [e, t, n, r, i, a, o] = params.get(`cam`).split(`,`).map(Number);
  (game.state = `free`),
    (game.free = {
      x: e,
      y: t,
      z: n,
      yaw: r || 0,
      pitch: i || 0,
      fov: a || 75,
      bend: Number.isFinite(o) ? o : worldConstants.bend,
    }),
    (game.titleMix = 0),
    (game.alive = 1),
    (game.reveal = 1),
    byId(`gallery`).classList.add(`gone`);
}

for (
  params.has(`mix`) && (game.titleMix = parseFloat(params.get(`mix`))),
    params.has(`alive`) && (game.alive = parseFloat(params.get(`alive`))),
    params.has(`nogallery`) && byId(`gallery`).classList.add(`gone`),
    bike.auto = !0,
    bike.autoSpeed = 0,
    frame(0.001);
  chunks.pending > 0;

)
  chunks.work(40), await new Promise((e) => setTimeout(e, 0));

frame(0.001),
  (game.loading = !1),
  byId(`loading`).classList.add(`done`),
  params.has(`ride`) && (startDive(), (game.diveT = 8.34)),
  (lastTime = performance.now()),
  requestAnimationFrame(loop);

export { params, byId, baseUrl, showFatal, glCanvas, renderer, sharedUniforms, scene, camera, sky, hills, composer, textureLoader, loadTexture, paintingTex, skyTex, flowTex, cypressTex, fillTex, cypressMesh, paintMat, paintMatDynamic, glowMat, walkerMat, chunks, bike, bikeMesh, portal, presence, selfId, chat, sights, tmpVec, compassDirs, talk, colorName, cameraRig, input, guide, audio, glowGroup, courses, mapUI, game, titleCam, forwardVec, diveStart, layout, setProjection, titleFocal, focalLength, revealDelay, revealDuration, joinTime, joinDist, startDive, diveScale, diveCam, galleryTimer, toGallery, toTitle, showFinish, hideFinish, finishRide, resumeRide, toastTimer, toast, score, fx, hudCache, resetScore, syncSkyGain, addPoints, addMeter, showTrick, showHint, deliver, syncSoundButton, startGz, leapTimes, flapCount, grantWings, controllerShown, noteController, guideVec, walkToastShown, toggleWalk, peekTimer, setTheater, toggleTheater, landmarkName, chooseLandmark, updateGuide, riderCounts, updateRiders, leaderboard, board, gamepad, lookState, facingTarget, doneCam, townView, hintTimer, startBrief, stickTimer, deltaVec, camFrom, aimVec, rigPos, lookFrom, of, lampVec, cubicBezier, syncBike, frame, lastTime, perf, loop };
