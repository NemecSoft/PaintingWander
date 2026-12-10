/**
 * world/foliage —— 草、花、灌木、树，按地块撒出去。
 *
 * 用确定性随机（hash3 + 坐标做种子）在每块地上撒点，避开道路和建筑，
 * 然后按到相机的距离合并：远处整片草变成几撮，近处才长出单根。
 *
 * 这是全场景里顶点数最大的一块，也是掉帧的第一嫌疑。
 * 调密度的时候记得同时看小屏（-s）路径，它用的是另一套参数。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 18398–18743 行（已把 three 的压缩名还原）。
 */


import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh } from "../../vendor/three.module.js";
import { hash3, seededRandom, smoothstep } from "../lib/mathx.js";
import { warpX, warpZ } from "../lib/warp.js";
import { quantizeToGrid1 as e, getBlock, quantizeToGrid2, heightAt } from "../world/kitlib.js";
import { START_CELL } from "../audio/synth.js";
import { glowWarm, glowGold, landmarksAt, trailLimit, galleryColor, lanternSpots, isAtLandmark, orbColor, pathToChurch, pathTo, cafeColor, archLamps, fadeFar, prismColor, glowCream, nearestSteeple, ridePath } from "../game/landmarks.js";

function createFoliage(t) {
  let n = new Map(),
    r = new Set(),
    i = new Set(),
    a = (e, t) => {
      let r = e * 65536 + t,
        i = n.get(r);
      return i || (n.size > 600 && n.clear(), (i = archLamps(e, t)), n.set(r, i)), i;
    },
    o = new BufferGeometry(),
    s = new Float32Array(1920),
    c = new Float32Array(1280),
    l = new Float32Array(2560),
    u = new Float32Array(1920),
    f = new Uint16Array(960);
  for (let e = 0; e < trailLimit; e++) {
    for (let t = 0; t < 4; t++) {
      let n = e * 4 + t;
      (c[n * 2] = t === 0 || t === 3 ? -1 : 1), (c[n * 2 + 1] = t < 2 ? -1 : 1);
    }
    f.set([e * 4, e * 4 + 1, e * 4 + 2, e * 4, e * 4 + 2, e * 4 + 3], e * 6);
  }
  let p = new BufferAttribute(s, 3),
    m = new BufferAttribute(l, 4),
    h = new BufferAttribute(u, 3);
  p.setUsage(DynamicDrawUsage),
    m.setUsage(DynamicDrawUsage),
    h.setUsage(DynamicDrawUsage),
    o.setAttribute(`position`, p),
    o.setAttribute(`aCorner`, new BufferAttribute(c, 2)),
    o.setAttribute(`aGlow`, m),
    o.setAttribute(`color`, h),
    o.setIndex(new BufferAttribute(f, 1));
  let g = new Mesh(o, t);
  (g.frustumCulled = !1), (g.renderOrder = 62);
  let _ = 0,
    v = (e, t, n, r, i, a, o, c) => {
      if (_ >= trailLimit) return;
      let d = _++;
      for (let f = 0; f < 4; f++) {
        let p = d * 4 + f;
        (s[p * 3] = e),
          (s[p * 3 + 1] = t),
          (s[p * 3 + 2] = n),
          (l[p * 4] = r),
          (l[p * 4 + 1] = c),
          (l[p * 4 + 2] = o),
          (l[p * 4 + 3] = a),
          (u[p * 3] = i[0]),
          (u[p * 3 + 1] = i[1]),
          (u[p * 3 + 2] = i[2]);
      }
    },
    y = [],
    b = (e, t, n, r, i = 3, a = !1) => {
      for (let o = 0; o < r; o++) {
        let r = Math.random() * 6.28,
          o = Math.random() * 2 - 0.3,
          s = a ? 0.6 + Math.random() * 1.6 : 2.5 + Math.random() * 4,
          c = a ? 0.16 + Math.random() * 0.16 : 0.34 + Math.random() * 0.26;
        y.push({
          x: e,
          y: t,
          z: n,
          vx: Math.cos(r) * s,
          vy: i + o * (a ? 1.2 : 4),
          vz: Math.sin(r) * s,
          life: c,
          life0: c,
          size: a ? 0.1 : 0.2,
        });
      }
    },
    x = {
      mesh: g,
      loose: [],
      burst: b,
      leg: 0,
      target: null,
      visited: i,
      chosen: !1,
      trail: [],
      progress: 0,
      lostFor: 0,
      arrivedFor: -1,
      pendingNext: null,
      lastDir: [0, -1],
      info: { dist: 0, bearing: 0 },
      prisms: [],
      prismTaken: new Set(),
      prismCount(e) {
        let t = 0;
        for (let n of lanternSpots(e)) x.prismTaken.has(n.key) && t++;
        return t;
      },
      emit(e, t, n, r = 1, i = 1) {
        b(e, t, n, r, i, !0);
      },
      course: null,
      cleared: new Set(),
      reset() {
        r.clear(),
          i.clear(),
          (y.length = 0),
          (x.course = null),
          x.cleared.clear(),
          x.prismTaken.clear(),
          (x.leg = 0),
          (x.target = null),
          (x.trail = []),
          (x.progress = 0),
          (x.arrivedFor = -1),
          (x.lostFor = 0),
          (x.chosen = !1);
      },
      setTarget(quantizeToGrid1, t, n = !1) {
        let r = x.target;
        x.target = { ...quantizeToGrid1, blk: getBlock(quantizeToGrid1.i, quantizeToGrid1.j), tx: quantizeToGrid1.gx, tz: quantizeToGrid1.gz, tipY: quantizeToGrid1.top, seen: i.has(quantizeToGrid1.key) };
        let a = r ? r.tx : t.gx,
          o = r ? r.tz : t.gz,
          s = Math.hypot(quantizeToGrid1.gx - a, quantizeToGrid1.gz - o) || 1;
        (x.lastDir = [(quantizeToGrid1.gx - a) / s, (quantizeToGrid1.gz - o) / s]), (x.arrivedFor = -1), x.reroute(t, n);
      },
      reroute(e, t = !1) {
        let n = seededRandom(hash3(Math.round(e.gx), Math.round(e.gz), 31 + x.leg)),
          r = t ? pathToChurch(x.target, e.gz) : pathTo(e.gx, e.gz, e.heading, x.target, n);
        (x.trail = ridePath(r)), (x.progress = 0), (x.lostFor = 0);
      },
      start(e) {
        x.leg++, (x.arrivedFor = -1), (x.chosen = !1);
        let t = landmarksAt(START_CELL[0], START_CELL[1])[0];
        if (x.leg === 1) x.setTarget(t, e, !0), (x.lastDir = [0, -1]);
        else {
          let n = x.target ? x.target.type : null;
          x.setTarget(nearestSteeple(e.gx, e.gz, x.lastDir[0], x.lastDir[1], i, n) || t, e);
        }
      },
      choose(e, t) {
        return x.target && x.target.key === e.key && x.arrivedFor < 0
          ? !1
          : (x.leg === 0 && (x.leg = 1), (x.chosen = !0), x.setTarget(e, t), !0);
      },
      update(t, n, s, c) {
        _ = 0;
        let l = { orbs: 0, strays: 0, arrived: !1, found: null, side: 0, prisms: 0, prismAll: null },
          u = 2 + 3.4 * (s.hyperK || 0),
          d = u * u,
          f = Math.cos(s.heading),
          S = Math.sin(s.heading);
        g.position.set(s.wx, 0, s.wz);
        let C = s.gx,
          w = s.gz,
          T = s.y + 1,
          E = w,
          D = e(C),
          O = quantizeToGrid2(w);
        for (let e = D - 2; e <= D + 2; e++)
          for (let t = O - 2; t <= O + 2; t++)
            for (let i of a(e, t)) {
              if (r.has(i.key)) continue;
              let e = i.gx - C,
                t = i.gz - w,
                a = e * e + t * t;
              if (a > 22500) continue;
              let o = i.y + 0.16 * Math.sin(n * 1.7 + i.phase);
              c && a < 3.24 && Math.abs(o - T) < 2.3
                ? (r.add(i.key), l.strays++, b(warpX(i.gx, i.gz), o, warpZ(i.gx, i.gz), 16))
                : v(warpX(i.gx, i.gz) - s.wx, o, warpZ(i.gx, i.gz) - s.wz, 1.5, glowWarm, 2.4, 2, i.phase);
            }
        let k = x.target;
        if (k && x.arrivedFor < 0) {
          let e = x.trail,
            r = 1e9;
          for (let t = x.progress; t < Math.min(e.length, x.progress + 8); t++) {
            let n = e[t],
              i = Math.hypot(n.gx - C, n.gz - w);
            i < r && (r = i), i < 10 && t > x.progress && (x.progress = t);
          }
          let a = Math.max(0, x.progress - 2),
            o = Math.min(e.length, x.progress + fadeFar);
          for (let t = a; t < o; t++) {
            let r = e[t];
            if (r.taken) continue;
            let i = r.gx - C,
              a = r.gz - w,
              o = i * i + a * a,
              p = r.y + 0.14 * Math.sin(n * 2.1 + r.phase);
            if (c && o < d && Math.abs(p - T) < (r.air ? 1.55 : 2.4) + (u - 2)) {
              (r.taken = !0),
                l.orbs++,
                (l.side = f * a - S * i > 0 ? 1 : -1),
                t > x.progress && (x.progress = t),
                b(warpX(r.gx, r.gz), p, warpZ(r.gx, r.gz), 7, 2);
              continue;
            }
            let m = t - x.progress,
              h = m < 0 ? 0.3 : 1 - 0.55 * smoothstep(4, fadeFar, m),
              g = m >= 0 && m <= 1 ? 1.12 + 0.12 * Math.sin(n * 6) : 1;
            v(
              warpX(r.gx, r.gz) - s.wx,
              p,
              warpZ(r.gx, r.gz) - s.wz,
              (r.air ? 0.95 : 0.8) * g,
              r.air ? glowCream : glowGold,
              2 * h * g,
              5,
              r.phase,
            );
          }
          c && ((x.lostFor = r > 70 ? x.lostFor + t : 0), x.lostFor > 2.5 && x.reroute(s));
          let p = Math.hypot(k.tx - C, k.tz - w);
          if (
            ((x.info.dist = p), (x.info.bearing = Math.atan2(k.wz - s.wz, k.wx - s.wx)), c && isAtLandmark(k, s, C, w))
          ) {
            (l.arrived = !0), (x.arrivedFor = 0), i.add(k.key);
            for (let t of e)
              !t.taken &&
                Math.hypot(t.gx - k.tx, t.gz - k.tz) < 60 &&
                ((t.taken = !0), b(warpX(t.gx, t.gz), t.y, warpZ(t.gx, t.gz), 5, 6));
            for (let e = 2; e < k.tipY - k.y; e += 2.2) b(k.wx, k.y + e, k.wz, 5, 9);
          }
        } else x.arrivedFor >= 0 && (x.arrivedFor += t);
        x.prisms.length = 0;
        for (let e = D - 2; e <= D + 2; e++)
          for (let t = O - 2; t <= O + 2; t++) {
            let r = landmarksAt(e, t);
            for (let e = 0; e < r.length; e++) {
              let t = r[e],
                i = lanternSpots(t);
              for (let e = 0; e < i.length; e++) {
                let r = i[e];
                if (x.prismTaken.has(r.key)) continue;
                let a = r.gx - C,
                  o = r.gz - E,
                  u = a * a + o * o,
                  d = r.y + 0.18 * Math.sin(n * 1.5 + r.phase),
                  f = warpX(r.gx, r.gz),
                  p = warpZ(r.gx, r.gz);
                c && u < 2.3 * 2.3 && Math.abs(d - T) < 2.2
                  ? (x.prismTaken.add(r.key),
                    l.prisms++,
                    (l.prismAt = t),
                    b(f, d, p, 26, 4),
                    x.prismCount(t) === i.length && (l.prismAll = t))
                  : u > 28900 ||
                    (x.prisms.push({ wx: f, y: d, wz: p, phase: r.phase }),
                    v(f - s.wx, d, p - s.wz, 2.2, prismColor, 1.25, 2, r.phase));
              }
            }
          }
        if (c)
          for (let e = D - 1; e <= D + 1; e++)
            for (let t = O - 1; t <= O + 1; t++) {
              let n = landmarksAt(e, t);
              for (let e = 0; e < n.length; e++) {
                let t = n[e];
                !i.has(t.key) &&
                  isAtLandmark(t, s, C, w) &&
                  (i.add(t.key), (l.found = t), b(t.wx, s.y + 2.2, t.wz, 14, 5));
              }
            }
        let A = c ? s.hall : null;
        if (A && (!x.course || x.course.hall !== A)) {
          let e = [];
          if (!x.cleared.has(A.key)) {
            let t = (A.x1 - A.x0) / 7.6;
            for (let n = 0; n < 7; n++) {
              let r = A.x0 + t * (n + 0.8),
                i = A.obstacles.find((e) => Math.abs(r - (e.x0 + e.x1) / 2) < t * 0.55);
              if (i)
                e.push({
                  gx: (i.x0 + i.x1) / 2,
                  gz: (i.z0 + i.z1) / 2,
                  y: i.top + 1.25,
                  air: !0,
                  taken: !1,
                  phase: n,
                });
              else {
                let t = A.zc + (A.narrow && r < A.narrow ? 0 : n % 2 ? 2.4 : -2.4);
                e.push({ gx: r, gz: t, y: heightAt(r, t) + 1.15, air: !1, taken: !1, phase: n });
              }
            }
          }
          (x.course = { hall: A, orbs: e, got: 0 }), (l.course = { entered: A.theme, fresh: e.length > 0 });
        } else if (!A && x.course) {
          let e = x.course;
          e.orbs.length && (l.course = { left: e.hall.theme, got: e.got, total: e.orbs.length }),
            (x.course = null);
        }
        if (x.course) {
          let e = x.course,
            t = e.hall.theme === `cafe` ? cafeColor : galleryColor;
          for (let r of e.orbs) {
            if (r.taken) continue;
            let i = r.gx - C,
              a = r.gz - w,
              o = r.y + 0.12 * Math.sin(n * 2.4 + r.phase);
            i * i + a * a < 4 && Math.abs(o - T) < (r.air ? 1.6 : 2.4)
              ? ((r.taken = !0),
                e.got++,
                (l.courseOrbs = (l.courseOrbs || 0) + 1),
                b(warpX(r.gx, r.gz), o, warpZ(r.gx, r.gz), 9, 2),
                e.got === e.orbs.length &&
                  (x.cleared.add(e.hall.key), (l.course = { cleared: e.hall.theme })))
              : v(warpX(r.gx, r.gz) - s.wx, o, warpZ(r.gx, r.gz) - s.wz, 0.9, t, 2.3, 5, r.phase);
          }
        }
        if (k) {
          let e = k.wx - s.wx,
            t = k.wz - s.wz,
            r = Math.hypot(e, t) || 1,
            i = Math.min(1, 380 / r),
            a = smoothstep(380, 760, r),
            o = (k.tipY + 3.5) * (1 - a) + (s.y + 150) * a,
            c = 1 + 0.12 * Math.sin(n * 2.3) + (x.arrivedFor >= 0 ? 1.5 * Math.exp(-x.arrivedFor * 1.2) : 0);
          v(e * i, o, t * i, (7 + 6 * a) * c, orbColor, 3.2 * c, 4, 0.3);
        }
        for (let e of x.loose) v(e.x - s.wx, e.y, e.z - s.wz, 0.65, glowGold, 2, 5, e.phase);
        for (let e = y.length - 1; e >= 0; e--) {
          let n = y[e];
          if (((n.life -= t), n.life <= 0)) {
            y.splice(e, 1);
            continue;
          }
          (n.vy += 7 * t),
            (n.x += n.vx * t),
            (n.y += n.vy * t),
            (n.z += n.vz * t),
            (n.vx *= 1 - 2.5 * t),
            (n.vz *= 1 - 2.5 * t);
          let r = n.life / n.life0;
          v(n.x - s.wx, n.y, n.z - s.wz, n.size * (0.3 + 0.7 * r), glowGold, 2.2 * Math.min(1, r * 1.5), 3, 0);
        }
        return (
          y.length > 220 && y.splice(0, y.length - 220),
          o.setDrawRange(0, _ * 6),
          (p.needsUpdate = !0),
          (m.needsUpdate = !0),
          (h.needsUpdate = !0),
          l
        );
      },
    };
  return x;
}

export { createFoliage };
