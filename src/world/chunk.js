/**
 * world/chunk —— 城镇是"边骑边长出来"的，这里管按块生成。
 *
 * 世界被切成网格块（chunk），玩家所在块及周围一圈按需生成、走远了回收。
 * 每块的内容：地面高度、街道走向、沿街的联排房屋、路灯、篱笆、广场铺装。
 * 具体的房屋/屋顶/烟囱是 world/kitlib.js 里的手艺，这里只负责"在哪一块、放什么"。
 *
 * 生成是确定性的：同一个格子无论生成多少次，结果完全一样（靠 hash3 + 坐标）。
 * 所以回收再生成不会出现"房子换了个样子"。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 15376–15762 行（已把 three 的压缩名还原）。
 */


import { Group, Mesh, Vector3 } from "../../vendor/three.module.js";
import { warpX, warpZ } from "../lib/warp.js";
import { GlowQuads, MeshBuilder, Surface } from "../lib/mesh.js";
import { quantizeToGrid1 as e, worldConstants, buildHouse, getStreet, buildLamp, buildProps, buildChurchTower, buildStreetGround, buildHallInterior, buildStringLights, buildVegetation, getBlock, buildHouseMesh, cachedCurve1, populateStreet, buildChurch, quantizeToGrid2, buildArch, cachedCurve2, FigureBuilder, populatePlaza, buildTree } from "../world/kitlib.js";
import { env } from "../boot/env.js";

