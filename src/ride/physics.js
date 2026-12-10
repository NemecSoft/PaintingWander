/**
 * ride/physics —— 城镇里骑车的物理：加速、滑行、转向、跳跃、落地。
 *
 * 没有刚体引擎，全是手调的经验公式：
 *   - 速度向目标速度指数逼近（油门/刹车/滑行三档目标）
 *   - 转向角速度随速度衰减（骑快了转不动，符合直觉）
 *   - 跳跃是固定初速 + 重力积分，落地按冲击速度给一次镜头抖动
 *   - 台阶/拱门用高度差判定，撞上去就减速
 *
 * 地面高度来自世界生成的地形函数（含 warp），不是射线检测——射线太贵。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 16984–17574 行（已把 three 的压缩名还原）。
 */


import { angleDiff, clamp, damp, smoothstep } from "../lib/mathx.js";
import { warpX, warpZ } from "../lib/warp.js";
import { quantizeToGrid1 as e, awningDepth, isBlocked, worldLayout, cachedCurve1, cachedCurve3, quantizeToGrid2, cachedCurve2, probeFoot, cachedCurve4 } from "../world/kitlib.js";
import { WHEEL_RADIUS } from "../world/chunk.js";

var CRUISE_SPEED = 8.2,
  THROTTLE_SPEED = 15.5,
  GRAVITY = 19,
  JUMP_SPEED = 9.4,
  TAU = Math.PI * 2,
  SPIN_ACCEL = 9.4,
  FLIP_ACCEL = 8.6,
  WHIP_ACCEL = 13,
  HYPER_MAX = 8.5,
  TRICK_NAMES = [``, `Superman`, `No-hander`, `Tailwhip`],
  TRICK_PREFIXES = [``, ``, `Double `, `Triple `, `Quad `],
  PROBE_PAD = 0.34,
  GROUND_RADIUS = 0.6,
  AIR_RADIUS = 0.28,
  CLIMB_TIME = 2.2,
  CLIMB_SPEED = 6.4,
  MAX_WALK_SPEED = 5.6,
  PROBE_RESULT = { floor: 0, blocked: !1, roof: !1, hall: null, ceil: 1 / 0 },
  TRICK_INPUT = { steer: 0, throttle: 0, brake: 0, trick: 0, trickPressed: !1 },
  Bike = class {
    constructor() {
      this.reset();
    }
    reset() {
      let e = worldLayout.bike;
      (this.gx = e.gx),
        (this.gz = e.gz),
        (this.heading = e.heading),
        (this.y = this.groundAt(this.gx, this.gz)),
        (this.vy = 0),
        (this.speed = 0),
        (this.steer = 0),
        (this.lean = 0),
        (this.pitch = 0),
        (this.grounded = !0),
        (this.coyote = 0),
        (this.airTime = 0),
        (this.wheel = 0),
        (this.crank = 0),
        (this.bob = 0),
        (this.squash = 0),
        (this.onRoof = !1),
        (this.hall = null),
        (this.bump = 0),
        (this.landed = 0),
        (this.jumped = !1),
        (this.distance = 0),
        (this.auto = !1),
        (this.wings = !1),
        (this.flying = !1),
        (this.climbing = !1),
        (this.flap = 0),
        (this.roadT = 0),
        (this.wingsFolded = !1),
        (this.spin = 0),
        (this.flip = 0),
        (this.spinV = 0),
        (this.flipV = 0),
        (this.whip = 0),
        (this.pose = 0),
        (this.poseHeld = [0, 0, 0, 0]),
        (this.poseCount = 0),
        (this.airTop = 0),
        (this.airRoof = !1),
        (this.trick = null),
        (this.bail = 0),
        (this.gv = 0),
        (this.launched = !1),
        (this.lifting = !1),
        (this.hyper = 0),
        (this.hyperK = 0),
        (this.walking = !1),
        (this.stride = 0),
        (this.back = !1),
        (this.scramble = !1),
        (this.climbT = 0),
        (this.wallT = 0),
        (this.kicks = 0),
        (this.flipArm = !1),
        (this.park = null),
        (this.wx = 0),
        (this.wz = 0),
        (this.fx = 0),
        (this.fz = -1),
        this.syncWorld();
    }
    takeOff(e) {
      (this.vy = Math.max(this.vy, e)), (this.grounded = !1), (this.lifting = !0);
    }
    setWalking(e) {
      return e === this.walking || this.auto || !this.grounded || (e && (this.wings || this.bail > 0))
        ? !1
        : (this.syncWorld(),
          e
            ? ((this.park = {
                x: this.wx - this.fz * 0.55,
                y: this.y,
                z: this.wz + this.fx * 0.55,
                yaw: -this.worldHeading,
                snap: !1,
              }),
              (this.speed = Math.min(this.speed, 2)),
              (this.hyper = 0),
              (this.back = !1),
              (this.stride = 0))
            : ((this.park.snap =
                Math.hypot(this.park.x - this.wx, this.park.z - this.wz) > 7 ||
                Math.abs(this.park.y - this.y) > 1.5),
              (this.speed = 0)),
          (this.walking = e),
          (this.steer = 0),
          (this.lean = 0),
          (this.spin = 0),
          (this.flip = 0),
          (this.whip = 0),
          (this.gv = 0),
          (this.pose = 0),
          (this.scramble = !1),
          (this.climbT = 0),
          (this.wallT = 0),
          (this.kicks = 0),
          !0);
    }
    walk(e, t) {
      (this.landed = 0),
        (this.bump = 0),
        (this.jumped = !1),
        (this.launched = !1),
        (this.sprinting = !1),
        (this.steer = damp(this.steer, t.steer, 10, e)),
        (this.heading += this.steer * 2.9 * e * (this.grounded ? 1 : 0.3)),
        this.hyper > 0 && (this.hyper = 0),
        this.bail > 0 && (this.bail = Math.max(0, this.bail - e)),
        (this.hyperK = damp(this.hyperK, 0, 2.2, e));
      let n = t.brake > 0 && !(t.throttle > 0),
        r = t.throttle > 0 ? (t.trick > 0 ? MAX_WALK_SPEED : 3) : n ? 1.5 : 0;
      this.grounded && n !== this.back && (this.speed > 0.15 ? (r = 0) : (this.back = n)),
        this.grounded || (r = this.speed);
      let i = this.speed,
        a = r > i ? 9 : 13;
      this.speed = clamp(i + clamp(r - i, -a * e, a * e), 0, MAX_WALK_SPEED);
      let o = this.back ? -1 : 1;
      this.grounded ? (this.coyote = 0.12) : (this.coyote -= e),
        t.jumpPressed && this.coyote > 0
          ? ((this.vy = 8.4),
            (this.grounded = !1),
            (this.lifting = !0),
            (this.coyote = 0),
            (this.jumped = !0),
            (this.airRoof = this.onRoof),
            (this.flipArm = !1))
          : t.jumpPressed &&
            !this.grounded &&
            this.wallT > 0 &&
            this.kicks < 4 &&
            ((this.heading += Math.PI),
            (this.steer = 0),
            (this.vy = 8),
            (this.speed = MAX_WALK_SPEED),
            (this.back = !1),
            (this.wallT = 0),
            this.kicks++,
            (this.scramble = !1),
            (this.jumped = !0),
            (this.flipArm = !1)),
        this.scramble && (this.speed = Math.max(this.speed, 3));
      let s = this.speed * e,
        c = Math.max(1, Math.ceil(s / 0.3)),
        l = (Math.cos(this.heading) * s * o) / c,
        u = (Math.sin(this.heading) * s * o) / c,
        d = this.grounded ? (this.onRoof ? 1.35 : GROUND_RADIUS) : AIR_RADIUS;
      this.shut(this.gx, this.gz, d) && this.unstick(d);
      let f = !1;
      for (let t = 0; t < c; t++)
        if (!this.shut(this.gx + l, this.gz + u, d)) (this.gx += l), (this.gz += u);
        else if (((f = !0), !this.shut(this.gx + l, this.gz, d)))
          (this.gx += l), (this.speed *= 1 - Math.min(0.9, 4 * e));
        else if (!this.shut(this.gx, this.gz + u, d))
          (this.gz += u), (this.speed *= 1 - Math.min(0.9, 4 * e));
        else {
          this.speed *= 0.5;
          break;
        }
      (this.distance += s),
        this.grounded
          ? ((this.wallT = 0), (this.climbT = 0), (this.kicks = 0))
          : (this.wallT = f && o > 0 ? 0.18 : Math.max(0, this.wallT - e));
      let p = this.probe(this.gx, this.gz, this.y, d),
        m = p.floor,
        h = p.ceil;
      if (
        ((this.hall = p.hall && this.y < p.hall.under ? p.hall : null),
        (this.onRoof = p.roof && this.grounded),
        this.grounded &&
          (m < this.y - 0.7
            ? ((this.grounded = !1), (this.vy = 0), (this.airRoof = p.roof))
            : ((this.y += (m - this.y) * Math.min(1, 22 * e)), (this.vy = 0))),
        this.grounded)
      )
        (this.airTime = 0),
          (this.scramble = !1),
          (this.spin = damp(this.spin, 0, 16, e)),
          (this.flip = damp(this.flip, 0, 16, e)),
          (this.whip = 0),
          (this.spinV = 0),
          (this.flipV = 0),
          (this.pose = 0);
      else {
        this.lifting &&= ((this.y = Math.max(this.y, m)), !1);
        let n = t.jump > 0;
        if (
          ((this.scramble = this.wallT > 0 && t.throttle > 0 && this.climbT < CLIMB_TIME && this.vy > -9),
          this.scramble)
        )
          (this.climbT += e), (this.vy = Math.min(CLIMB_SPEED, Math.max(this.vy, 0) + 45 * e));
        else {
          let t = this.vy > 0 ? (n ? GRAVITY * 0.55 : GRAVITY) : n ? GRAVITY * 0.42 : GRAVITY * 0.9;
          this.vy = Math.max(this.vy - t * e, n ? -9 : -30);
        }
        (this.y += this.vy * e),
          this.y + 1.75 > h - 0.05 && ((this.y = h - 0.05 - awningDepth), this.vy > 0 && (this.vy = -0.5)),
          (this.airTime += e),
          this.airTime <= e * 1.5 && (this.airTop = this.y),
          (this.airTop = Math.max(this.airTop, this.y)),
          t.throttle > 0 || (this.flipArm = !0);
        let r = !this.scramble && this.wallT <= 0;
        (TRICK_INPUT.steer = r ? t.steer : 0),
          (TRICK_INPUT.throttle = r && this.flipArm ? t.throttle : 0),
          (TRICK_INPUT.brake = r ? t.brake : 0),
          this.tricks(e, TRICK_INPUT, m),
          this.y <= m &&
            ((this.landed = -this.vy),
            (this.squash = Math.min(1, this.landed / 14)),
            (this.y = m),
            (this.vy = 0),
            (this.grounded = !0),
            this.land(m),
            (this.airTime = 0),
            (this.scramble = !1));
      }
      (this.flying = !1),
        (this.climbing = !1),
        (this.wingsFolded = !1),
        (this.gv = 0),
        (this.pitch = damp(this.pitch, 0, 10, e)),
        (this.lean = damp(this.lean, 0, 8, e)),
        (this.squash = damp(this.squash, 0, 7, e)),
        (this.bob = -this.squash * 0.1),
        this.grounded &&
          (this.stride += (o * this.speed * e * (Math.PI / 2)) / Math.min(0.34, 0.2 + 0.03 * this.speed)),
        this.syncWorld();
    }
    groundAt(e, t) {
      return probeFoot(e, t, -1e4, 0, PROBE_RESULT).floor;
    }
    probe(e, t, n, r) {
      let i = isBlocked(e, t, n, r, PROBE_PAD);
      return probeFoot(e, t, n, r, PROBE_RESULT), (PROBE_RESULT.blocked = PROBE_RESULT.blocked || i), PROBE_RESULT;
    }
    shut(e, t, n) {
      return isBlocked(e, t, this.y, n, PROBE_PAD);
    }
    unstick(e) {
      for (let t = 0.06; t < 1.5; t *= 1.4)
        for (let n = 0; n < 12; n++) {
          let r = this.heading + Math.PI + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * (Math.PI / 6),
            i = this.gx + Math.cos(r) * t,
            a = this.gz + Math.sin(r) * t;
          if (!this.shut(i, a, e)) {
            (this.gx = i), (this.gz = a);
            return;
          }
        }
    }
    sidestep(e, t, n, r, i, a) {
      let o = Math.abs(e) > Math.abs(t),
        s = +!o,
        c = +!!o,
        l = (o ? t : e) >= 0 ? 1 : -1;
      for (let o = 1; o <= 4; o++)
        for (let u = 0; u < 2; u++) {
          let d = u ? -l : l,
            f = d * o * 0.22,
            p = this.gx + s * f,
            m = this.gz + c * f;
          if (this.shut(p, m, i) || this.shut(p + n, m + r, i) || this.shut(p + e * 0.9, m + t * 0.9, i))
            continue;
          let h = d * Math.min(Math.abs(f), Math.max(a, 0.04) * 1.3);
          if (!this.shut(this.gx + s * h, this.gz + c * h, i))
            return (this.gx += s * h), (this.gz += c * h), !0;
        }
      return !1;
    }
    update(quantizeToGrid1, t) {
      if (
        (this.walking && this.auto && ((this.walking = !1), this.park && (this.park.snap = !0)), this.walking)
      )
        return this.walk(quantizeToGrid1, t);
      (this.landed = 0), (this.bump = 0), (this.jumped = !1), (this.launched = !1);
      let n = t.steer;
      this.auto && (n = 0), (this.steer = damp(this.steer, n, n === 0 ? 7 : 5.5, quantizeToGrid1));
      let r = this.speed,
        i = (2.5 - 1.05 * smoothstep(4, 16, r)) * Math.max(clamp(r / 2.2, 0, 1), Math.abs(n) > 0.1 ? 0.28 : 0);
      if (
        ((this.heading += this.steer * i * quantizeToGrid1 * (this.grounded ? 1 : this.wings ? 0.9 : 0.3)),
        this.grounded && Math.abs(n) < 0.05 && r > 1 && !this.onRoof)
      ) {
        let t = Math.round(this.heading / (Math.PI / 2)) * (Math.PI / 2),
          n = angleDiff(this.heading, t);
        Math.abs(n) < 0.5 && (this.heading += n * Math.min(1, 1.6 * quantizeToGrid1)), this.centreInLane(quantizeToGrid1, t);
      }
      this.hyper > 0 && (this.hyper = Math.max(0, this.hyper - quantizeToGrid1)),
        (this.hyperK = damp(this.hyperK, +(this.hyper > 0), this.hyper > 0 ? 5 : 2.2, quantizeToGrid1)),
        this.bail > 0 && (this.bail = Math.max(0, this.bail - quantizeToGrid1));
      let a = 1 + 0.8 * this.hyperK,
        o = this.wings && !this.grounded && !this.auto,
        s = !this.grounded && !this.wings,
        c = (o ? 15 : CRUISE_SPEED) * a;
      t.throttle > 0 && !s && (c = (o ? 25 : THROTTLE_SPEED) * a),
        t.brake > 0 && !s && (c = o ? 7 : 0),
        s && !this.auto && (c = Math.max(r, CRUISE_SPEED * 0.8));
      let l = !!this.hall && this.hall.theme === `gallery` && this.grounded && !this.auto;
      l && (c *= 0.55),
        this.auto && (c = this.autoSpeed ?? 0),
        (this.sprinting = this.grounded && t.throttle > 0 && !this.auto && r > 4);
      let u = this.pitch,
        d =
          (c > r ? (this.grounded ? 5.2 : o ? 6 : 1.5) : t.brake > 0 ? 11 : l ? 9 : 3.2) *
          (1 + 1.2 * this.hyperK);
      (this.speed += clamp(c - r, -d * quantizeToGrid1, d * quantizeToGrid1)),
        this.grounded && (this.speed -= Math.sin(u) * (this.onRoof ? 2 : 6.5) * quantizeToGrid1),
        (this.speed = clamp(this.speed, 0, 32)),
        this.grounded ? (this.coyote = 0.12) : (this.coyote -= quantizeToGrid1),
        t.jumpPressed &&
          this.coyote > 0 &&
          !this.auto &&
          ((this.vy = (this.wings ? 7.5 : JUMP_SPEED) * (1 + 0.12 * this.hyperK)),
          (this.airRoof = this.onRoof),
          (this.grounded = !1),
          (this.lifting = !0),
          (this.coyote = 0),
          (this.jumped = !0));
      let f = this.speed * quantizeToGrid1,
        p = Math.max(1, Math.ceil(f / 0.3)),
        m = Math.cos(this.heading),
        h = Math.sin(this.heading),
        g = (m * f) / p,
        _ = (h * f) / p,
        v = this.grounded ? (this.onRoof ? 1.35 : GROUND_RADIUS) : AIR_RADIUS;
      this.shut(this.gx, this.gz, v) && this.unstick(v);
      for (let t = 0; t < p; t++) {
        if (!this.shut(this.gx + g, this.gz + _, v)) {
          (this.gx += g), (this.gz += _);
          continue;
        }
        let t = !this.shut(this.gx + g, this.gz, v),
          r = !this.shut(this.gx, this.gz + _, v),
          i = Math.abs(m) > Math.abs(h);
        if (!(i ? t : r) && !this.auto && this.sidestep(m, h, g, _, v, f / p)) continue;
        let a;
        if (t && (!r || i))
          (this.gx += g),
            (a = m >= 0 ? 0 : Math.PI),
            (this.bump = Math.max(this.bump, Math.abs(h) * this.speed));
        else if (r)
          (this.gz += _),
            (a = h >= 0 ? Math.PI / 2 : -Math.PI / 2),
            (this.bump = Math.max(this.bump, Math.abs(m) * this.speed));
        else {
          (this.bump = Math.max(this.bump, this.speed)), (this.speed *= 0.5);
          let t = Math.abs(n) > 0.1 ? Math.sign(n) : 0;
          for (let e = 1; e <= 5 && !t; e++) {
            let n = Math.cos(e * 0.5236),
              r = Math.sin(e * 0.5236),
              i = !this.shut(this.gx + (m * n - h * r) * 0.75, this.gz + (h * n + m * r) * 0.75, v);
            i === !this.shut(this.gx + (m * n + h * r) * 0.75, this.gz + (h * n - m * r) * 0.75, v)
              ? i && (t = this.turnSide || 1)
              : (t = i ? 1 : -1);
          }
          (this.turnSide = t || this.turnSide || 1), (this.heading += this.turnSide * 5.5 * quantizeToGrid1);
          break;
        }
        let o = angleDiff(this.heading, a);
        (this.heading += o * Math.min(1, 9 * quantizeToGrid1)),
          (this.speed *= 1 - Math.min(0.9, Math.abs(Math.sin(o)) * 6 * quantizeToGrid1));
      }
      this.distance += f;
      let y = this.probe(this.gx, this.gz, this.y, v),
        b = y.floor,
        S = y.ceil,
        C = y.roof;
      if (
        ((this.hall = y.hall && this.y < y.hall.under ? y.hall : null),
        (this.onRoof = y.roof && this.grounded),
        this.grounded)
      ) {
        let t = this.y + this.gv * quantizeToGrid1 - 0.5 * GRAVITY * quantizeToGrid1 * quantizeToGrid1;
        if (b < this.y - 0.7)
          (this.grounded = !1), (this.vy = this.gv > 2 ? this.gv : Math.min(this.vy, 0)), (this.airRoof = C);
        else if (this.gv > 2.4 && t - b > 0.06 && !this.auto)
          (this.grounded = !1),
            (this.vy = this.gv * 1.12 + 0.6),
            (this.y = t),
            (this.airRoof = C),
            (this.launched = !0);
        else {
          let t = this.y;
          (this.y += (b - this.y) * Math.min(1, 22 * quantizeToGrid1)),
            (this.gv = damp(this.gv, (this.y - t) / Math.max(quantizeToGrid1, 1e-4), 16, quantizeToGrid1)),
            (this.vy = 0);
        }
      }
      if (this.grounded)
        (this.airTime = 0),
          (this.spin = damp(this.spin, 0, 16, quantizeToGrid1)),
          (this.flip = damp(this.flip, 0, 16, quantizeToGrid1)),
          (this.whip = damp(this.whip, 0, 16, quantizeToGrid1)),
          (this.spinV = 0),
          (this.flipV = 0),
          (this.pose = 0);
      else {
        this.lifting &&= ((this.y = Math.max(this.y, b)), !1);
        let n = t.jump > 0 && !this.auto;
        if (this.wings) {
          let t = this.groundAt(this.gx, this.gz) + 85,
            r = n ? 26 * clamp((t - this.y) / 14, 0, 1) : 0;
          (this.vy += (r - 9) * quantizeToGrid1),
            (this.vy = clamp(this.vy, -5.5, 10)),
            (this.flap += quantizeToGrid1 * (n ? 10.5 : 2.4)),
            (this.climbing = n);
        } else {
          let t = this.vy > 0 ? (n ? GRAVITY * 0.55 : GRAVITY) : n ? GRAVITY * 0.42 : GRAVITY * 0.9;
          (this.vy -= t * quantizeToGrid1), (this.vy = Math.max(this.vy, n ? -9 : -30));
        }
        (this.y += this.vy * quantizeToGrid1),
          this.y + 1.75 > S - 0.05 && ((this.y = S - 0.05 - awningDepth), this.vy > 0 && (this.vy = -0.5)),
          (this.airTime += quantizeToGrid1),
          this.airTime <= quantizeToGrid1 * 1.5 && (this.airTop = this.y),
          (this.airTop = Math.max(this.airTop, this.y)),
          this.tricks(quantizeToGrid1, t, b),
          this.y <= b &&
            ((this.landed = -this.vy),
            (this.squash = Math.min(1, this.landed / 14)),
            (this.y = b),
            (this.vy = 0),
            (this.grounded = !0),
            (this.gv = 0),
            this.land(b),
            (this.airTime = 0));
      }
      (this.wingsFolded = !1),
        this.wings &&
          !this.auto &&
          (this.grounded && !C
            ? ((this.roadT += quantizeToGrid1),
              this.roadT > 0.16 && ((this.wings = !1), (this.wingsFolded = !0), (this.roadT = 0)))
            : (this.roadT = 0)),
        (this.flying = this.wings && !this.grounded),
        this.flying || (this.climbing = !1);
      let w = this.probe(this.gx + m * 0.6, this.gz + h * 0.6, this.y + 0.3, 0.9).floor,
        T = this.probe(this.gx - m * 0.6, this.gz - h * 0.6, this.y + 0.3, 0.9).floor,
        E = this.grounded ? Math.atan2(clamp(w - T, -1.2, 1.2), 1.2) : clamp(this.vy * 0.035, -0.5, 0.45);
      (this.pitch = damp(this.pitch, E, this.grounded ? 10 : 4, quantizeToGrid1)),
        (this.lean = damp(
          this.lean,
          this.steer * clamp(this.speed / 9, 0, 1.3) * (this.flying ? 0.62 : 0.42),
          8,
          quantizeToGrid1,
        )),
        (this.squash = damp(this.squash, 0, 7, quantizeToGrid1)),
        (this.wheel += (this.speed * quantizeToGrid1) / WHEEL_RADIUS);
      let D = (this.grounded || this.flying) && c >= r - 0.5 && c > 0.5;
      D && (this.crank += clamp(this.speed * 0.62, 2, 9) * quantizeToGrid1),
        (this.bob = -this.squash * 0.1 + (D ? Math.sin(this.crank * 2) * 0.008 : 0)),
        this.syncWorld();
    }
    tricks(e, t, n) {
      let r = !this.auto && !this.wings && this.airTime > 0.1 && (this.y - n > 0.8 || this.airTime > 0.3),
        i = (e, t, n) => {
          let r = e - Math.round(e / TAU) * TAU;
          return clamp(-r * 16, -n, n) || 0;
        },
        a = this.vy < -1 && this.y - n < -this.vy * 0.26,
        o = a ? 2.2 : 1,
        s = r && !a && Math.abs(t.steer) > 0.4 ? Math.sign(t.steer) * SPIN_ACCEL : i(this.spin, this.spinV, SPIN_ACCEL * o),
        c = r && !a ? +(t.brake > 0) - (t.throttle > 0) : 0,
        l = c === 0 ? i(this.flip, this.flipV, FLIP_ACCEL * o) : c * FLIP_ACCEL;
      (this.spinV = damp(this.spinV, s, a ? 40 : 16, e)),
        (this.flipV = damp(this.flipV, l, a ? 40 : 16, e)),
        (this.spin += this.spinV * e),
        (this.flip += this.flipV * e),
        r && t.trickPressed && (this.poseCount++, (this.pose = ((this.poseCount - 1) % 3) + 1)),
        (!r || !t.trick) &&
          (this.pose !== 3 || Math.abs(this.whip - Math.round(this.whip / TAU) * TAU) < 0.2) &&
          (this.pose = this.pose === 3 && t.trick ? 3 : 0),
        this.pose > 0 && (this.poseHeld[this.pose] += e),
        this.pose === 3
          ? (this.whip += WHIP_ACCEL * e)
          : Math.abs(this.whip - Math.round(this.whip / TAU) * TAU) > 0.05 &&
            (this.whip += Math.min(WHIP_ACCEL * e, Math.ceil(this.whip / TAU) * TAU - this.whip));
    }
    peek() {
      let e = [],
        t = Math.trunc(this.flip / TAU + Math.sign(this.flip) * 0.12),
        n = Math.trunc(this.spin / TAU + Math.sign(this.spin) * 0.12);
      t !== 0 && e.push(TRICK_PREFIXES[Math.min(Math.abs(t), 4)] + (t > 0 ? `Backflip` : `Front flip`)),
        n !== 0 && e.push(String(360 * Math.abs(n)));
      for (let t = 1; t <= 3; t++)
        (t === 3 ? this.whip > TAU * 0.9 : this.poseHeld[t] > 0.22) && e.push(TRICK_NAMES[t]);
      return e;
    }
    land(e) {
      let t = [],
        n = 0,
        r = !0,
        i = this.spin / TAU,
        a = this.flip / TAU,
        o = Math.round(i),
        s = Math.round(a),
        c = Math.abs(i - o) * TAU;
      if (((Math.abs(a - s) * TAU > 1 || c > 1.5) && (r = !1), s !== 0)) {
        let e = Math.min(Math.abs(s), 4);
        t.push(TRICK_PREFIXES[e] + (s > 0 ? `Backflip` : `Front flip`)), (n += 120 * e * (1 + 0.25 * (e - 1)));
      }
      if (o !== 0) {
        let e = Math.abs(o);
        t.push(String(360 * e)), (n += 80 * e * (1 + 0.2 * (e - 1)));
      }
      for (let e = 1; e <= 3; e++)
        if (e === 3 ? this.whip > TAU * 0.9 : this.poseHeld[e] > 0.22) {
          let r = e === 3 ? Math.round(this.whip / TAU) : 1;
          t.push((r > 1 ? TRICK_PREFIXES[Math.min(r, 4)] : ``) + TRICK_NAMES[e]),
            (n += e === 3 ? 100 * r : 60 + 50 * Math.min(this.poseHeld[e], 2));
        }
      let l = this.airTop - e;
      t.length === 0 && l > 6.5 && this.airTime > 1.1 && (t.push(`Big air`), (n += 40)),
        t.length &&
          ((n += Math.max(0, l - 3) * 6), this.airRoof && (n *= 1.25), (n *= 1 + 0.3 * (t.length - 1))),
        r || ((this.bail = 1), (this.speed *= 0.45)),
        (this.trick =
          t.length || !r
            ? {
                names: t,
                points: r ? Math.round(n / 10) * 10 : 0,
                clean: r,
                combo: t.length,
                drop: l,
                roof: this.airRoof,
              }
            : null),
        (this.spin = (i - o) * TAU),
        (this.flip = (a - s) * TAU),
        (this.whip -= Math.round(this.whip / TAU) * TAU),
        (this.spinV = 0),
        (this.flipV = 0),
        (this.pose = 0),
        (this.poseCount = 0),
        (this.poseHeld = [0, 0, 0, 0]),
        (this.airRoof = !1);
    }
    centreInLane(t, n) {
      let r = e(this.gx),
        i = quantizeToGrid2(this.gz),
        a = cachedCurve1(r),
        o = cachedCurve1(r + 1),
        s = cachedCurve2(i),
        c = cachedCurve2(i + 1),
        l = this.gx > a + cachedCurve3(r) && this.gx < o - cachedCurve3(r + 1),
        u = this.gz > s + cachedCurve4(i) && this.gz < c - cachedCurve4(i + 1),
        d = Math.abs(Math.sin(n)) > 0.5,
        f = Math.min(1, 0.55 * t * (1 + 2.2 * this.hyperK));
      if (d && !l && u) {
        let e = this.gx <= a + cachedCurve3(r) ? a : o;
        this.gx += (e - this.gx) * f * 0.6;
      } else if (!d && l && !u) {
        let e = this.gz <= s + cachedCurve4(i) ? s : c;
        this.gz += (e - this.gz) * f * 0.6;
      }
    }
    syncWorld() {
      let e = this.gx,
        t = this.gz;
      (this.wx = warpX(e, t)), (this.wz = warpZ(e, t));
      let n = 0.5,
        r = Math.cos(this.heading),
        i = Math.sin(this.heading),
        a = warpX(e + r * n, t + i * n) - this.wx,
        o = warpZ(e + r * n, t + i * n) - this.wz,
        s = Math.hypot(a, o) || 1;
      (this.fx = a / s), (this.fz = o / s), (this.worldHeading = Math.atan2(this.fz, this.fx));
    }
  };

export { CRUISE_SPEED, THROTTLE_SPEED, GRAVITY, JUMP_SPEED, TAU, SPIN_ACCEL, FLIP_ACCEL, WHIP_ACCEL, HYPER_MAX, TRICK_NAMES, TRICK_PREFIXES, PROBE_PAD, GROUND_RADIUS, AIR_RADIUS, CLIMB_TIME, CLIMB_SPEED, MAX_WALK_SPEED, PROBE_RESULT, TRICK_INPUT, Bike };