var BLOCK_SIZE = 2,
  NEAR_RADIUS = env.small ? 135 : 195,
  FAR_RADIUS = NEAR_RADIUS + 80,
  ChunkManager = class {
    constructor(e, t, n, r) {
      (this.scene = e),
        (this.paintMat = t),
        (this.glowMat = n),
        (this.walkerMat = r),
        (this.W = new FigureBuilder(16384)),
        (this.chunks = new Map()),
        (this.queue = []),
        (this.job = null),
        (this.B = new MeshBuilder(4e4)),
        (this.A = new MeshBuilder(16384)),
        (this.N = new MeshBuilder(65536)),
        (this.G = new GlowQuads(1024)),
        (this.nearQueue = []),
        (this.njob = null),
        (this.nearAt = { x: 1e9, z: 1e9 }),
        (this.nearDirty = !1),
        (this.group = new Group()),
        e.add(this.group),
        (this.focus = { ci: 1e9, cj: 1e9 }),
        (this.built = 0),
        (this._v = new Vector3()),
        (this._c = new Vector3());
    }
    chunkCentre(e, t) {
      return [(cachedCurve1(e * BLOCK_SIZE) + cachedCurve1(e * BLOCK_SIZE + BLOCK_SIZE)) / 2, (cachedCurve2(t * BLOCK_SIZE) + cachedCurve2(t * BLOCK_SIZE + BLOCK_SIZE)) / 2];
    }
    collectLamps(e, t, n, r) {
      let i = e * BLOCK_SIZE,
        a = t * BLOCK_SIZE,
        o = [],
        s = (e, t) => o.push({ wx: warpX(e.x, e.z) - n, wy: e.y, wz: warpZ(e.x, e.z) - r, power: t }),
        c = (e) => {
          for (let t of e.lamps) s(t, 1);
          if (e.arch) {
            let t = (e.arch.a0 + e.arch.a1) / 2;
            s(
              e.axis === `x`
                ? { x: e.c, z: t, y: e.arch.under + 0.35 }
                : { x: t, z: e.c, y: e.arch.under + 0.35 },
              0.9,
            );
          }
        };
      for (let e = i; e <= i + BLOCK_SIZE; e++) for (let t = a - 1; t <= a + BLOCK_SIZE; t++) c(getStreet(`x`, e, t));
      for (let e = a; e <= a + BLOCK_SIZE; e++) for (let t = i - 1; t <= i + BLOCK_SIZE; t++) c(getStreet(`z`, t, e));
      for (let e = i - 1; e <= i + BLOCK_SIZE; e++)
        for (let t = a - 1; t <= a + BLOCK_SIZE; t++) for (let n of getBlock(e, t).lamps) s(n, n.power ?? 1.1);
      return o;
    }
    startJob(e, t) {
      let [n, r] = this.chunkCentre(e, t),
        i = warpX(n, r),
        a = warpZ(n, r);
      this.B.reset(i, a, n, r), this.A.reset(i, a, n, r), this.G.reset(i, a);
      let o = this.collectLamps(e, t, i, a);
      this.B.setLamps(o),
        this.A.setLamps(o),
        (this.job = { ci: e, cj: t, ox: i, oz: a, gx: n, gz: r, step: 0, lamps: o });
    }
    stepJob() {
      let e = this.job,
        t = this.B,
        n = this.G,
        r = e.step++;
      if (r < 4) {
        let i = e.ci * BLOCK_SIZE + (r % BLOCK_SIZE),
          a = e.cj * BLOCK_SIZE + Math.floor(r / BLOCK_SIZE),
          o = getBlock(i, a);
        for (let e of o.houses) buildHouse(this.A, n, e, o);
        buildChurchTower(this.A, n, o), buildHallInterior(t, n, o);
        for (let e of o.trees) buildTree(t, e, o);
        for (let e of o.lamps) buildLamp(t, n, e, null);
        buildProps(t, n, o);
        for (let e of [getStreet(`x`, i, a), getStreet(`z`, i, a)]) {
          for (let r of e.lamps) buildLamp(t, n, r, e);
          buildArch(t, n, e), buildStringLights(n, e);
        }
        return buildStreetGround(t, i, a), !1;
      }
      let i = this.solid(t, e.ox, e.oz),
        a = this.A.nv > 0 ? this.solid(this.A, e.ox, e.oz) : null,
        o = null;
      n.n > 0 &&
        ((o = new Mesh(n.build(), this.glowMat)),
        o.position.copy(i.position),
        (o.frustumCulled = !1),
        (o.matrixAutoUpdate = !1),
        o.updateMatrix(),
        (o.renderOrder = 60));
      let s = {
        ci: e.ci,
        cj: e.cj,
        x: e.ox,
        z: e.oz,
        gx: e.gx,
        gz: e.gz,
        paint: i,
        arch: a,
        glow: o,
        folk: null,
        near: [],
        nearReady: !1,
        lamps: e.lamps,
        y: (t.minY + t.maxY) / 2,
      };
      return (
        this.group.add(i),
        a && this.group.add(a),
        (this.nearDirty = !0),
        o && this.group.add(o),
        this.chunks.set(e.ci * 65536 + e.cj, s),
        (this.job = null),
        this.built++,
        !0
      );
    }
    solid(e, t, n) {
      let r = new Mesh(e.build(), this.paintMat);
      return (
        r.position.set(t, 0, n),
        (r.frustumCulled = !1),
        (r.matrixAutoUpdate = !1),
        r.updateMatrix(),
        r.layers.enable(1),
        r
      );
    }
    dropNear(e) {
      for (let t of e.near) this.group.remove(t), t.geometry.dispose();
      (e.folk &&= (this.group.remove(e.folk), e.folk.geometry.dispose(), null)),
        (e.people = null),
        (e.near = []),
        (e.nearReady = !1),
        this.njob && this.njob.chunk === e && (this.njob = null);
    }
    updateNear(e, t) {
      let n = [];
      for (let r of this.chunks.values()) {
        let i = Math.hypot(r.gx - e, r.gz - t);
        i < NEAR_RADIUS
          ? !r.nearReady && !(this.njob && this.njob.chunk === r) && n.push({ c: r, d: i })
          : i > FAR_RADIUS &&
            (r.nearReady || r.near.length || (this.njob && this.njob.chunk === r)) &&
            this.dropNear(r);
      }
      n.sort((e, t) => e.d - t.d), (this.nearQueue = n.map((e) => e.c));
    }
    stepNear(e) {
      let t = this.njob,
        n = this.N,
        r = this.W,
        i = t.chunk;
      t.k === 0 && t.fresh && (r.reset(i.x, i.z, i.gx, i.gz), r.setLamps(i.lamps), (r.census = [])),
        (t.fresh &&= (n.reset(i.x, i.z, i.gx, i.gz), n.setLamps(i.lamps), !1));
      let a = i.ci * BLOCK_SIZE + (t.k % BLOCK_SIZE),
        o = i.cj * BLOCK_SIZE + Math.floor(t.k / BLOCK_SIZE),
        s = getBlock(a, o);
      for (; t.hi < s.houses.length; ) if ((buildHouseMesh(n, s.houses[t.hi++], s), performance.now() > e)) return;
      if ((buildChurch(n, s), buildVegetation(n, s), n.nv > 0)) {
        let e = this.solid(n, i.x, i.z);
        (e.visible = !1), i.near.push(e), this.group.add(e);
      }
      for (let e of [getStreet(`x`, a, o), getStreet(`z`, a, o)]) populateStreet(r, e);
      if ((populatePlaza(r, s), t.k++, (t.hi = 0), (t.fresh = !0), t.k >= 4)) {
        if (r.nv > 0) {
          let e = new Mesh(r.build(), this.walkerMat);
          e.position.set(i.x, 0, i.z),
            (e.frustumCulled = !1),
            (e.matrixAutoUpdate = !1),
            e.updateMatrix(),
            (i.folk = e),
            this.group.add(e);
        }
        (i.people = r.census || []), (r.census = null), (i.nearReady = !0), (this.njob = null);
      }
    }
    retarget(t, n) {
      (this.nearDirty || Math.hypot(t - this.nearAt.x, n - this.nearAt.z) > 14) &&
        ((this.nearAt.x = t), (this.nearAt.z = n), (this.nearDirty = !1), this.updateNear(t, n));
      let r = Math.floor(e(t) / BLOCK_SIZE),
        i = Math.floor(quantizeToGrid2(n) / BLOCK_SIZE);
      if (r === this.focus.ci && i === this.focus.cj) return;
      this.focus = { ci: r, cj: i };
      let a = Math.ceil((worldConstants.viewRadius + 60) / (worldConstants.pitch * BLOCK_SIZE)) + 1,
        o = [],
        s = new Set(),
        l = worldConstants.viewRadius + worldConstants.pitch * BLOCK_SIZE * 0.72;
      for (let e = r - a; e <= r + a; e++)
        for (let r = i - a; r <= i + a; r++) {
          let [i, a] = this.chunkCentre(e, r),
            c = Math.hypot(i - t, a - n);
          if (c > l) continue;
          let u = e * 65536 + r;
          s.add(u),
            !this.chunks.has(u) &&
              !(this.job && this.job.ci === e && this.job.cj === r) &&
              o.push({ ci: e, cj: r, d: c });
        }
      o.sort((e, t) => e.d - t.d), (this.queue = o);
      for (let [e, r] of this.chunks) {
        if (s.has(e)) continue;
        let [i, a] = this.chunkCentre(r.ci, r.cj);
        Math.hypot(i - t, a - n) < l + 150 ||
          (this.group.remove(r.paint),
          r.paint.geometry.dispose(),
          r.arch && (this.group.remove(r.arch), r.arch.geometry.dispose()),
          this.dropNear(r),
          r.glow && (this.group.remove(r.glow), r.glow.geometry.dispose()),
          this.chunks.delete(e));
      }
    }
    work(e) {
      let t = performance.now() + e;
      do {
        if (!this.job) {
          let e = this.queue.shift();
          if (!e) break;
          if (this.chunks.has(e.ci * 65536 + e.cj)) continue;
          this.startJob(e.ci, e.cj);
        }
        this.stepJob();
      } while (performance.now() < t);
      for (; performance.now() < t; ) {
        if (!this.njob) {
          let e = this.nearQueue.shift();
          if (!e) break;
          if (e.nearReady || this.chunks.get(e.ci * 65536 + e.cj) !== e) continue;
          this.njob = { chunk: e, k: 0, hi: 0, fresh: !0 };
        }
        this.stepNear(t);
      }
    }
    get pending() {
      return this.queue.length + +!!this.job + this.nearQueue.length + +!!this.njob;
    }
    cull(e) {
      let t = e.getWorldDirection(this._v),
        n = Math.hypot(t.x, t.z),
        r = n < 0.5,
        i = t.x / (n || 1),
        a = t.z / (n || 1),
        o = worldConstants.pitch * BLOCK_SIZE * 0.8,
        s = !r,
        l = 1;
      for (let t = 0; s && t < 4; t++) {
        let n = this._c
            .set(t & 1 ? 1 : -1, t & 2 ? 1 : -1, 0.5)
            .applyMatrix4(e.projectionMatrixInverse)
            .transformDirection(e.matrixWorld),
          r = Math.hypot(n.x, n.z),
          o = r > 1e-4 ? (n.x * i + n.z * a) / r : 0;
        o < 0.2 ? (s = !1) : o < l && (l = o);
      }
      let u = Math.sqrt(Math.max(0, 1 - l * l));
      for (let t of this.chunks.values()) {
        let n = t.x - e.position.x,
          c = t.z - e.position.z,
          d = n * i + c * a,
          f = r || d > -o;
        f && s && Math.abs(n * a - c * i) * l - d * u > o && (f = !1),
          (t.paint.visible = f),
          t.arch && (t.arch.visible = f && !t.nearReady);
        for (let e = 0; e < t.near.length; e++) t.near[e].visible = f && t.nearReady;
        t.glow && (t.glow.visible = f), t.folk && (t.folk.visible = f);
      }
    }
    personAt(quantizeToGrid1, t, n) {
      this.held && this.held.p === quantizeToGrid1 && (t = this.held.t);
      let r = 0;
      if (quantizeToGrid1.mode === 1) {
        let n = Math.max(Math.hypot(quantizeToGrid1.bx - quantizeToGrid1.ax, quantizeToGrid1.bz - quantizeToGrid1.az), 0.001) / Math.max(quantizeToGrid1.speed, 0.05),
          i = quantizeToGrid1.p1,
          a = Math.abs(quantizeToGrid1.p2),
          o = 2 * n + i + a,
          s = t / o + quantizeToGrid1.phase,
          c = (s - Math.floor(s)) * o;
        r = c < n ? c / n : c < n + i ? 1 : c < 2 * n + i ? 1 - (c - n - i) / n : 0;
      }
      return (
        (n.x = quantizeToGrid1.ax + (quantizeToGrid1.bx - quantizeToGrid1.ax) * r),
        (n.y = quantizeToGrid1.ay + (quantizeToGrid1.by - quantizeToGrid1.ay) * r),
        (n.z = quantizeToGrid1.az + (quantizeToGrid1.bz - quantizeToGrid1.az) * r),
        n
      );
    }
    hold(e, t) {
      this.held = e ? { p: e, t } : null;
      let n = this.walkerMat.uniforms.uHold.value;
      e && ((n.x !== e.ax || n.y !== e.az) && (n.w = 0), (n.x = e.ax), (n.y = e.az), (n.z = t));
    }
    easeHold(e) {
      let t = this.walkerMat.uniforms.uHold.value,
        n = +!!this.held;
      (t.w += (n - t.w) * (1 - Math.exp(-(n ? 5 : 3.5) * e))), !n && t.w < 0.012 && (t.w = 0);
    }
    personNear(e, t, n, r, i, a = null) {
      let o = null,
        s = r,
        c = (this._at ||= { x: 0, y: 0, z: 0 });
      for (let l of this.chunks.values())
        if (!(!l.people || Math.hypot(l.x - e, l.z - t) > 140))
          for (let u = 0; u < l.people.length; u++) {
            let d = l.people[u];
            if (
              !d.kind ||
              d.kind === `boy` ||
              d.kind === `girl` ||
              d.mode === 4 ||
              d.mode === 9 ||
              (this.personAt(d, i, c), Math.abs(c.y - n) > 2.5)
            )
              continue;
            let f = Math.hypot(c.x - e, c.z - t);
            if (f >= r) continue;
            let p = `${l.ci}:${l.cj}:${u}`;
            (!a || a(p, c, f)) && f < s && ((s = f), (o = { p: d, cid: p, d: f }));
          }
      return o;
    }
    nearestLamp(t, n, r) {
      let i = e(t),
        a = quantizeToGrid2(n),
        o = null,
        s = 784,
        c = (e) => {
          let r = (e.x - t) * (e.x - t) + (e.z - n) * (e.z - n);
          r < s && ((s = r), (o = e));
        };
      for (let e = i; e <= i + 1; e++) for (let t of getStreet(`x`, e, a).lamps) c(t);
      for (let e = a; e <= a + 1; e++) for (let t of getStreet(`z`, i, e).lamps) c(t);
      for (let e of getBlock(i, a).lamps) c(e);
      return o ? (r.set(warpX(o.x, o.z), o.y, warpZ(o.x, o.z), 1), r) : (r.set(0, -999, 0, 0), r);
    }
  },
  srgbToLinear = (e) => (e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4),
  hexToLinearRGB = (e) => [srgbToLinear(((e >> 16) & 255) / 255), srgbToLinear(((e >> 8) & 255) / 255), srgbToLinear((e & 255) / 255)],
  RIDER_PALETTE = {
    frame: hexToLinearRGB(1845842),
    tire: hexToLinearRGB(1053468),
    rim: hexToLinearRGB(9214648),
    metal: hexToLinearRGB(10134710),
    saddle: hexToLinearRGB(3810326),
    smock: hexToLinearRGB(3103936),
    smockLight: hexToLinearRGB(6129372),
    smockDark: hexToLinearRGB(2047884),
    trousers: hexToLinearRGB(10122294),
    skin: hexToLinearRGB(14855042),
    skinShade: hexToLinearRGB(13208166),
    eye: hexToLinearRGB(1710626),
    eyeWhite: hexToLinearRGB(14275782),
    iris: hexToLinearRGB(4157306),
    hat: hexToLinearRGB(15582546),
    hatShade: hexToLinearRGB(13081140),
    band: hexToLinearRGB(2371674),
    boot: hexToLinearRGB(3810324),
    hair: hexToLinearRGB(12870186),
    leather: hexToLinearRGB(8014372),
    leatherDark: hexToLinearRGB(4860948),
    scarf: hexToLinearRGB(14699052),
    wicker: hexToLinearRGB(12093770),
    petal: hexToLinearRGB(15909424),
    seed: hexToLinearRGB(4860944),
    stem: hexToLinearRGB(4090410),
    feather: hexToLinearRGB(16054015),
    featherGold: hexToLinearRGB(16770720),
    featherBlue: hexToLinearRGB(12112127),
  },
  Eo = RIDER_PALETTE,
  WHEEL_RADIUS = 0.35,
  STEM = [-0.52, WHEEL_RADIUS],
  CRANK = [0.56, WHEEL_RADIUS],
  SEAT_TUBE_TOP = [0, 0.3],
  SEAT_POST = [-0.19, 0.87],
  REAR_FORK = [0.38, 0.91],
  PEDAL_X = [0.43, 0.66],
  FOOT_SPREAD = 0.17,
  SADDLE_POS = 0.13,
  LEG_LENGTH = [-0.17, 0.985],
  FOOT_LENGTH = 0.44,
  PEDAL_POS = 0.47,
  zo = [REAR_FORK[0] - 0.075, REAR_FORK[1] + 0.135, 0.285],
  paintFigure = (e, t, n, r = 1) => e.color(t).data(Surface.FIGURE, n, r, 0);

export { BLOCK_SIZE, NEAR_RADIUS, FAR_RADIUS, ChunkManager, srgbToLinear, hexToLinearRGB, RIDER_PALETTE, Eo, WHEEL_RADIUS, STEM, CRANK, SEAT_TUBE_TOP, SEAT_POST, REAR_FORK, PEDAL_X, FOOT_SPREAD, SADDLE_POS, LEG_LENGTH, FOOT_LENGTH, PEDAL_POS, zo, paintFigure };
