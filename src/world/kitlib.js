/**
 * world/kitlib —— 世界生成库（从 dump 的共享 chunk 里整段救出来的手艺）。
 *
 * 这是原作把"一张手绘地图"变成"能骑进去的 3D 小镇"的全部东西：
 *   地块边界与高差 → 街道走向 → 沿街联排的房屋（屋顶、烟囱、窗格、门廊、雨篷、招牌）
 *   → 教堂与钟楼 → 广场与喷泉 → 路灯与灯串 → 篱笆、树、花丛。
 *
 * 原本它和 three 混在同一个 chunk（kit-*.js，344 KB）里；这里只保留游戏的部分，
 * three 的类改成从 vendor 导入官方实现。
 *
 * 函数名仍是压缩后的短名（$ / B / C / Ct …），每段前标了原文件行号。
 * 语义名对照见 docs/rebuild/01-symbols.md。
 */
import { BufferAttribute, BufferGeometry, Color, DataTexture, Euler, Group, Matrix3, Matrix4, Mesh, Plane, ShaderMaterial, Sphere, Texture, Vector2, Vector3, Vector4 } from "../../vendor/three.module.js";
import { buildManagedHouse, buildManagedStreetAccent, buildManagedNearHouse } from "./modelManager.js";
// 画作包：整页加载时按 ?painting= 选定的那幅画决定取景、地面与地标位置。
// 这里只依赖纯数据模块，不形成反向依赖环，见 paintings/index.js 的说明。
import { currentPainting } from "../paintings/index.js";

var t = 1001;

var r = 1003;

var o = 1006;

var l = 1009;

var u = 1010;

var d = 1011;

var f = 1012;

var p = 1013;

var m = 1014;

var h = 1015;

var g = 1016;

var _ = 1017;

var v = 1018;

var b = 35902;

var x = 35899;

var S = 1021;

var C = 1022;

var w = 1023;

var D = 1028;

var O = 1029;

var k = 1030;

var A = 1031;

var j = 1033;

var M = 33776;

var N = 33777;

var ee = 33778;

var te = 33779;

var P = 35840;

var ne = 35841;

var FORMAT_35842 = 35842;

var FORMAT_35843 = 35843;

var FORMAT_36196 = 36196;

var FORMAT_37492 = 37492;

var FORMAT_37496 = 37496;

var ce = 37488;

var le = 37489;

var FORMAT_37490 = 37490;

var FORMAT_37491 = 37491;

var FORMAT_37808 = 37808;

var FORMAT_37809 = 37809;

var FORMAT_37810 = 37810;

var FORMAT_37811 = 37811;

var FORMAT_37812 = 37812;

var FORMAT_37813 = 37813;

var FORMAT_37814 = 37814;

var FORMAT_37815 = 37815;

var FORMAT_37816 = 37816;

var FORMAT_37817 = 37817;

var FORMAT_37818 = 37818;

var FORMAT_37819 = 37819;

var FORMAT_37820 = 37820;

var FORMAT_37821 = 37821;

var FORMAT_36492 = 36492;

var FORMAT_36494 = 36494;

var FORMAT_36495 = 36495;

var FORMAT_36283 = 36283;

var FORMAT_36284 = 36284;

var FORMAT_36285 = 36285;

var FORMAT_36286 = 36286;

var SRGB_COLORSPACE = `srgb`;

var SRGB_LINEAR_COLORSPACE = `srgb-linear`;

var LINEAR_COLORSPACE = `linear`;

var SRGB_COLORSPACE2 = `srgb`;

var StaticDrawUsage = 35048;

var frustumCoordSystem = 2e3;

function createElementNS(e) {
  return document.createElementNS(`http://www.w3.org/1999/xhtml`, e);
}

function createCanvas() {
  let e = createElementNS(`canvas`);
  return (e.style.display = `block`), e;
}

var Qe = {};

function consoleLog(...e) {
  let t = `THREE.` + e.shift();
  console.log(t, ...e);
}

function formatLogArgs(e) {
  let t = e[0];
  if (typeof t == `string` && t.startsWith(`TSL:`)) {
    let t = e[1];
    t && t.isStackTrace
      ? (e[0] += ` ` + t.getLocation())
      : (e[1] = `Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`);
  }
  return e;
}

function consoleWarn(...e) {
  e = formatLogArgs(e);
  let t = `THREE.` + e.shift();
  {
    let n = e[0];
    n && n.isStackTrace ? console.warn(n.getError(t)) : console.warn(t, ...e);
  }
}

function consoleError(...e) {
  e = formatLogArgs(e);
  let t = `THREE.` + e.shift();
  {
    let n = e[0];
    n && n.isStackTrace ? console.error(n.getError(t)) : console.error(t, ...e);
  }
}

function warnOnce(...e) {
  let t = e.join(` `);
  t in Qe || ((Qe[t] = !0), consoleWarn(...e));
}

function waitForSync(e, t, n) {
  return new Promise(function (r, i) {
    function a() {
      switch (e.clientWaitSync(t, e.SYNC_FLUSH_COMMANDS_BIT, 0)) {
        case e.WAIT_FAILED:
          i();
          break;
        case e.TIMEOUT_EXPIRED:
          setTimeout(a, n);
          break;
        default:
          r();
      }
    }
    setTimeout(a, n);
  });
}

var componentMap = { 0: 0, 2: 6, 4: 4, 3: 5, 1: 1, 6: 2, 7: 7, 5: 3 };

var EventDispatcher = class {
    addEventListener(e, t) {
      this._listeners === void 0 && (this._listeners = {});
      let n = this._listeners;
      n[e] === void 0 && (n[e] = []), n[e].indexOf(t) === -1 && n[e].push(t);
    }
    hasEventListener(e, t) {
      let n = this._listeners;
      return n !== void 0 && n[e] !== void 0 && n[e].indexOf(t) !== -1;
    }
    removeEventListener(e, t) {
      let n = this._listeners;
      if (n === void 0) return;
      let r = n[e];
      if (r !== void 0) {
        let e = r.indexOf(t);
        e !== -1 && r.splice(e, 1);
      }
    }
    dispatchEvent(e) {
      let t = this._listeners;
      if (t === void 0) return;
      let n = t[e.type];
      if (n !== void 0) {
        e.target = this;
        let t = n.slice(0);
        for (let n = 0, r = t.length; n < r; n++) t[n].call(this, e);
        e.target = null;
      }
    }
  };

var DEG2RAD = 180 / Math.PI;

function previousPowerOfTwo(e) {
  return 2 ** Math.floor(Math.log(e) / Math.LN2);
}

var linearToXYZMatrix = new Matrix3().set(
    0.4123908,
    0.3575843,
    0.1804808,
    0.212639,
    0.7151687,
    0.0721923,
    0.0193308,
    0.1191948,
    0.9505322,
  );

var xyzToLinearMatrix = new Matrix3().set(
    3.2409699,
    -1.5373832,
    -0.4986108,
    -0.9692436,
    1.8759675,
    0.0415551,
    0.0556301,
    -0.203977,
    1.0569715,
  );

function createColorManagement() {
  let e = {
      enabled: !0,
      workingColorSpace: SRGB_LINEAR_COLORSPACE,
      spaces: {},
      convert: function (e, t, n) {
        return (
          this.enabled === !1 ||
            t === n ||
            !t ||
            !n ||
            (this.spaces[t].transfer === `srgb` && ((e.r = linearToSRGB(e.r)), (e.g = linearToSRGB(e.g)), (e.b = linearToSRGB(e.b))),
            this.spaces[t].primaries !== this.spaces[n].primaries &&
              (e.applyMatrix3(this.spaces[t].toXYZ), e.applyMatrix3(this.spaces[n].fromXYZ)),
            this.spaces[n].transfer === `srgb` && ((e.r = sRGBToLinear(e.r)), (e.g = sRGBToLinear(e.g)), (e.b = sRGBToLinear(e.b)))),
          e
        );
      },
      workingToColorSpace: function (e, t) {
        return this.convert(e, this.workingColorSpace, t);
      },
      colorSpaceToWorking: function (e, t) {
        return this.convert(e, t, this.workingColorSpace);
      },
      getPrimaries: function (e) {
        return this.spaces[e].primaries;
      },
      getTransfer: function (e) {
        return e === `` ? LINEAR_COLORSPACE : this.spaces[e].transfer;
      },
      getToneMappingMode: function (e) {
        return this.spaces[e].outputColorSpaceConfig.toneMappingMode || `standard`;
      },
      getLuminanceCoefficients: function (e, t = this.workingColorSpace) {
        return e.fromArray(this.spaces[t].luminanceCoefficients);
      },
      define: function (e) {
        Object.assign(this.spaces, e);
      },
      _getMatrix: function (e, t, n) {
        return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ);
      },
      _getDrawingBufferColorSpace: function (e) {
        return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace;
      },
      _getUnpackColorSpace: function (e = this.workingColorSpace) {
        return this.spaces[e].workingColorSpaceConfig.unpackColorSpace;
      },
    },
    t = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06],
    n = [0.2126, 0.7152, 0.0722],
    r = [0.3127, 0.329];
  return (
    e.define({
      [SRGB_LINEAR_COLORSPACE]: {
        primaries: t,
        whitePoint: r,
        transfer: LINEAR_COLORSPACE,
        toXYZ: linearToXYZMatrix,
        fromXYZ: xyzToLinearMatrix,
        luminanceCoefficients: n,
        workingColorSpaceConfig: { unpackColorSpace: SRGB_COLORSPACE },
        outputColorSpaceConfig: { drawingBufferColorSpace: SRGB_COLORSPACE },
      },
      [SRGB_COLORSPACE]: {
        primaries: t,
        whitePoint: r,
        transfer: SRGB_COLORSPACE2,
        toXYZ: linearToXYZMatrix,
        fromXYZ: xyzToLinearMatrix,
        luminanceCoefficients: n,
        outputColorSpaceConfig: { drawingBufferColorSpace: SRGB_COLORSPACE },
      },
    }),
    e
  );
}

var colorManagement = createColorManagement();

function linearToSRGB(e) {
  return e < 0.04045 ? e * 0.0773993808 : (e * 0.9478672986 + 0.0521327014) ** 2.4;
}

function sRGBToLinear(e) {
  return e < 0.0031308 ? e * 12.92 : 1.055 * e ** 0.41666 - 0.055;
}

var BitField = class {
    constructor() {
      this.mask = 1;
    }
    set(e) {
      this.mask = (1 << e) >>> 0;
    }
    enable(e) {
      this.mask |= 1 << e;
    }
    enableAll() {
      this.mask = -1;
    }
    toggle(e) {
      this.mask ^= 1 << e;
    }
    disable(e) {
      this.mask &= ~(1 << e);
    }
    disableAll() {
      this.mask = 0;
    }
    test(e) {
      return (this.mask & e.mask) !== 0;
    }
    isEnabled(e) {
      return !!(this.mask & (1 << e));
    }
  };

var hn = { type: `move` };

var XRController = class {
    constructor() {
      (this._targetRay = null), (this._grip = null), (this._hand = null);
    }
    getHandSpace() {
      return (
        this._hand === null &&
          ((this._hand = new Group()),
          (this._hand.matrixAutoUpdate = !1),
          (this._hand.visible = !1),
          (this._hand.joints = {}),
          (this._hand.inputState = { pinching: !1 })),
        this._hand
      );
    }
    getTargetRaySpace() {
      return (
        this._targetRay === null &&
          ((this._targetRay = new Group()),
          (this._targetRay.matrixAutoUpdate = !1),
          (this._targetRay.visible = !1),
          (this._targetRay.hasLinearVelocity = !1),
          (this._targetRay.linearVelocity = new Vector3()),
          (this._targetRay.hasAngularVelocity = !1),
          (this._targetRay.angularVelocity = new Vector3())),
        this._targetRay
      );
    }
    getGripSpace() {
      return (
        this._grip === null &&
          ((this._grip = new Group()),
          (this._grip.matrixAutoUpdate = !1),
          (this._grip.visible = !1),
          (this._grip.hasLinearVelocity = !1),
          (this._grip.linearVelocity = new Vector3()),
          (this._grip.hasAngularVelocity = !1),
          (this._grip.angularVelocity = new Vector3()),
          (this._grip.eventsEnabled = !1)),
        this._grip
      );
    }
    dispatchEvent(e) {
      return (
        this._targetRay !== null && this._targetRay.dispatchEvent(e),
        this._grip !== null && this._grip.dispatchEvent(e),
        this._hand !== null && this._hand.dispatchEvent(e),
        this
      );
    }
    connect(e) {
      if (e && e.hand) {
        let t = this._hand;
        if (t) for (let n of e.hand.values()) this._getHandJoint(t, n);
      }
      return this.dispatchEvent({ type: `connected`, data: e }), this;
    }
    disconnect(e) {
      return (
        this.dispatchEvent({ type: `disconnected`, data: e }),
        this._targetRay !== null && (this._targetRay.visible = !1),
        this._grip !== null && (this._grip.visible = !1),
        this._hand !== null && (this._hand.visible = !1),
        this
      );
    }
    update(e, t, n) {
      let r = null,
        i = null,
        a = null,
        o = this._targetRay,
        s = this._grip,
        c = this._hand;
      if (e && t.session.visibilityState !== `visible-blurred`) {
        if (c && e.hand) {
          a = !0;
          for (let r of e.hand.values()) {
            let e = t.getJointPose(r, n),
              i = this._getHandJoint(c, r);
            e !== null &&
              (i.matrix.fromArray(e.transform.matrix),
              i.matrix.decompose(i.position, i.quaternion, i.scale),
              (i.matrixWorldNeedsUpdate = !0),
              (i.jointRadius = e.radius)),
              (i.visible = e !== null);
          }
          let r = c.joints[`index-finger-tip`],
            i = c.joints[`thumb-tip`],
            o = r.position.distanceTo(i.position);
          c.inputState.pinching && o > 0.025
            ? ((c.inputState.pinching = !1),
              this.dispatchEvent({ type: `pinchend`, handedness: e.handedness, target: this }))
            : !c.inputState.pinching &&
              o <= 0.015 &&
              ((c.inputState.pinching = !0),
              this.dispatchEvent({ type: `pinchstart`, handedness: e.handedness, target: this }));
        } else
          s !== null &&
            e.gripSpace &&
            ((i = t.getPose(e.gripSpace, n)),
            i !== null &&
              (s.matrix.fromArray(i.transform.matrix),
              s.matrix.decompose(s.position, s.quaternion, s.scale),
              (s.matrixWorldNeedsUpdate = !0),
              i.linearVelocity
                ? ((s.hasLinearVelocity = !0), s.linearVelocity.copy(i.linearVelocity))
                : (s.hasLinearVelocity = !1),
              i.angularVelocity
                ? ((s.hasAngularVelocity = !0), s.angularVelocity.copy(i.angularVelocity))
                : (s.hasAngularVelocity = !1),
              s.eventsEnabled && s.dispatchEvent({ type: `gripUpdated`, data: e, target: this })));
        o !== null &&
          ((r = t.getPose(e.targetRaySpace, n)),
          r === null && i !== null && (r = i),
          r !== null &&
            (o.matrix.fromArray(r.transform.matrix),
            o.matrix.decompose(o.position, o.quaternion, o.scale),
            (o.matrixWorldNeedsUpdate = !0),
            r.linearVelocity
              ? ((o.hasLinearVelocity = !0), o.linearVelocity.copy(r.linearVelocity))
              : (o.hasLinearVelocity = !1),
            r.angularVelocity
              ? ((o.hasAngularVelocity = !0), o.angularVelocity.copy(r.angularVelocity))
              : (o.hasAngularVelocity = !1),
            this.dispatchEvent(hn)));
      }
      return (
        o !== null && (o.visible = r !== null),
        s !== null && (s.visible = i !== null),
        c !== null && (c.visible = a !== null),
        this
      );
    }
    _getHandJoint(e, t) {
      if (e.joints[t.jointName] === void 0) {
        let n = new Group();
        (n.matrixAutoUpdate = !1), (n.visible = !1), (e.joints[t.jointName] = n), e.add(n);
      }
      return e.joints[t.jointName];
    }
  };

var Uint16BufferAttribute = class extends BufferAttribute {
    constructor(e, t, n) {
      super(new Uint16Array(e), t, n);
    }
  };

var Uint32BufferAttribute = class extends BufferAttribute {
    constructor(e, t, n) {
      super(new Uint32Array(e), t, n);
    }
  };

var Float32BufferAttribute = class extends BufferAttribute {
    constructor(e, t, n) {
      super(new Float32Array(e), t, n);
    }
  };

var Wr = new Sphere();

var Gr = new Vector2(0.5, 0.5);

var Kr = new Vector3();

var Frustum = class {
    constructor(e = new Plane(), t = new Plane(), n = new Plane(), r = new Plane(), i = new Plane(), a = new Plane()) {
      this.planes = [e, t, n, r, i, a];
    }
    set(e, t, n, r, i, a) {
      let o = this.planes;
      return o[0].copy(e), o[1].copy(t), o[2].copy(n), o[3].copy(r), o[4].copy(i), o[5].copy(a), this;
    }
    copy(e) {
      let t = this.planes;
      for (let n = 0; n < 6; n++) t[n].copy(e.planes[n]);
      return this;
    }
    setFromProjectionMatrix(e, t = frustumCoordSystem, n = !1) {
      let r = this.planes,
        i = e.elements,
        a = i[0],
        o = i[1],
        s = i[2],
        c = i[3],
        l = i[4],
        u = i[5],
        d = i[6],
        f = i[7],
        p = i[8],
        m = i[9],
        h = i[10],
        g = i[11],
        _ = i[12],
        v = i[13],
        y = i[14],
        b = i[15];
      if (
        (r[0].setComponents(c - a, f - l, g - p, b - _).normalize(),
        r[1].setComponents(c + a, f + l, g + p, b + _).normalize(),
        r[2].setComponents(c + o, f + u, g + m, b + v).normalize(),
        r[3].setComponents(c - o, f - u, g - m, b - v).normalize(),
        n)
      )
        r[4].setComponents(s, d, h, y).normalize(),
          r[5].setComponents(c - s, f - d, g - h, b - y).normalize();
      else if ((r[4].setComponents(c - s, f - d, g - h, b - y).normalize(), t === 2e3))
        r[5].setComponents(c + s, f + d, g + h, b + y).normalize();
      else if (t === 2001) r[5].setComponents(s, d, h, y).normalize();
      else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: ` + t);
      return this;
    }
    intersectsObject(e) {
      if (e.boundingSphere !== void 0)
        e.boundingSphere === null && e.computeBoundingSphere(),
          Wr.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);
      else {
        let t = e.geometry;
        t.boundingSphere === null && t.computeBoundingSphere(),
          Wr.copy(t.boundingSphere).applyMatrix4(e.matrixWorld);
      }
      return this.intersectsSphere(Wr);
    }
    intersectsSprite(e) {
      return (
        Wr.center.set(0, 0, 0),
        (Wr.radius = 0.7071067811865476 + Gr.distanceTo(e.center)),
        Wr.applyMatrix4(e.matrixWorld),
        this.intersectsSphere(Wr)
      );
    }
    intersectsSphere(e) {
      let t = this.planes,
        n = e.center,
        r = -e.radius;
      for (let e = 0; e < 6; e++) if (t[e].distanceToPoint(n) < r) return !1;
      return !0;
    }
    intersectsBox(e) {
      let t = this.planes;
      for (let n = 0; n < 6; n++) {
        let r = t[n];
        if (
          ((Kr.x = r.normal.x > 0 ? e.max.x : e.min.x),
          (Kr.y = r.normal.y > 0 ? e.max.y : e.min.y),
          (Kr.z = r.normal.z > 0 ? e.max.z : e.min.z),
          r.distanceToPoint(Kr) < 0)
        )
          return !1;
      }
      return !0;
    }
    containsPoint(e) {
      let t = this.planes;
      for (let n = 0; n < 6; n++) if (t[n].distanceToPoint(e) < 0) return !1;
      return !0;
    }
    clone() {
      return new this.constructor().copy(this);
    }
  };

var Jr = new Matrix4();

var MultiFrustum = class e {
    constructor() {
      (this.coordinateSystem = frustumCoordSystem), (this._frustums = []), (this._count = 0);
    }
    setFromArrayCamera(e) {
      let t = e.cameras,
        n = this._frustums;
      for (let e = 0; e < t.length; e++) {
        let r = t[e];
        Jr.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse),
          n[e] === void 0 && (n[e] = new Frustum()),
          n[e].setFromProjectionMatrix(Jr, r.coordinateSystem, r.reversedDepth);
      }
      return (this._count = t.length), this;
    }
    getFrustum(e) {
      return this._frustums[e];
    }
    intersectsObject(e) {
      let t = this._frustums;
      for (let n = 0; n < this._count; n++) if (t[n].intersectsObject(e)) return !0;
      return !1;
    }
    intersectsSprite(e) {
      let t = this._frustums;
      for (let n = 0; n < this._count; n++) if (t[n].intersectsSprite(e)) return !0;
      return !1;
    }
    intersectsSphere(e) {
      let t = this._frustums;
      for (let n = 0; n < this._count; n++) if (t[n].intersectsSphere(e)) return !0;
      return !1;
    }
    intersectsBox(e) {
      let t = this._frustums;
      for (let n = 0; n < this._count; n++) if (t[n].intersectsBox(e)) return !0;
      return !1;
    }
    containsPoint(e) {
      let t = this._frustums;
      for (let n = 0; n < this._count; n++) if (t[n].containsPoint(e)) return !0;
      return !1;
    }
    copy(e) {
      this.coordinateSystem = e.coordinateSystem;
      let t = this._frustums,
        n = e._frustums;
      for (let r = 0; r < e._count; r++) t[r] === void 0 && (t[r] = new Frustum()), t[r].copy(n[r]);
      return (this._count = e._count), this;
    }
    clone() {
      return new e().copy(this);
    }
  };

var BoxGeometry = class e extends BufferGeometry {
    constructor(e = 1, t = 1, n = 1, r = 1, i = 1, a = 1) {
      super(),
        (this.type = `BoxGeometry`),
        (this.parameters = {
          width: e,
          height: t,
          depth: n,
          widthSegments: r,
          heightSegments: i,
          depthSegments: a,
        });
      let o = this;
      (r = Math.floor(r)), (i = Math.floor(i)), (a = Math.floor(a));
      let s = [],
        c = [],
        l = [],
        u = [],
        d = 0,
        f = 0;
      p(`z`, `y`, `x`, -1, -1, n, t, e, a, i, 0),
        p(`z`, `y`, `x`, 1, -1, n, t, -e, a, i, 1),
        p(`x`, `z`, `y`, 1, 1, e, n, t, r, a, 2),
        p(`x`, `z`, `y`, 1, -1, e, n, -t, r, a, 3),
        p(`x`, `y`, `z`, 1, -1, e, t, n, r, i, 4),
        p(`x`, `y`, `z`, -1, -1, e, t, -n, r, i, 5),
        this.setIndex(s),
        this.setAttribute(`position`, new Float32BufferAttribute(c, 3)),
        this.setAttribute(`normal`, new Float32BufferAttribute(l, 3)),
        this.setAttribute(`uv`, new Float32BufferAttribute(u, 2));
      function p(e, t, n, r, i, a, p, m, h, g, _) {
        let v = a / h,
          y = p / g,
          b = a / 2,
          x = p / 2,
          S = m / 2,
          C = h + 1,
          w = g + 1,
          T = 0,
          E = 0,
          FORMAT_1028 = new Vector3();
        for (let a = 0; a < w; a++) {
          let o = a * y - x;
          for (let s = 0; s < C; s++)
            (FORMAT_1028[e] = (s * v - b) * r),
              (FORMAT_1028[t] = o * i),
              (FORMAT_1028[n] = S),
              c.push(FORMAT_1028.x, FORMAT_1028.y, FORMAT_1028.z),
              (FORMAT_1028[e] = 0),
              (FORMAT_1028[t] = 0),
              (FORMAT_1028[n] = m > 0 ? 1 : -1),
              l.push(FORMAT_1028.x, FORMAT_1028.y, FORMAT_1028.z),
              u.push(s / h),
              u.push(1 - a / g),
              (T += 1);
        }
        for (let e = 0; e < g; e++)
          for (let t = 0; t < h; t++) {
            let n = d + t + C * e,
              r = d + t + C * (e + 1),
              i = d + (t + 1) + C * (e + 1),
              a = d + (t + 1) + C * e;
            s.push(n, r, a), s.push(r, i, a), (E += 6);
          }
        o.addGroup(f, E, _), (f += E), (d += T);
      }
    }
    copy(e) {
      return super.copy(e), (this.parameters = Object.assign({}, e.parameters)), this;
    }
    static fromJSON(t) {
      return new e(t.width, t.height, t.depth, t.widthSegments, t.heightSegments, t.depthSegments);
    }
  };

var PlaneGeometry = class e extends BufferGeometry {
    constructor(e = 1, t = 1, n = 1, r = 1) {
      super(),
        (this.type = `PlaneGeometry`),
        (this.parameters = { width: e, height: t, widthSegments: n, heightSegments: r });
      let i = e / 2,
        a = t / 2,
        o = Math.floor(n),
        s = Math.floor(r),
        c = o + 1,
        l = s + 1,
        u = e / o,
        d = t / s,
        f = [],
        p = [],
        m = [],
        h = [];
      for (let e = 0; e < l; e++) {
        let t = e * d - a;
        for (let n = 0; n < c; n++) {
          let r = n * u - i;
          p.push(r, -t, 0), m.push(0, 0, 1), h.push(n / o), h.push(1 - e / s);
        }
      }
      for (let e = 0; e < s; e++)
        for (let t = 0; t < o; t++) {
          let n = t + c * e,
            r = t + c * (e + 1),
            i = t + 1 + c * (e + 1),
            a = t + 1 + c * e;
          f.push(n, r, a), f.push(r, i, a);
        }
      this.setIndex(f),
        this.setAttribute(`position`, new Float32BufferAttribute(p, 3)),
        this.setAttribute(`normal`, new Float32BufferAttribute(m, 3)),
        this.setAttribute(`uv`, new Float32BufferAttribute(h, 2));
    }
    copy(e) {
      return super.copy(e), (this.parameters = Object.assign({}, e.parameters)), this;
    }
    static fromJSON(t) {
      return new e(t.width, t.height, t.widthSegments, t.heightSegments);
    }
  };

var SphereGeometry = class e extends BufferGeometry {
    constructor(e = 1, t = 32, n = 16, r = 0, i = Math.PI * 2, a = 0, o = Math.PI) {
      super(),
        (this.type = `SphereGeometry`),
        (this.parameters = {
          radius: e,
          widthSegments: t,
          heightSegments: n,
          phiStart: r,
          phiLength: i,
          thetaStart: a,
          thetaLength: o,
        }),
        (t = Math.max(3, Math.floor(t))),
        (n = Math.max(2, Math.floor(n)));
      let s = Math.min(a + o, Math.PI),
        c = 0,
        l = [],
        u = new Vector3(),
        d = new Vector3(),
        f = [],
        p = [],
        m = [],
        h = [];
      for (let f = 0; f <= n; f++) {
        let g = [],
          _ = f / n,
          v = a + _ * o,
          y = e * Math.cos(v),
          b = Math.sqrt(e * e - y * y),
          x = 0;
        f === 0 && a === 0 ? (x = 0.5 / t) : f === n && s === Math.PI && (x = -0.5 / t);
        for (let e = 0; e <= t; e++) {
          let n = e / t,
            a = r + n * i;
          (u.x = -b * Math.cos(a)),
            (u.y = y),
            (u.z = b * Math.sin(a)),
            p.push(u.x, u.y, u.z),
            d.copy(u).normalize(),
            m.push(d.x, d.y, d.z),
            h.push(n + x, 1 - _),
            g.push(c++);
        }
        l.push(g);
      }
      for (let e = 0; e < n; e++)
        for (let r = 0; r < t; r++) {
          let t = l[e][r + 1],
            i = l[e][r],
            o = l[e + 1][r],
            c = l[e + 1][r + 1];
          (e !== 0 || a > 0) && f.push(t, i, c), (e !== n - 1 || s < Math.PI) && f.push(i, o, c);
        }
      this.setIndex(f),
        this.setAttribute(`position`, new Float32BufferAttribute(p, 3)),
        this.setAttribute(`normal`, new Float32BufferAttribute(m, 3)),
        this.setAttribute(`uv`, new Float32BufferAttribute(h, 2));
    }
    copy(e) {
      return super.copy(e), (this.parameters = Object.assign({}, e.parameters)), this;
    }
    static fromJSON(t) {
      return new e(
        t.radius,
        t.widthSegments,
        t.heightSegments,
        t.phiStart,
        t.phiLength,
        t.thetaStart,
        t.thetaLength,
      );
    }
  };

function cloneUniforms(e) {
  let t = {};
  for (let n in e) {
    t[n] = {};
    for (let r in e[n]) {
      let i = e[n][r];
      if (isClonableUniform(i))
        i.isRenderTargetTexture
          ? (consoleWarn(
              `UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`,
            ),
            (t[n][r] = null))
          : (t[n][r] = i.clone());
      else if (Array.isArray(i)) {
        if (isClonableUniform(i[0])) {
          let e = [];
          for (let t = 0, n = i.length; t < n; t++) e[t] = i[t].clone();
          t[n][r] = e;
        } else t[n][r] = i.slice();
      } else t[n][r] = i;
    }
  }
  return t;
}

function mergeUniforms(e) {
  let t = {};
  for (let n = 0; n < e.length; n++) {
    let r = cloneUniforms(e[n]);
    for (let e in r) t[e] = r[e];
  }
  return t;
}

function isClonableUniform(e) {
  return (
    e &&
    (e.isColor ||
      e.isMatrix3 ||
      e.isMatrix4 ||
      e.isVector2 ||
      e.isVector3 ||
      e.isVector4 ||
      e.isTexture ||
      e.isQuaternion)
  );
}

function getOutputColorSpace(e) {
  let t = e.getRenderTarget();
  return t === null
    ? e.outputColorSpace
    : t.isXRRenderTarget === !0
      ? t.texture.colorSpace
      : colorManagement.workingColorSpace;
}

var Fi = {
  enabled: !1,
  files: {},
  add: function (e, t) {
    this.enabled !== !1 && (isBlobURL(e) || (this.files[e] = t));
  },
  get: function (e) {
    if (this.enabled !== !1 && !isBlobURL(e)) return this.files[e];
  },
  remove: function (e) {
    delete this.files[e];
  },
  clear: function () {
    this.files = {};
  },
};

function isBlobURL(e) {
  try {
    let t = e.slice(e.indexOf(`:`) + 1);
    return new URL(t).protocol === `blob:`;
  } catch {
    return !1;
  }
}

var Li = new (class {
    constructor(e, t, n) {
      let r = this,
        i = !1,
        a = 0,
        o = 0,
        s,
        c = [];
      (this.onStart = void 0),
        (this.onLoad = e),
        (this.onProgress = t),
        (this.onError = n),
        (this._abortController = null),
        (this.itemStart = function (e) {
          o++, i === !1 && r.onStart !== void 0 && r.onStart(e, a, o), (i = !0);
        }),
        (this.itemEnd = function (e) {
          a++,
            r.onProgress !== void 0 && r.onProgress(e, a, o),
            a === o && ((i = !1), r.onLoad !== void 0 && r.onLoad());
        }),
        (this.itemError = function (e) {
          r.onError !== void 0 && r.onError(e);
        }),
        (this.resolveURL = function (e) {
          return (e = e.normalize(`NFC`)), s ? s(e) : e;
        }),
        (this.setURLModifier = function (e) {
          return (s = e), this;
        }),
        (this.addHandler = function (e, t) {
          return c.push(e, t), this;
        }),
        (this.removeHandler = function (e) {
          let t = c.indexOf(e);
          return t !== -1 && c.splice(t, 2), this;
        }),
        (this.getHandler = function (e) {
          for (let t = 0, n = c.length; t < n; t += 2) {
            let n = c[t],
              r = c[t + 1];
            if ((n.global && (n.lastIndex = 0), n.test(e))) return r;
          }
          return null;
        }),
        (this.abort = function () {
          return this.abortController.abort(), (this._abortController = null), this;
        });
    }
    get abortController() {
      return (this._abortController ||= new AbortController()), this._abortController;
    }
  })();

var Ri = class {
    constructor(e) {
      (this.manager = e === void 0 ? Li : e),
        (this.crossOrigin = `anonymous`),
        (this.withCredentials = !1),
        (this.path = ``),
        (this.resourcePath = ``),
        (this.requestHeader = {}),
        (this.priority = `auto`),
        (this.cache = `default`),
        typeof __THREE_DEVTOOLS__ < `u` &&
          __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`, { detail: this }));
    }
    load() {}
    loadAsync(e, t) {
      let n = this;
      return new Promise(function (r, i) {
        n.load(e, r, t, i);
      });
    }
    parse() {}
    setCrossOrigin(e) {
      return (this.crossOrigin = e), this;
    }
    setWithCredentials(e) {
      return (this.withCredentials = e), this;
    }
    setPath(e) {
      return (this.path = e), this;
    }
    setResourcePath(e) {
      return (this.resourcePath = e), this;
    }
    setRequestHeader(e) {
      return (this.requestHeader = e), this;
    }
    setPriority(e) {
      return (this.priority = e), this;
    }
    setCache(e) {
      return (this.cache = e), this;
    }
    abort() {
      return this;
    }
  };

Ri.DEFAULT_MATERIAL_NAME = `__DEFAULT`;

var zi = new WeakMap();

var Bi = class extends Ri {
    constructor(e) {
      super(e);
    }
    load(e, t, n, r) {
      this.path !== void 0 && (e = this.path + e), (e = this.manager.resolveURL(e));
      let i = this,
        a = Fi.get(`image:${e}`);
      if (a !== void 0) {
        if (a.complete === !0)
          i.manager.itemStart(e),
            setTimeout(function () {
              t && t(a), i.manager.itemEnd(e);
            }, 0);
        else {
          let e = zi.get(a);
          e === void 0 && ((e = []), zi.set(a, e)), e.push({ onLoad: t, onError: r });
        }
        return a;
      }
      let o = createElementNS(`img`);
      function s() {
        l(), t && t(this);
        let n = zi.get(this) || [];
        for (let e = 0; e < n.length; e++) {
          let t = n[e];
          t.onLoad && t.onLoad(this);
        }
        zi.delete(this), i.manager.itemEnd(e);
      }
      function c(t) {
        l(), r && r(t), Fi.remove(`image:${e}`);
        let n = zi.get(this) || [];
        for (let e = 0; e < n.length; e++) {
          let r = n[e];
          r.onError && r.onError(t);
        }
        zi.delete(this), i.manager.itemError(e), i.manager.itemEnd(e);
      }
      function l() {
        o.removeEventListener(`load`, s, !1), o.removeEventListener(`error`, c, !1);
      }
      return (
        o.addEventListener(`load`, s, !1),
        o.addEventListener(`error`, c, !1),
        e.slice(0, 5) !== `data:` && this.crossOrigin !== void 0 && (o.crossOrigin = this.crossOrigin),
        Fi.add(`image:${e}`, o),
        i.manager.itemStart(e),
        (o.fetchPriority = this.priority),
        (o.src = e),
        o
      );
    }
  };

var TextureLoader = class extends Ri {
    constructor(e) {
      super(e);
    }
    load(e, t, n, r) {
      let i = new Texture(),
        a = new Bi(this.manager);
      return (
        a.setPriority(this.priority),
        a.setCache(this.cache),
        a.setCrossOrigin(this.crossOrigin),
        a.setPath(this.path),
        a.load(
          e,
          function (e) {
            (i.image = e), (i.needsUpdate = !0), t !== void 0 && t(i);
          },
          n,
          r,
        ),
        i
      );
    }
  };

function textureByteLength(e, t, n, r) {
  let i = textureTypeInfo(r);
  switch (n) {
    case S:
      return e * t;
    case D:
      return ((e * t) / i.components) * i.byteLength;
    case O:
      return ((e * t) / i.components) * i.byteLength;
    case k:
      return ((e * t * 2) / i.components) * i.byteLength;
    case A:
      return ((e * t * 2) / i.components) * i.byteLength;
    case C:
      return ((e * t * 3) / i.components) * i.byteLength;
    case w:
      return ((e * t * 4) / i.components) * i.byteLength;
    case j:
      return ((e * t * 4) / i.components) * i.byteLength;
    case M:
    case N:
      return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 8;
    case ee:
    case te:
      return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    case ne:
    case FORMAT_35843:
      return (Math.max(e, 16) * Math.max(t, 8)) / 4;
    case P:
    case FORMAT_35842:
      return (Math.max(e, 8) * Math.max(t, 8)) / 2;
    case FORMAT_36196:
    case FORMAT_37492:
    case ce:
    case le:
      return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 8;
    case FORMAT_37496:
    case FORMAT_37490:
    case FORMAT_37491:
      return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    case FORMAT_37808:
      return Math.floor((e + 3) / 4) * Math.floor((t + 3) / 4) * 16;
    case FORMAT_37809:
      return Math.floor((e + 4) / 5) * Math.floor((t + 3) / 4) * 16;
    case FORMAT_37810:
      return Math.floor((e + 4) / 5) * Math.floor((t + 4) / 5) * 16;
    case FORMAT_37811:
      return Math.floor((e + 5) / 6) * Math.floor((t + 4) / 5) * 16;
    case FORMAT_37812:
      return Math.floor((e + 5) / 6) * Math.floor((t + 5) / 6) * 16;
    case FORMAT_37813:
      return Math.floor((e + 7) / 8) * Math.floor((t + 4) / 5) * 16;
    case FORMAT_37814:
      return Math.floor((e + 7) / 8) * Math.floor((t + 5) / 6) * 16;
    case FORMAT_37815:
      return Math.floor((e + 7) / 8) * Math.floor((t + 7) / 8) * 16;
    case FORMAT_37816:
      return Math.floor((e + 9) / 10) * Math.floor((t + 4) / 5) * 16;
    case FORMAT_37817:
      return Math.floor((e + 9) / 10) * Math.floor((t + 5) / 6) * 16;
    case FORMAT_37818:
      return Math.floor((e + 9) / 10) * Math.floor((t + 7) / 8) * 16;
    case FORMAT_37819:
      return Math.floor((e + 9) / 10) * Math.floor((t + 9) / 10) * 16;
    case FORMAT_37820:
      return Math.floor((e + 11) / 12) * Math.floor((t + 9) / 10) * 16;
    case FORMAT_37821:
      return Math.floor((e + 11) / 12) * Math.floor((t + 11) / 12) * 16;
    case FORMAT_36492:
    case FORMAT_36494:
    case FORMAT_36495:
      return Math.ceil(e / 4) * Math.ceil(t / 4) * 16;
    case FORMAT_36283:
    case FORMAT_36284:
      return Math.ceil(e / 4) * Math.ceil(t / 4) * 8;
    case FORMAT_36285:
    case FORMAT_36286:
      return Math.ceil(e / 4) * Math.ceil(t / 4) * 16;
  }
  throw Error(`Unable to determine texture byte length for ${n} format.`);
}

function textureTypeInfo(e) {
  switch (e) {
    case l:
    case u:
      return { byteLength: 1, components: 1 };
    case f:
    case d:
    case g:
      return { byteLength: 2, components: 1 };
    case _:
    case v:
      return { byteLength: 2, components: 4 };
    case m:
    case p:
    case h:
      return { byteLength: 4, components: 1 };
    case b:
    case x:
      return { byteLength: 4, components: 3 };
  }
  throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`);
}

typeof __THREE_DEVTOOLS__ < `u` &&
  __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`, { detail: { revision: `187` } })),
  typeof window < `u` &&
    (window.__THREE__
      ? consoleWarn(`WARNING: Multiple instances of Three.js being imported.`)
      : (window.__THREE__ = `187`));

var RAD2DEG = Math.PI / 180;

// 画作包：下面四组常量原来写死《星月夜》的值，现在由当前画作的 manifest 提供。
// 必须在模块求值阶段就定下来：aspect/tanH/vfov、教堂投影、山脊表都依赖它们，
// 事后改单例对象不会让这些派生值重算，所以换画一律整页重载。
var paintingFov = {
  url: currentPainting.canvas.url || ``,
  width: currentPainting.canvas.width,
  height: currentPainting.canvas.height,
  hfov: currentPainting.canvas.hfovDeg * RAD2DEG,
  pitch: currentPainting.canvas.pitchDeg * RAD2DEG,
};

(paintingFov.aspect = paintingFov.width / paintingFov.height),
  (paintingFov.tanH = Math.tan(paintingFov.hfov / 2)),
  (paintingFov.tanV = paintingFov.tanH / paintingFov.aspect),
  (paintingFov.vfov = 2 * Math.atan(paintingFov.tanV));

var worldConstants = { ...currentPainting.world };

var landmarkAnchors = { ...currentPainting.anchors };

var wsUrl = currentPainting.ws;

var multiplayerDisabled = !/[?&]closed(&|=|$)/.test(globalThis.location ? globalThis.location.search : ``);

function hashInt3(e, t = 0, n = 0) {
  let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2654435761);
  return (
    (r ^= r >>> 15),
    (r = Math.imul(r, 2246822507)),
    (r ^= r >>> 13),
    (r = Math.imul(r, 3266489909)),
    (r ^= r >>> 16),
    r >>> 0
  );
}

function hashFloat3(e, t = 0, n = 0) {
  return hashInt3(e, t, n) / 4294967296;
}

function createRng(e) {
  return (
    (e >>>= 0),
    function () {
      e = (e + 1831565813) >>> 0;
      let t = e;
      return (
        (t = Math.imul(t ^ (t >>> 15), t | 1)),
        (t ^= t + Math.imul(t ^ (t >>> 7), t | 61)),
        ((t ^ (t >>> 14)) >>> 0) / 4294967296
      );
    }
  );
}

function valueNoise2D(e, t, n = 0) {
  let r = Math.floor(e),
    i = Math.floor(t),
    a = e - r,
    o = t - i;
  (a = a * a * a * (a * (a * 6 - 15) + 10)), (o = o * o * o * (o * (o * 6 - 15) + 10));
  let s = hashFloat3(r, i, n),
    c = hashFloat3(r + 1, i, n),
    l = hashFloat3(r, i + 1, n),
    u = hashFloat3(r + 1, i + 1, n);
  return s + (c - s) * a + (l - s) * o + (s - c - l + u) * a * o;
}

function fbm2D(e, t, n = 0, r = 3) {
  let i = 0.5,
    a = 0,
    o = 0;
  for (let s = 0; s < r; s++)
    (a += i * valueNoise2D(e, t, n + s * 101)), (o += i), (e *= 2.03), (t *= 2.03), (i *= 0.5);
  return a / o;
}

var clamp = (e, t, n) => (e < t ? t : e > n ? n : e);

var lerp = (e, t, n) => e + (t - e) * n;

var smoothstep = (e, t, n) => {
    let r = clamp((n - e) / (t - e), 0, 1);
    return r * r * (3 - 2 * r);
  };

var smootherstep = (e, t, n) => {
    let r = clamp((n - e) / (t - e), 0, 1);
    return r * r * r * (r * (r * 6 - 15) + 10);
  };

var damp = (e, t, n, r) => e + (t - e) * (1 - Math.exp(-n * r));

function angleDiff(e, t) {
  let n = (t - e) % (Math.PI * 2);
  return n > Math.PI && (n -= Math.PI * 2), n < -Math.PI && (n += Math.PI * 2), n;
}

var worldPitch = worldConstants.pitch;

var curveCache1 = new Map();

var curveCache2 = new Map();

var curveCache3 = new Map();

var curveCache4 = new Map();

function cachedCurve1(e) {
  let t = curveCache1.get(e);
  return t === void 0 && ((t = e * worldPitch + (Math.abs(e) <= 1 ? 0 : (hashFloat3(e, 11, 1) - 0.5) * 20)), curveCache1.set(e, t)), t;
}

function cachedCurve2(e) {
  let t = curveCache2.get(e);
  return (
    t === void 0 && ((t = e * worldPitch + (e >= -2 && e <= 1 ? 0 : (hashFloat3(e, 23, 2) - 0.5) * 20)), curveCache2.set(e, t)), t
  );
}

function cachedCurve3(e) {
  let t = curveCache3.get(e);
  return t === void 0 && ((t = e === 0 || hashFloat3(e, 5, 3) < 0.26 ? 5 : 3.6), curveCache3.set(e, t)), t;
}

function cachedCurve4(e) {
  let t = curveCache4.get(e);
  return t === void 0 && ((t = hashFloat3(e, 7, 4) < 0.26 ? 5 : 3.6), curveCache4.set(e, t)), t;
}

function quantizeToGrid1(e) {
  let t = Math.floor(e / worldPitch);
  return e < cachedCurve1(t) ? t-- : e >= cachedCurve1(t + 1) && t++, t;
}

function quantizeToGrid2(e) {
  let t = Math.floor(e / worldPitch);
  return e < cachedCurve2(t) ? t-- : e >= cachedCurve2(t + 1) && t++, t;
}

function churchWorldOffset(e, t) {
  return e + 12 * Math.sin(t * 0.0151 + 0.6) + 4.2 * Math.sin(t * 0.0397 + e * 0.0113 + 2.1);
}

function spireWorldOffset(e, t) {
  return t + 11 * Math.sin(e * 0.0137 + 1.9) + 4 * Math.sin(e * 0.0421 - t * 0.0127 + 0.4);
}

function solveFixedPoint(e, t, n) {
  let r = e,
    i = t;
  for (let n = 0; n < 6; n++) (r += e - churchWorldOffset(r, i)), (i += t - spireWorldOffset(r, i));
  return (n[0] = r), (n[1] = i), n;
}

var worldLayout = (() => {
  let e = { gx: 31, gz: -31 },
    t = { x: churchWorldOffset(e.gx, e.gz), z: spireWorldOffset(e.gx, e.gz) },
    n = (e, t) => {
      let n = ((2 * e) / paintingFov.width - 1) * paintingFov.tanH,
        r = (1 - (2 * t) / paintingFov.height) * paintingFov.tanV,
        i = Math.cos(paintingFov.pitch),
        a = Math.sin(paintingFov.pitch);
      return [n, r * i + a, r * a - i];
    },
    r = n(...landmarkAnchors.churchFoot),
    i = n(...landmarkAnchors.spireTip),
    a = Math.hypot(r[0], r[2]),
    o = 30 / (-r[1] / a),
    s = Math.atan2(r[0], -r[2]),
    c = { x: t.x - Math.sin(s) * o, z: t.z + Math.cos(s) * o },
    l = solveFixedPoint(c.x, c.z, [0, 0]);
  return {
    church: e,
    churchWorld: t,
    drop: 30,
    eye: 3.3,
    spireHeight: 30 + o * (i[1] / Math.hypot(i[0], i[2])),
    camWorld: c,
    camGrid: { gx: l[0], gz: l[1] },
    knoll: { gx: l[0] - 2, gz: l[1] + 12, sigma: 50 },
    bike: { gx: 0, gz: 60, heading: -Math.PI / 2 },
  };
})();

function ridgeVisibility(e, t) {
  let n = smoothstep(0.4, 0.54, fbm2D(e / 720 + 31.7, t / 720 - 12.3, 7, 2)),
    r = e / 330,
    i = (t + 560) / 240;
  return (
    (n = Math.max(n, 1 - smoothstep(0.75, 1, Math.hypot(r, i)))),
    (n *= smoothstep(240, 330, Math.hypot(e - 10, (t + 40) * 0.9))),
    n
  );
}

function knollGauss(e, t) {
  let n = worldLayout.knoll,
    r = e - n.gx,
    i = t - n.gz;
  i > 0 && (i *= 0.5);
  let a = Math.hypot(r, i) / n.sigma;
  return Math.exp(-a * a * a * a);
}

var Ya = 0;

function terrainHeight(e, t) {
  let n = 2.2 * (valueNoise2D(e / 150 + 3.3, t / 150 + 7.1, 5) - 0.5) * 2,
    r = smoothstep(380, 640, Math.hypot(e, t + 40));
  if (r > 0) {
    let i = 1 - ridgeVisibility(e, t),
      a = fbm2D(e / 480 + 5.1, t / 480 + 8.7, 13, 3);
    n += r * i * i * 30 * a * a;
  }
  return n;
}

function heightAt(e, t) {
  return terrainHeight(e, t) + Ya * knollGauss(e, t);
}

{
  let e = worldLayout.camGrid,
    t = terrainHeight(worldLayout.church.gx, worldLayout.church.gz);
  (Ya = (t + worldLayout.drop - worldLayout.eye - terrainHeight(e.gx, e.gz)) / knollGauss(e.gx, e.gz)), (worldLayout.churchY = t), (worldLayout.camY = t + worldLayout.drop);
}

var hashCache = new Map();

function cachedHash(e, t) {
  let n = e * 65536 + t,
    r = hashCache.get(n);
  if (r !== void 0) return r;
  let i = (cachedCurve1(e) + cachedCurve1(e + 1)) / 2,
    a = (cachedCurve2(t) + cachedCurve2(t + 1)) / 2,
    o = hashFloat3(e, t, 77);
  if (e === 0 && t === -1) r = `plaza`;
  else if ((e === -1 || e === 0) && t >= -2 && t <= 0) r = `town`;
  else if (knollGauss(i, a) > 0.02 || (Math.abs(e) <= 1 && t >= 1 && t <= 3)) r = `knoll`;
  else {
    let e = ridgeVisibility(i, a);
    r =
      e > 0.5
        ? e > 0.7 && o < 0.11
          ? `plaza`
          : `town`
        : Math.hypot(i - 10, a + 40) < 330
          ? o < 0.62
            ? `grove`
            : o < 0.85
              ? `field`
              : `meadow`
          : o < 0.3
            ? `grove`
            : o < 0.72
              ? `field`
              : `meadow`;
  }
  return hashCache.set(n, r), r;
}

var $a = (e) => e === `town` || e === `plaza`;

var blockKinds = {
    PLAIN: 0,
    WALL: 1,
    ROOF: 2,
    COBBLE: 3,
    DIRT: 4,
    GRASS: 5,
    WHEAT: 6,
    PAVING: 7,
    CYPRESS: 8,
    LEAF: 9,
    GLOW: 10,
    STONE: 11,
    CLOTH: 12,
    GARDEN: 13,
    FIGURE: 14,
    WATER: 19,
    ROAD: 20,
  };

var gridSize = 4096;

var MeshBuilder = class {
    constructor(e = 32768) {
      (this.vcap = e),
        (this.icap = e * 2),
        this.alloc(),
        (this.pts = new Float64Array(768)),
        (this.pi = 0),
        (this.ox = 0),
        (this.oz = 0),
        (this.r = 1),
        (this.g = 1),
        (this.b = 1),
        (this.kind = 0),
        (this.seed = 0),
        (this.p1 = 0),
        (this.p2 = 0),
        (this.lx = 0),
        (this.ly = -999),
        (this.lz = 0),
        (this.li = 0),
        (this.mx = 0),
        (this.my = -999),
        (this.mz = 0),
        (this.mi = 0),
        (this.lamps = null),
        this.reset(0, 0, 0, 0);
    }
    alloc() {
      (this.pos = new Float32Array(this.vcap * 3)),
        (this.nrm = new Float32Array(this.vcap * 3)),
        (this.col = new Float32Array(this.vcap * 3)),
        (this.uv = new Float32Array(this.vcap * 2)),
        (this.dat = new Float32Array(this.vcap * 4)),
        (this.lmp = new Float32Array(this.vcap * 4)),
        (this.lmp2 = new Float32Array(this.vcap * 4)),
        (this.idx = new Uint32Array(this.icap));
    }
    growV() {
      let e = (e, t) => {
        let n = new Float32Array(e.length * 2);
        return n.set(e), n;
      };
      (this.vcap *= 2),
        (this.pos = e(this.pos)),
        (this.nrm = e(this.nrm)),
        (this.col = e(this.col)),
        (this.uv = e(this.uv)),
        (this.dat = e(this.dat)),
        (this.lmp = e(this.lmp)),
        (this.lmp2 = e(this.lmp2));
    }
    growI() {
      this.icap *= 2;
      let e = new Uint32Array(this.icap);
      e.set(this.idx), (this.idx = e);
    }
    reset(e, t, n, r) {
      (this.nv = 0),
        (this.ni = 0),
        (this.ox = e),
        (this.oz = t),
        (this.ux = Math.floor((n + gridSize / 2) / gridSize) * gridSize),
        (this.uz = Math.floor((r + gridSize / 2) / gridSize) * gridSize),
        (this.minY = 1 / 0),
        (this.maxY = -1 / 0),
        (this.lamps = null);
    }
    color(e, t = 1) {
      return (this.r = e[0] * t), (this.g = e[1] * t), (this.b = e[2] * t), this;
    }
    rgb(e, t, n) {
      return (this.r = e), (this.g = t), (this.b = n), this;
    }
    data(e, t = 0, n = 0, r = 0) {
      return (this.kind = e), (this.seed = t), (this.p1 = n), (this.p2 = r), this;
    }
    noLamp() {
      return (this.li = 0), (this.ly = -999), (this.mi = 0), (this.my = -999), this;
    }
    setLamps(e) {
      this.lamps = e;
    }
    lampFor(e, t, n) {
      let r = this.lamps,
        i = -1,
        a = -1,
        o = 676,
        s = 676;
      if (r)
        for (let c = 0; c < r.length; c++) {
          let l = r[c],
            u = l.wx - e,
            d = l.wy - t,
            f = l.wz - n,
            p = u * u + d * d * 0.5 + f * f;
          p < o ? ((s = o), (a = i), (o = p), (i = c)) : p < s && ((s = p), (a = c));
        }
      if (i < 0) (this.li = 0), (this.ly = -999);
      else {
        let e = r[i];
        (this.lx = e.wx), (this.ly = e.wy), (this.lz = e.wz), (this.li = e.power);
      }
      if (a < 0) (this.mi = 0), (this.my = -999);
      else {
        let e = r[a];
        (this.mx = e.wx), (this.my = e.wy), (this.mz = e.wz), (this.mi = e.power);
      }
    }
    p(e, t, n) {
      let r = this.pi;
      this.pi = (this.pi + 1) & 255;
      let i = r * 3;
      return (
        (this.pts[i] = churchWorldOffset(e, n) - this.ox), (this.pts[i + 1] = t), (this.pts[i + 2] = spireWorldOffset(e, n) - this.oz), r
      );
    }
    pl(e, t, n) {
      let r = this.pi;
      this.pi = (this.pi + 1) & 255;
      let i = r * 3;
      return (this.pts[i] = e), (this.pts[i + 1] = t), (this.pts[i + 2] = n), r;
    }
    px(e) {
      return this.pts[e * 3];
    }
    py(e) {
      return this.pts[e * 3 + 1];
    }
    pz(e) {
      return this.pts[e * 3 + 2];
    }
    vert(e, t, n, r, i, a, o, s, c = 1) {
      this.nv >= this.vcap && this.growV();
      let l = this.nv++,
        u = l * 3;
      return (
        (this.pos[u] = e),
        (this.pos[u + 1] = t),
        (this.pos[u + 2] = n),
        (this.nrm[u] = r),
        (this.nrm[u + 1] = i),
        (this.nrm[u + 2] = a),
        (this.col[u] = this.r * c),
        (this.col[u + 1] = this.g * c),
        (this.col[u + 2] = this.b * c),
        (u = l * 2),
        (this.uv[u] = o),
        (this.uv[u + 1] = s),
        (u = l * 4),
        (this.dat[u] = this.kind),
        (this.dat[u + 1] = this.seed),
        (this.dat[u + 2] = this.p1),
        (this.dat[u + 3] = this.p2),
        (this.lmp[u] = this.lx),
        (this.lmp[u + 1] = this.ly),
        (this.lmp[u + 2] = this.lz),
        (this.lmp[u + 3] = this.li),
        (this.lmp2[u] = this.mx),
        (this.lmp2[u + 1] = this.my),
        (this.lmp2[u + 2] = this.mz),
        (this.lmp2[u + 3] = this.mi),
        t < this.minY && (this.minY = t),
        t > this.maxY && (this.maxY = t),
        l
      );
    }
    tri3(e, t, n) {
      this.ni + 3 > this.icap && this.growI(),
        (this.idx[this.ni++] = e),
        (this.idx[this.ni++] = t),
        (this.idx[this.ni++] = n);
    }
    quad(e, t, n, r, i, a, o, s, c = 1, l = 1, u = 1, d = 1) {
      let f = this.pts,
        p = f[e * 3],
        m = f[e * 3 + 1],
        h = f[e * 3 + 2],
        g = f[t * 3],
        _ = f[t * 3 + 1],
        v = f[t * 3 + 2],
        y = f[n * 3],
        b = f[n * 3 + 1],
        x = f[n * 3 + 2],
        S = f[r * 3],
        C = f[r * 3 + 1],
        w = f[r * 3 + 2],
        T = y - p,
        E = b - m,
        D = x - h,
        O = S - g,
        k = C - _,
        A = w - v,
        j = E * A - D * k,
        FORMAT_33776 = D * O - T * A,
        FORMAT_33777 = T * k - E * O,
        FORMAT_33778 = Math.hypot(j, FORMAT_33776, FORMAT_33777) || 1;
      (j /= FORMAT_33778), (FORMAT_33776 /= FORMAT_33778), (FORMAT_33777 /= FORMAT_33778);
      let te = this.vert(p, m, h, j, FORMAT_33776, FORMAT_33777, i, a, c),
        P = this.vert(g, _, v, j, FORMAT_33776, FORMAT_33777, o, a, l),
        ne = this.vert(y, b, x, j, FORMAT_33776, FORMAT_33777, o, s, u),
        re = this.vert(S, C, w, j, FORMAT_33776, FORMAT_33777, i, s, d);
      this.tri3(te, P, ne), this.tri3(te, ne, re);
    }
    quadW(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h) {
      let g = this.nv;
      this.quad(e, t, n, r, i, a, o, s, c, l, u, d),
        (this.dat[g * 4 + 3] = f),
        (this.dat[(g + 1) * 4 + 3] = p),
        (this.dat[(g + 2) * 4 + 3] = m),
        (this.dat[(g + 3) * 4 + 3] = h);
    }
    tri(e, t, n, r, i, a, o, s, c, l = 1, u = 1, d = 1) {
      let f = this.pts,
        p = f[e * 3],
        m = f[e * 3 + 1],
        h = f[e * 3 + 2],
        g = f[t * 3],
        _ = f[t * 3 + 1],
        v = f[t * 3 + 2],
        y = f[n * 3],
        b = f[n * 3 + 1],
        x = f[n * 3 + 2],
        S = g - p,
        C = _ - m,
        w = v - h,
        T = y - p,
        E = b - m,
        D = x - h,
        O = C * D - w * E,
        k = w * T - S * D,
        A = S * E - C * T,
        j = Math.hypot(O, k, A) || 1;
      (O /= j), (k /= j), (A /= j);
      let M = this.vert(p, m, h, O, k, A, r, i, l),
        N = this.vert(g, _, v, O, k, A, a, o, u),
        ee = this.vert(y, b, x, O, k, A, s, c, d);
      this.tri3(M, N, ee);
    }
    box(e, t, n, r, i, a, o = !0) {
      let s = this.p(e, i, r),
        c = this.p(t, i, r),
        l = this.p(t, i, n),
        u = this.p(e, i, n),
        d = this.p(e, a, r),
        f = this.p(t, a, r),
        p = this.p(t, a, n),
        m = this.p(e, a, n),
        h = t - e,
        g = r - n,
        _ = a - i;
      this.quad(s, c, f, d, 0, 0, h, _),
        this.quad(c, l, p, f, 0, 0, g, _),
        this.quad(l, u, m, p, 0, 0, h, _),
        this.quad(u, s, d, m, 0, 0, g, _),
        o && this.quad(d, f, p, m, 0, 0, h, g);
    }
    gu(e) {
      return e - this.ux;
    }
    gv(e) {
      return e - this.uz;
    }
    build() {
      let e = new BufferGeometry(),
        t = this.nv;
      return (
        e.setAttribute(`position`, new BufferAttribute(this.pos.slice(0, t * 3), 3)),
        e.setAttribute(`normal`, new BufferAttribute(this.nrm.slice(0, t * 3), 3)),
        e.setAttribute(`color`, new BufferAttribute(this.col.slice(0, t * 3), 3)),
        e.setAttribute(`uv`, new BufferAttribute(this.uv.slice(0, t * 2), 2)),
        e.setAttribute(`aData`, new BufferAttribute(this.dat.slice(0, t * 4), 4)),
        e.setAttribute(`aLamp`, new BufferAttribute(this.lmp.slice(0, t * 4), 4)),
        e.setAttribute(`aLamp2`, new BufferAttribute(this.lmp2.slice(0, t * 4), 4)),
        e.setIndex(
          new BufferAttribute(t > 65535 ? this.idx.slice(0, this.ni) : Uint16Array.from(this.idx.subarray(0, this.ni)), 1),
        ),
        e
      );
    }
  };

var GlowBuilder = class {
    constructor(e = 2048) {
      (this.cap = e),
        (this.pos = new Float32Array(e * 4 * 3)),
        (this.corner = new Float32Array(e * 4 * 2)),
        (this.glow = new Float32Array(e * 4 * 4)),
        (this.col = new Float32Array(e * 4 * 3)),
        (this.n = 0),
        (this.ox = 0),
        (this.oz = 0);
    }
    reset(e, t) {
      (this.n = 0), (this.ox = e), (this.oz = t);
    }
    grow() {
      let e = (e) => {
        let t = new Float32Array(e.length * 2);
        return t.set(e), t;
      };
      (this.cap *= 2),
        (this.pos = e(this.pos)),
        (this.corner = e(this.corner)),
        (this.glow = e(this.glow)),
        (this.col = e(this.col));
    }
    add(e, t, n, r, i, a, o = 0, s = 0) {
      this.addLocal(churchWorldOffset(e, n) - this.ox, t, spireWorldOffset(e, n) - this.oz, r, i, a, o, s);
    }
    addLocal(e, t, n, r, i, a, o = 0, s = 0) {
      this.n >= this.cap && this.grow();
      let c = this.n++;
      for (let l = 0; l < 4; l++) {
        let u = c * 4 + l;
        (this.pos[u * 3] = e),
          (this.pos[u * 3 + 1] = t),
          (this.pos[u * 3 + 2] = n),
          (this.corner[u * 2] = l === 0 || l === 3 ? -1 : 1),
          (this.corner[u * 2 + 1] = l < 2 ? -1 : 1),
          (this.glow[u * 4] = r),
          (this.glow[u * 4 + 1] = s),
          (this.glow[u * 4 + 2] = o),
          (this.glow[u * 4 + 3] = a),
          (this.col[u * 3] = i[0]),
          (this.col[u * 3 + 1] = i[1]),
          (this.col[u * 3 + 2] = i[2]);
      }
    }
    build() {
      let e = this.n,
        t = new BufferGeometry();
      t.setAttribute(`position`, new BufferAttribute(this.pos.slice(0, e * 12), 3)),
        t.setAttribute(`aCorner`, new BufferAttribute(this.corner.slice(0, e * 8), 2)),
        t.setAttribute(`aGlow`, new BufferAttribute(this.glow.slice(0, e * 16), 4)),
        t.setAttribute(`color`, new BufferAttribute(this.col.slice(0, e * 12), 3));
      let n = new Uint32Array(e * 6);
      for (let t = 0; t < e; t++) {
        let e = t * 4,
          r = t * 6;
        (n[r] = e),
          (n[r + 1] = e + 1),
          (n[r + 2] = e + 2),
          (n[r + 3] = e),
          (n[r + 4] = e + 2),
          (n[r + 5] = e + 3);
      }
      return t.setIndex(new BufferAttribute(n, 1)), t;
    }
  };

var eaveBase = 3;

var io = new Map();

var ao = 1600;

function getBlock(e, t) {
  let n = e * 65536 + t,
    r = io.get(n);
  if (r) return r;
  if (((r = createBlock(e, t)), io.size > ao)) {
    let e = 0;
    for (let t of io.keys()) if ((io.delete(t), ++e > ao / 3)) break;
  }
  return io.set(n, r), r;
}

function createBlock(e, t) {
  let n = cachedCurve1(e) + cachedCurve3(e),
    r = cachedCurve1(e + 1) - cachedCurve3(e + 1),
    i = cachedCurve2(t) + cachedCurve4(t),
    a = cachedCurve2(t + 1) - cachedCurve4(t + 1),
    o = cachedHash(e, t),
    s = (n + r) / 2,
    c = (i + a) / 2,
    l = {
      i: e,
      j: t,
      x0: n,
      x1: r,
      z0: i,
      z1: a,
      kind: o,
      cx: s,
      cz: c,
      seed: hashInt3(e, t, 4242),
      home: Math.abs(e) <= 1 && t >= -3 && t <= 0,
      density: $a(o) ? Math.max(ridgeVisibility(s, c), 0.5) : 0,
      houses: [],
      solids: [],
      trees: [],
      lamps: [],
      props: [],
      church: null,
      hall: null,
    },
    u = createRng(l.seed);
  return o === `town` ? buildTownBlock(l, u) : o === `plaza` ? buildPlaza(l, u) : buildFieldBlock(l, u), l;
}

function makeHouseSpec(e, t, n, r, i, a, o, s = {}) {
  let c = r - n,
    l = a - i,
    u = o === `N` || o === `S`,
    d = u ? c : l,
    f = u ? l : c,
    p = e.density > 0.8,
    m = s.stories;
  if (!m) {
    let n = t();
    m = e.home ? (n < 0.55 ? 1 : 2) : p ? (n < 0.18 ? 2 : n < 0.68 ? 3 : 4) : n < 0.3 ? 1 : n < 0.8 ? 2 : 3;
  }
  let h = m * eaveBase + t() * 0.5,
    g = s.gableFront ?? (d < 9.5 && t() < 0.34),
    _ = u === !g ? `x` : `z`,
    v = _ === `x` ? l : c,
    y = 0.72 + t() * 0.5,
    b = Math.min((v / 2) * y, 6.5),
    x = o === `W` ? n : o === `E` ? r : (n + r) / 2,
    S = o === `N` ? i : o === `S` ? a : (i + a) / 2,
    RGB_FORMAT = {
      x0: n,
      x1: r,
      z0: i,
      z1: a,
      face: o,
      ridge: _,
      stories: m,
      eave: h,
      rise: b,
      baseY: s.baseY ?? heightAt(x, S),
      seed: t(),
      wall: Math.floor(t() * 1e3),
      roof: Math.floor(t() * 1e3),
      lit: 0.3 + t() * 0.45,
      shop: !e.home && p && m >= 2 && t() < 0.42,
      chimney: t() < 0.7,
      church: !1,
      ...s.extra,
    },
    w = createRng(hashInt3(Math.floor(RGB_FORMAT.seed * 1e6), RGB_FORMAT.wall, 4477)),
    T = w();
  RGB_FORMAT.style = RGB_FORMAT.church
    ? `church`
    : RGB_FORMAT.shed
      ? `shed`
      : e.home
        ? T < 0.62
          ? `cottage`
          : `stucco`
        : p
          ? T < 0.46
            ? `town`
            : T < 0.84
              ? `stucco`
              : m >= 2
                ? `timber`
                : `stucco`
          : T < 0.5
            ? `stucco`
            : T < 0.7 && m >= 2
              ? `timber`
              : T < 0.88
                ? `cottage`
                : `town`;
  let E = RGB_FORMAT.style === `town` ? 0.5 : RGB_FORMAT.style === `stucco` ? 0.22 : 0;
  if (
    ((RGB_FORMAT.roofType = !RGB_FORMAT.church && !RGB_FORMAT.shed && !g && w() < E ? `hip` : `gable`),
    !RGB_FORMAT.church && !RGB_FORMAT.shed && !RGB_FORMAT.shop && !s.baseY && w() < 0.34 && f > 7)
  ) {
    let e = 0.15 + w() * 0.35;
    o === `N` ? (RGB_FORMAT.z0 += e) : o === `S` ? (RGB_FORMAT.z1 -= e) : o === `W` ? (RGB_FORMAT.x0 += e) : (RGB_FORMAT.x1 -= e);
  }
  return e.houses.push(RGB_FORMAT), RGB_FORMAT;
}

function buildTownBlock(e, t) {
  let n = e.x1 - e.x0,
    r = e.z1 - e.z0,
    i = () => clamp(7.5 + t() * 3.5, 6.5, Math.min(n, r) / 2 - 2.2),
    a = i(),
    o = i(),
    s = i(),
    c = i(),
    l = 0,
    u = (e, n, r, i) => {
      let a = e,
        o = !0;
      for (; a < n - 0.5; ) {
        let e = 6.2 + t() * 5.4;
        n - a - e < 5.5 && (e = n - a);
        let s = a + e >= n - 0.01;
        if (!((o || s) && i) && t() < 0.085 && e > 3) {
          let n = Math.min(e, 2.8 + t() * 1.6);
          l++, (a += n);
        } else r(a, a + e), (a += e);
        o = !1;
      }
    };
  u(e.x0, e.x1, (n, r) => makeHouseSpec(e, t, n, r, e.z0, e.z0 + a, `N`), !0),
    u(e.x0, e.x1, (n, r) => makeHouseSpec(e, t, n, r, e.z1 - o, e.z1, `S`), !0);
  let d = e.i === -1 && e.j === -1;
  (d || (!e.home && n > 44 && r > 50 && hashFloat3(e.i, e.j, 555) < 0.24)) && buildHall(e, d);
  let f = e.hall;
  for (let [n, r] of f
    ? [
        [e.z0 + a, f.z0],
        [f.z1, e.z1 - o],
      ]
    : [[e.z0 + a, e.z1 - o]])
    r - n < 4.5 ||
      (u(n, r, (n, r) => makeHouseSpec(e, t, e.x0, e.x0 + s, n, r, `W`), !1),
      u(n, r, (n, r) => makeHouseSpec(e, t, e.x1 - c, e.x1, n, r, `E`), !1));
  if (l === 0 && !f) {
    let n = e.houses.filter((e) => e.face === `W` || e.face === `E`);
    n.length && e.houses.splice(e.houses.indexOf(n[Math.floor(t() * n.length)]), 1);
  }
  let p = e.x0 + s + 1.5,
    m = e.x1 - c - 1.5,
    h = e.z0 + a + 1.5,
    g = e.z1 - o - 1.5;
  if (m - p > 5 && g - h > 5) {
    let n = 1 + Math.floor(t() * 4);
    for (let r = 0; r < n; r++) {
      let n = p + t() * (m - p),
        r = h + t() * (g - h),
        i = t();
      (f && r > f.z0 - 2.5 && r < f.z1 + 2.5) ||
        e.trees.push(
          i < 0.45
            ? { x: n, z: r, kind: `cypress`, h: 7 + t() * 7, r: 1 + t() * 0.6, seed: t() }
            : { x: n, z: r, kind: `olive`, h: 3.2 + t() * 2.2, r: 2 + t() * 1.4, seed: t() },
        );
    }
    if (!f && t() < 0.5 && m - p > 9 && g - h > 9) {
      let n = p + t() * (m - p - 5),
        r = h + t() * (g - h - 4.5);
      makeHouseSpec(e, t, n, n + 4.6, r, r + 4, `S`, {
        stories: 1,
        gableFront: !1,
        extra: { shed: !0, lit: 0.15, eave: 2.3, rise: 1.2, chimney: !1, shop: !1 },
      });
    }
  }
}

var uo = 4.7;

var hallWallThickness = 0.5;

var hallDoorWidth = 2.3;

function buildHall(e, t) {
  let n = createRng(hashInt3(e.i, e.j, 7771)),
    r = (e.z0 + e.z1) / 2 + (t ? 0 : (n() - 0.5) * 6),
    i = r - uo,
    a = r + uo,
    o = Math.max(heightAt(e.x0, r), heightAt(e.x1, r), heightAt(e.cx, r)),
    s = o + 4.5,
    c = o + 5.4,
    l = t || n() < 0.55 ? `cafe` : `gallery`,
    u = {
      x0: e.x0,
      x1: e.x1,
      z0: i,
      z1: a,
      zc: r,
      baseY: o,
      under: s,
      top: c,
      theme: l,
      seed: n(),
      door: hallDoorWidth,
      wall: hallWallThickness,
      obstacles: [],
      key: `${e.i}:${e.j}`,
    };
  (e.hall = u),
    e.solids.push({ x0: u.x0, x1: u.x1, z0: i, z1: i + hallWallThickness, top: c }),
    e.solids.push({ x0: u.x0, x1: u.x1, z0: a - hallWallThickness, z1: a, top: c });
  for (let t of [u.x0, u.x1 - hallWallThickness])
    e.solids.push({ x0: t, x1: t + hallWallThickness, z0: i, z1: r - hallDoorWidth, top: c }),
      e.solids.push({ x0: t, x1: t + hallWallThickness, z0: r + hallDoorWidth, z1: a, top: c });
  let d = (u.x0 + u.x1) / 2;
  if (l === `cafe`) {
    let t = { x0: d - 1.4, x1: d + 1.4, z0: r - 0.75, z1: r + 0.75, top: heightAt(d, r) + 0.86, table: !0 };
    e.solids.push(t), u.obstacles.push(t);
  } else
    for (let t of [-0.22, 0.22]) {
      let n = d + (u.x1 - u.x0) * t,
        i = { x0: n - 1, x1: n + 1, z0: r - 0.3, z1: r + 0.3, top: heightAt(n, r) + 0.48, bench: !0 };
      e.solids.push(i), u.obstacles.push(i);
    }
  for (let t = 0; t < 4; t++) {
    let n = u.x0 + (u.x1 - u.x0) * ((t + 0.5) / 4);
    e.lamps.push({ x: n, z: r, y: s - 0.75, hang: !0, power: 1.05, halo: l === `cafe` ? 2.6 : 1.5 });
  }
  for (let [t, n] of [
    [u.x0 - 0.45, -1],
    [u.x1 + 0.45, 1],
  ])
    for (let i of [-3.2, 3.2])
      e.lamps.push({ x: t, z: r + i, y: o + 3.4, hang: !0, power: 1, halo: 1.5, side: n });
}

var churchDoorMetrics = { door: 1.4, doorH: 3.1, arch: 1.3, archH: 3.6, wall: 0.45, ceil: 6.1 };

function buildPlaza(e, t) {
  let n = e.x1 - e.x0,
    r = e.z1 - e.z0,
    i = e.i === 0 && e.j === -1;
  if (i || t() < 0.55) {
    let n = i ? worldLayout.church.gx : e.cx - 6 + (t() - 0.5) * 4,
      r = i ? worldLayout.church.gz : e.cz + (t() - 0.5) * 6,
      a = heightAt(n, r),
      o = i ? worldLayout.spireHeight : 26 + t() * 8,
      s = { x0: n - 2.1, x1: n + 2.1, z0: r - 2.1, z1: r + 2.1 },
      c = o * 0.4,
      l = Math.min(17, e.x1 - s.x1 - 5),
      u = makeHouseSpec(e, t, s.x1 - 0.4, s.x1 - 0.4 + l, r - 4.3, r + 4.3, `S`, {
        stories: 1,
        gableFront: !1,
        baseY: a,
        extra: { church: !0, eave: 6.6, rise: 4.6, lit: 0.9, chimney: !1, shop: !1, hollow: churchDoorMetrics.ceil },
      });
    u.ridge = `x`;
    let d = a + 6.6,
      f = churchDoorMetrics.wall,
      p = a + o,
      m = a + c;
    e.solids.push({ x0: u.x0, x1: u.x1, z0: u.z0, z1: u.z0 + f, top: d }),
      e.solids.push({ x0: u.x0, x1: u.x1, z0: u.z1 - f, z1: u.z1, top: d }),
      e.solids.push({ x0: u.x1 - f, x1: u.x1, z0: u.z0, z1: r - churchDoorMetrics.door, top: d }),
      e.solids.push({ x0: u.x1 - f, x1: u.x1, z0: r + churchDoorMetrics.door, z1: u.z1, top: d }),
      e.solids.push({
        x0: u.x1 - f,
        x1: u.x1,
        z0: r - churchDoorMetrics.door,
        z1: r + churchDoorMetrics.door,
        top: d,
        under: a + churchDoorMetrics.doorH,
      }),
      e.solids.push({ x0: u.x0, x1: u.x0 + f, z0: u.z0, z1: s.z0, top: d }),
      e.solids.push({ x0: u.x0, x1: u.x0 + f, z0: s.z1, z1: u.z1, top: d }),
      e.solids.push({ x0: s.x0, x1: s.x1, z0: s.z0, z1: r - churchDoorMetrics.arch, top: p, visualTop: m }),
      e.solids.push({ x0: s.x0, x1: s.x1, z0: r + churchDoorMetrics.arch, z1: s.z1, top: p, visualTop: m }),
      e.solids.push({
        x0: s.x0,
        x1: s.x1,
        z0: r - churchDoorMetrics.arch,
        z1: r + churchDoorMetrics.arch,
        top: p,
        visualTop: m,
        under: a + churchDoorMetrics.archH,
      });
    let h = {
      x0: s.x0,
      x1: u.x1,
      z0: u.z0,
      z1: u.z1,
      zc: r,
      baseY: a,
      under: a + churchDoorMetrics.ceil,
      top: d,
      theme: `church`,
      seed: u.seed,
      door: churchDoorMetrics.door,
      wall: f,
      obstacles: [],
      key: `${e.i}:${e.j}`,
      narrow: s.x1 + 0.6,
    };
    e.church = { tx: n, tz: r, baseY: a, towerH: c, spireH: o - c, tower: s, nave: u, hall: h };
    for (let t of [0.3, 0.7])
      e.lamps.push({ x: u.x0 + l * t, z: r, y: a + 4.7, hang: !0, power: 1.1, halo: 1.6 });
    e.lamps.push({ x: n, z: r, y: a + 2.95, hang: !0, power: 1, halo: 1.3 });
  } else {
    let n = e.cx + (t() - 0.5) * 6,
      r = e.cz + (t() - 0.5) * 6;
    e.solids.push({ x0: n - 1.6, x1: n + 1.6, z0: r - 1.6, z1: r + 1.6, top: heightAt(n, r) + 0.9, fountain: !0 }),
      e.trees.push({ x: n + 7, z: r - 5, kind: `olive`, h: 6.5, r: 4.2, seed: t() });
  }
  let a = 4.5;
  for (let [t, n] of [
    [e.x0 + a, e.z0 + a],
    [e.x1 - a, e.z0 + a],
    [e.x0 + a, e.z1 - a],
    [e.x1 - a, e.z1 - a],
  ])
    e.lamps.push({ x: t, z: n, y: heightAt(t, n) + 4.1, post: !0 });
  let o = 3 + Math.floor(t() * 4);
  for (let a = 0; a < o; a++) {
    let a = Math.floor(t() * 4),
      o = 0.15 + t() * 0.7;
    if (i && a === 2) continue;
    let s = a < 2 ? e.x0 + o * n : a === 2 ? e.x0 + 2.5 : e.x1 - 2.5,
      c = a === 0 ? e.z0 + 2.5 : a === 1 ? e.z1 - 2.5 : e.z0 + o * r;
    (e.church && Math.abs(s - e.church.tx - 6) < 14 && Math.abs(c - e.church.tz) < 8) ||
      e.trees.push({ x: s, z: c, kind: `cypress`, h: 8 + t() * 6, r: 1.1 + t() * 0.5, seed: t() });
  }
  if (!i) {
    let r = 2 + Math.floor(t() * 3);
    for (let i = 0; i < r; i++) {
      let a = e.x0 + 8 + ((n - 16) * (i + 0.5)) / r,
        o = e.z1 - 5.5;
      e.props.push({ type: `stall`, x: a, z: o, seed: t() }),
        e.lamps.push({ x: a, z: o + 0.2, y: heightAt(a, o) + 2, hang: !0, power: 0.9, halo: 1.3 });
    }
  }
  if (!i && r > 44) {
    let n = e.x0,
      r = 8 + t() * 2;
    for (; n < e.x1 - 0.5; ) {
      let i = 6.5 + t() * 5;
      e.x1 - n - i < 5.5 && (i = e.x1 - n),
        makeHouseSpec(e, t, n, n + i, e.z0, e.z0 + r, `S`, { extra: { shop: t() < 0.7 } }),
        (n += i);
    }
  }
}

function buildFieldBlock(e, t) {
  let n = e.x1 - e.x0,
    r = e.z1 - e.z0,
    i = e.kind;
  if (i === `grove`) {
    let n = 8.5;
    for (let r = e.x0 + 3 + t() * 3; r < e.x1 - 2; r += n)
      for (let i = e.z0 + 3 + t() * 3; i < e.z1 - 2; i += n)
        t() < 0.16 ||
          e.trees.push({
            x: r + (t() - 0.5) * 4.5,
            z: i + (t() - 0.5) * 4.5,
            kind: `olive`,
            h: 3.4 + t() * 2.6,
            r: 2.6 + t() * 1.6,
            seed: t(),
          });
  } else if (i === `field` || i === `meadow`) {
    let a = i === `field` ? 2 + Math.floor(t() * 3) : 3 + Math.floor(t() * 4);
    for (let i = 0; i < a; i++) {
      let i = t() < 0.7 ? (t() < 0.5 ? e.x0 + 2 + t() * 3 : e.x1 - 2 - t() * 3) : e.x0 + t() * n,
        a = e.z0 + 2 + t() * (r - 4);
      e.trees.push(
        t() < 0.7
          ? { x: i, z: a, kind: `cypress`, h: 9 + t() * 9, r: 1.2 + t() * 0.8, seed: t() }
          : { x: i, z: a, kind: `olive`, h: 3.5 + t() * 2.5, r: 2.4 + t() * 1.4, seed: t() },
      );
    }
    if (i === `field`) {
      let i = Math.floor(t() * 4);
      for (let a = 0; a < i; a++)
        e.props.push({
          type: `stack`,
          x: e.x0 + 6 + t() * (n - 12),
          z: e.z0 + 6 + t() * (r - 12),
          r: 1.6 + t() * 0.8,
          seed: t(),
        });
    }
    if (t() < 0.22 && n > 26 && r > 26) {
      let i = e.x0 + 4 + t() * (n - 20),
        a = e.z0 + 4 + t() * (r - 18);
      makeHouseSpec(e, t, i, i + 10, a, a + 7.5, `S`, {
        stories: t() < 0.5 ? 1 : 2,
        gableFront: !1,
        extra: { shop: !1, lit: 0.45 },
      }),
        e.trees.push({ x: i - 2.5, z: a + 3, kind: `cypress`, h: 11 + t() * 5, r: 1.3, seed: t() });
    }
  } else if (i === `knoll`) {
    let i = 2 + Math.floor(t() * 3);
    for (let a = 0; a < i; a++) {
      let i = e.x0 + t() * n,
        a = e.z0 + t() * r;
      Math.hypot(i - worldLayout.camGrid.gx, a - worldLayout.camGrid.gz + 30) < 62 ||
        e.trees.push({
          x: i,
          z: a,
          kind: t() < 0.5 ? `cypress` : `olive`,
          h: 5 + t() * 6,
          r: 1.6 + t(),
          seed: t(),
        });
    }
  }
}

var vo = new Map();

function getStreet(e, t, n) {
  let r = (e === `x` ? 0 : 1) + 2 * (t * 65536 + n),
    i = vo.get(r);
  return i || (vo.size > 4e3 && vo.clear(), (i = createStreet(e, t, n)), vo.set(r, i), i);
}

function placeArch(e, t, n, r) {
  let i = e.arch,
    a = i.a1 - i.a0,
    o = (i.a0 + i.a1) / 2,
    s = t === `x`,
    c = s ? `z0` : `x0`,
    l = s ? `z1` : `x1`,
    u = s
      ? [
          [getBlock(n - 1, r), `x1`, 1],
          [getBlock(n, r), `x0`, -1],
        ]
      : [
          [getBlock(n, r - 1), `z1`, 1],
          [getBlock(n, r), `z0`, -1],
        ],
    d = null;
  for (let [t, n, r] of u) {
    if (t.kind !== `town`) {
      e.arch = null;
      return;
    }
    let i = [];
    for (let e of t.houses) e.shed || e.church || (t[n] - e[n]) * r > 0.7 || i.push([e[c], e[l]]);
    i.sort((e, t) => e[0] - t[0]);
    let a = [];
    for (let e of i) {
      let t = a[a.length - 1];
      t && e[0] <= t[1] + 0.05 ? (t[1] = Math.max(t[1], e[1])) : a.push([e[0], e[1]]);
    }
    if (!d) d = a;
    else {
      let e = [];
      for (let t of d)
        for (let n of a) {
          let r = Math.max(t[0], n[0]),
            i = Math.min(t[1], n[1]);
          i > r && e.push([r, i]);
        }
      d = e;
    }
  }
  let f = null;
  for (let [e, t] of d) {
    if (t - e < a + 0.8) continue;
    let n = clamp(o, e + a / 2 + 0.4, t - a / 2 - 0.4);
    (f === null || Math.abs(n - o) < Math.abs(f - o)) && (f = n);
  }
  if (f === null || Math.abs(f - o) > 16) {
    e.arch = null;
    return;
  }
  let p = s ? heightAt(e.c, f) : heightAt(f, e.c),
    m = i.top - i.under;
  (i.a0 = f - a / 2), (i.a1 = f + a / 2), (i.base = p), (i.under = p + 4.6), (i.top = i.under + m);
}

function createStreet(e, t, n) {
  let r = createRng(hashInt3(t, n, e === `x` ? 911 : 733)),
    i = e === `x` ? cachedHash(t - 1, n) : cachedHash(t, n - 1),
    a = cachedHash(t, n),
    o = +!!$a(i) + +!!$a(a),
    s = { axis: e, i: t, j: n, paved: o > 0, lamps: [], arch: null, strings: [] },
    c,
    l,
    u,
    d;
  e === `x`
    ? ((c = cachedCurve2(n) + cachedCurve4(n)), (l = cachedCurve2(n + 1) - cachedCurve4(n + 1)), (u = cachedCurve1(t)), (d = cachedCurve3(t)))
    : ((c = cachedCurve1(t) + cachedCurve3(t)), (l = cachedCurve1(t + 1) - cachedCurve3(t + 1)), (u = cachedCurve2(n)), (d = cachedCurve4(n))),
    (s.a0 = c),
    (s.a1 = l),
    (s.c = u),
    (s.hw = d);
  let f = l - c,
    p = (t, n) => (e === `x` ? [u + n, t] : [t, u + n]);
  if (o > 0) {
    let l = d > 4 ? 3 : 2;
    for (let e = 0; e < l; e++) {
      let t = c + f * ((e + 0.5) / l + (r() - 0.5) * 0.12),
        n = (e + (r() < 0.5 ? 0 : 1)) % 2 == 0 ? -1 : 1;
      n < 0 && !$a(i) && (n = 1), n > 0 && !$a(a) && (n = -1);
      let [o, u] = p(t, n * (d - 0.55));
      s.lamps.push({ x: o, z: u, y: heightAt(o, u) + 3.5, side: n, post: !1 });
    }
    if (o === 2 && f > 30 && r() < 0.2 && !(t === 0 && e === `x` && n >= -3 && n <= 0)) {
      let i = c + f * (0.3 + r() * 0.4),
        a = 4.2 + r() * 1.8,
        o = heightAt(...p(i, 0));
      (s.arch = {
        a0: i - a / 2,
        a1: i + a / 2,
        base: o,
        under: o + 4.6,
        top: o + 4.6 + 3 + r() * 1.4,
        seed: r(),
      }),
        placeArch(s, e, t, n);
    }
    if (o === 2 && r() < 0.2) {
      let e = 3 + Math.floor(r() * 3);
      for (let t = 0; t < e; t++) s.strings.push(c + (f * (t + 0.5)) / e + (r() - 0.5) * 3);
    }
  } else if (r() < 0.3) {
    let e = c + f * (0.3 + r() * 0.4),
      t = r() < 0.5 ? -1 : 1,
      [n, i] = p(e, t * (d + 0.5));
    s.lamps.push({ x: n, z: i, y: heightAt(n, i) + 4, side: t, post: !0 });
  }
  return s;
}

function roofHeightAt(e, t, n) {
  if (e.roofType === `hip`) {
    let r = (e.ridge === `x` ? e.z1 - e.z0 : e.x1 - e.x0) / 2,
      i = Math.max(0, Math.min(t - e.x0, e.x1 - t, n - e.z0, e.z1 - n));
    return e.baseY + e.eave + Math.min(e.rise, (e.rise / r) * i);
  }
  let r =
    e.ridge === `x`
      ? Math.abs(n - (e.z0 + e.z1) / 2) / ((e.z1 - e.z0) / 2)
      : Math.abs(t - (e.x0 + e.x1) / 2) / ((e.x1 - e.x0) / 2);
  return e.baseY + e.eave + e.rise * (1 - Math.min(r, 1));
}

function chimneyPosition(e) {
  let t = e.x0 + (e.x1 - e.x0) * (0.25 + 0.5 * ((e.wall % 7) / 7)),
    n = e.z0 + (e.z1 - e.z0) * (0.3 + 0.4 * ((e.roof % 5) / 5)),
    r =
      e.baseY +
      e.eave +
      (e.roofType === `hip`
        ? Math.min(
            e.rise,
            (e.rise / ((e.ridge === `x` ? e.z1 - e.z0 : e.x1 - e.x0) / 2)) *
              (Math.min(e.x1 - e.x0, e.z1 - e.z0) / 2),
          )
        : e.rise);
  return { x: t, z: n, base: roofHeightAt(e, t, n) - 0.5, top: r + 0.9 };
}

var awningDepth = 1.75;

function probeFoot(e, t, n, r, i) {
  let a = quantizeToGrid1(e),
    o = quantizeToGrid2(t),
    s = cachedCurve1(a),
    c = cachedCurve1(a + 1),
    l = cachedCurve2(o),
    u = cachedCurve2(o + 1),
    d = cachedCurve3(a),
    f = cachedCurve3(a + 1),
    p = cachedCurve4(o),
    m = cachedCurve4(o + 1),
    h = e > s + d && e < c - f,
    g = t > l + p && t < u - m,
    _ = heightAt(e, t),
    v = !1,
    y = !1,
    b = null,
    x = 1 / 0;
  if (h && g) {
    let i = getBlock(a, o),
      s = i.houses;
    for (let a = 0; a < s.length; a++) {
      let o = s[a];
      if (e > o.x0 && e < o.x1 && t > o.z0 && t < o.z1) {
        let a = roofHeightAt(o, e, t);
        if (a <= n + r) a > _ && ((_ = a), (y = !0));
        else if (o.hollow) {
          let e = o.baseY + o.hollow;
          n + 1.75 > e && (v = !0), e < x && (x = e), i.church && (b = i.church.hall);
        } else v = !0;
      }
    }
    let c = i.solids;
    for (let a = 0; a < c.length; a++) {
      let o = c[a];
      e > o.x0 &&
        e < o.x1 &&
        t > o.z0 &&
        t < o.z1 &&
        (o.top <= n + r
          ? o.top > _ && ((_ = o.top), (y = !0))
          : o.under === void 0
            ? (v = !0)
            : (n + 1.75 > o.under && (v = !0),
              o.under < x && (x = o.under),
              i.church && (b = i.church.hall)));
    }
    let l = i.hall;
    l &&
      t > l.z0 &&
      t < l.z1 &&
      (l.top <= n + r
        ? l.top > _ && ((_ = l.top), (y = !0))
        : (n + 1.75 > l.under && (v = !0), (b = l), (x = l.under)));
  } else if (h !== g) {
    let i, c;
    h
      ? ((i = getStreet(`z`, a, t <= l + p ? o : o + 1)), (c = e))
      : ((i = getStreet(`x`, e <= s + d ? a : a + 1, o)), (c = t));
    let u = i.arch;
    u &&
      c > u.a0 &&
      c < u.a1 &&
      (u.top <= n + r
        ? ((_ = Math.max(_, u.top)), (y = !0))
        : (n + 1.75 > u.under && (v = !0), (x = u.under)));
  }
  return (i.floor = _), (i.blocked = v), (i.roof = y), (i.hall = b), (i.ceil = x), i;
}

function isBlocked(e, t, n, r, i) {
  let a = quantizeToGrid1(e),
    o = quantizeToGrid2(t),
    s = cachedCurve1(a),
    c = cachedCurve1(a + 1),
    l = cachedCurve2(o),
    u = cachedCurve2(o + 1),
    d = cachedCurve3(a),
    f = cachedCurve3(a + 1),
    p = cachedCurve4(o),
    m = cachedCurve4(o + 1),
    h = e - i,
    g = e + i,
    _ = t - i,
    v = t + i;
  if (g > s + d && h < c - f && v > l + p && _ < u - m) {
    let i = getBlock(a, o),
      s = i.houses;
    for (let i = 0; i < s.length; i++) {
      let a = s[i];
      if (g > a.x0 && h < a.x1 && v > a.z0 && _ < a.z1) {
        if (roofHeightAt(a, clamp(e, a.x0, a.x1), clamp(t, a.z0, a.z1)) <= n + r) continue;
        if (!a.hollow || n + 1.75 > a.baseY + a.hollow) return !0;
      }
    }
    let c = i.solids;
    for (let e = 0; e < c.length; e++) {
      let t = c[e];
      if (g > t.x0 && h < t.x1 && v > t.z0 && _ < t.z1) {
        if (t.top <= n + r) continue;
        if (t.under === void 0 || n + 1.75 > t.under) return !0;
      }
    }
    let l = i.hall;
    if (l && v > l.z0 && _ < l.z1 && l.top > n + r && n + 1.75 > l.under) return !0;
  }
  let y = e > s + d && e < c - f;
  if (y !== (t > l + p && t < u - m)) {
    let c, u;
    y
      ? ((c = getStreet(`z`, a, t <= l + p ? o : o + 1)), (u = e))
      : ((c = getStreet(`x`, e <= s + d ? a : a + 1, o)), (u = t));
    let f = c.arch;
    if (f && u + i > f.a0 && u - i < f.a1 && f.top > n + r && n + 1.75 > f.under) return !0;
  }
  return !1;
}

var srgbDecode = (e) => (e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4);

var hexToLinearRGB = (e) => [srgbDecode(((e >> 16) & 255) / 255), srgbDecode(((e >> 8) & 255) / 255), srgbDecode((e & 255) / 255)];

var flowerColors = {
    petal: hexToLinearRGB(16762910),
    petalDeep: hexToLinearRGB(16095764),
    disc: hexToLinearRGB(4860432),
    stem: hexToLinearRGB(4024870),
    leaf: hexToLinearRGB(4164142),
    vase: hexToLinearRGB(14263584),
    vaseBand: hexToLinearRGB(15782522),
    blade: hexToLinearRGB(3111509),
    iris: hexToLinearRGB(4865992),
    irisPale: hexToLinearRGB(8022752),
    irisHeart: hexToLinearRGB(15779896),
    awning: hexToLinearRGB(15312924),
    awningEdge: hexToLinearRGB(13203482),
  };

var flowerDeepColor = hexToLinearRGB(16757708).map((e) => e * 1.5);

var oliveTrunkColor = hexToLinearRGB(3024416);

var TWO_PI = Math.PI * 2;

var hashFloat3Wrapper = (e, t, n) => hashFloat3(e, t, n);

function buildFlower(e, t, n, r, i, a, o, s, c = 0) {
  let l = Math.cos(i),
    u = Math.sin(i),
    d = Math.cos(a),
    f = Math.sin(a),
    p = l * d,
    m = f,
    h = u * d,
    g = -u,
    _ = l,
    v = -l * f,
    y = d,
    b = -u * f,
    x = (i, a, o = 0) => {
      let s = Math.cos(a) * i,
        c = Math.sin(a) * i;
      return e.p(t + g * s + v * c + p * o, n + y * c + m * o, r + _ * s + b * c + h * o);
    },
    S = s * 3.1;
  e.color(s > 0.6 ? flowerColors.petalDeep : flowerColors.petal, 2.2).data(blockKinds.PLAIN, s + c, 0.9, 0);
  for (let t = 0; t < 11; t++) {
    let n = S + (t / 11) * TWO_PI,
      r = S + ((t + 1) / 11) * TWO_PI;
    e.quad(x(o * 0.36, n), x(o * 0.36, r), x(o * 0.62, r), x(o * 0.62, n), 0, 0, 0.1, 0.06),
      e.tri(x(o * 0.62, n), x(o * 0.62, r), x(o, (n + r) / 2, -o * 0.1), 0, 0, 0.1, 0, 0.05, 0.12);
  }
  e.color(flowerColors.disc).data(blockKinds.PLAIN, s + 0.3 + c, 0.9, 0);
  let C = x(0, 0, o * 0.12);
  for (let t = 0; t < 11; t++)
    e.tri(C, x(o * 0.4, S + (t / 11) * TWO_PI), x(o * 0.4, S + ((t + 1) / 11) * TWO_PI), 0.5, 0.5, 1, 0.4, 1, 0.6);
}

function buildStemFlower(e, t, n, r, i, a, o) {
  let s = 0.045,
    c = r + i,
    l = o * 40,
    u = 0.06 + 0.14 * ((o * 7) % 1),
    d = t + Math.cos(l) * u,
    f = n + Math.sin(l) * u;
  e.color(flowerColors.stem).data(blockKinds.PLAIN, o, 0.8, 0);
  for (let [a, o] of [
    [s, 0],
    [0, s],
  ])
    e.quad(
      e.p(t - a, r, n - o),
      e.p(t + a, r, n + o),
      e.p(d + a * 0.6, c, f + o * 0.6),
      e.p(d - a * 0.6, c, f - o * 0.6),
      0,
      0,
      0.09,
      i,
    );
  e.color(flowerColors.leaf, 1.25).data(blockKinds.PLAIN, o, 0.8, 0);
  for (let s = 0; s < 3; s++) {
    let c = 0.26 + 0.2 * s,
      l = r + i * c,
      u = t + (d - t) * c,
      p = n + (f - n) * c,
      m = a + 1.2 + s * 2.2 + o * 3,
      h = Math.cos(m),
      g = Math.sin(m),
      _ = 0.5 - s * 0.07,
      v = 0.19 - s * 0.02;
    e.quad(
      e.p(u, l, p),
      e.p(u + h * _ * 0.45 - g * v, l + 0.08, p + g * _ * 0.45 + h * v),
      e.p(u + h * _, l - 0.1, p + g * _),
      e.p(u + h * _ * 0.45 + g * v, l + 0.08, p + g * _ * 0.45 - h * v),
      0,
      0,
      _,
      v * 2,
    );
  }
  buildFlower(e, d + Math.cos(a) * 0.07, c + 0.03, f + Math.sin(a) * 0.07, a, 0.28, 0.27 + 0.09 * o, o);
}

function placeFieldFlowers(e, t) {
  let n = (e) => hashFloat3Wrapper(t.i, t.j, 4100 + e);
  if (n(0) > 0.8) return;
  let r = Math.floor(n(1) * 4),
    i = n(2) < 0.45 ? [r, (r + 2) % 4] : [r];
  for (let n of i) {
    let [r, i] = n % 2 == 0 ? [t.x0 + 4, t.x1 - 4] : [t.z0 + 4, t.z1 - 4],
      a = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][n],
      o = 0;
    for (let s = 0; s < 2; s++)
      for (let c = r + s * 0.5; c < i; c += 1) {
        let r = hashFloat3Wrapper(Math.round(c * 8), n * 7 + s, t.i * 131 + t.j * 17 + 991),
          i = hashFloat3Wrapper(Math.round(c * 8), n * 7 + s, t.i * 131 + t.j * 17 + 992);
        if (r < 0.12) continue;
        let l = 1.5 + s * 1 + (i - 0.5) * 0.5,
          u = n === 1 ? t.x1 - l : n === 3 ? t.x0 + l : c,
          d = n === 0 ? t.z0 + l : n === 2 ? t.z1 - l : c;
        if (t.houses.some((e) => u > e.x0 - 1 && u < e.x1 + 1 && d > e.z0 - 1 && d < e.z1 + 1)) continue;
        let f = heightAt(u, d) - 0.05;
        if (o++ % 6 == 0) {
          let t = e.p(u, f, d);
          e.lampFor(e.px(t), f + 1.5, e.pz(t));
        }
        buildStemFlower(e, u, d, f, 1.25 + r * 0.65, a + (i - 0.5) * 0.9, r);
      }
  }
}

function buildVase(e, t, n, r, i, a) {
  e.color(flowerColors.vase).data(blockKinds.PLAIN, 0.5 + i, 0.7, 0),
    e.box(t - 0.06, t + 0.06, n - 0.06, n + 0.06, r, r + 0.1),
    e.color(flowerColors.vaseBand).data(blockKinds.PLAIN, 0.4 + i, 0.7, 0),
    e.box(t - 0.05, t + 0.05, n - 0.05, n + 0.05, r + 0.1, r + 0.19);
  for (let o = 0; o < 5; o++) {
    let s = a * 9 + o * 1.31,
      c = o === 0 ? 0 : 0.085 + (o % 2) * 0.03,
      l = o === 0 ? 0.36 : 0.22 + (o % 3) * 0.06,
      u = t + Math.cos(s) * c,
      d = n + Math.sin(s) * c,
      f = r + 0.19 + l;
    e.color(flowerColors.stem).data(blockKinds.PLAIN, 0.3 + i, 0.8, 0),
      e.tri(e.p(t - 0.012, r + 0.18, n), e.p(t + 0.012, r + 0.18, n), e.p(u, f, d), 0, 0, 0.03, 0, 0.015, l),
      buildFlower(e, u, f, d, s, o === 0 ? 1.2 : 0.55, 0.085 + (o % 3) * 0.012, (a * 7 + o * 0.37) % 1, i);
  }
}

function buildIris(e, t, n, r, i) {
  e.color(flowerColors.blade).data(blockKinds.LEAF, i, 0, 0);
  for (let a = 0; a < 6; a++) {
    let o = i * 40 + a * 2.4,
      s = 0.1 + 0.07 * ((a * 7) % 3),
      c = 0.5 + 0.1 * ((a * 5) % 4),
      l = Math.cos(o),
      u = Math.sin(o),
      d = t + l * 0.06,
      f = n + u * 0.06;
    e.tri(
      e.p(d - u * 0.04, r, f + l * 0.04),
      e.p(d + u * 0.04, r, f - l * 0.04),
      e.p(d + l * s, r + c, f + u * s),
      0,
      0,
      0.08,
      0,
      0.04,
      c,
    );
  }
  let a = 2 + +(i > 0.45);
  for (let o = 0; o < a; o++) {
    let a = i * 17 + o * 2.1,
      s = 0.06 + 0.07 * o,
      c = r + 0.62 + 0.13 * o,
      l = t + Math.cos(a) * s,
      u = n + Math.sin(a) * s;
    e.color(flowerColors.blade, 0.8).data(blockKinds.PLAIN, i, 0.8, 0),
      e.tri(e.p(l - 0.014, r, u), e.p(l + 0.014, r, u), e.p(l, c, u), 0, 0, 0.03, 0, 0.015, c - r),
      e.color((i * 5 + o) % 1 > 0.5 ? flowerColors.irisPale : flowerColors.iris).data(blockKinds.PLAIN, i + o * 0.2, 0.9, 0);
    for (let t = 0; t < 3; t++) {
      let n = a + t * 2.094,
        r = Math.cos(n),
        i = Math.sin(n);
      e.tri(
        e.p(l, c, u),
        e.p(l + r * 0.13 - i * 0.05, c + 0.01, u + i * 0.13 + r * 0.05),
        e.p(l + r * 0.15 + i * 0.05, c - 0.1, u + i * 0.15 - r * 0.05),
        0,
        0,
        0.1,
        0,
        0.1,
        0.08,
      );
      let o = Math.cos(n + 1.05),
        s = Math.sin(n + 1.05);
      e.tri(
        e.p(l - s * 0.04, c, u + o * 0.04),
        e.p(l + s * 0.04, c, u - o * 0.04),
        e.p(l + o * 0.05, c + 0.15, u + s * 0.05),
        0,
        0,
        0.08,
        0,
        0.04,
        0.15,
      );
    }
    e.color(flowerColors.irisHeart).data(blockKinds.PLAIN, i, 0.9, 0),
      e.tri(
        e.p(l - 0.025, c + 0.012, u),
        e.p(l + 0.025, c + 0.012, u),
        e.p(l, c + 0.012, u + 0.045),
        0,
        0,
        0.05,
        0,
        0.025,
        0.045,
      );
  }
}

function placeMeadowIrises(e, t) {
  let n = (e) => hashFloat3Wrapper(t.i, t.j, 4200 + e);
  if (n(0) > 0.7) return;
  let r = Math.floor(n(1) * 4),
    [i, a] = r % 2 == 0 ? [t.x0 + 3, t.x1 - 3] : [t.z0 + 3, t.z1 - 3],
    o = 0;
  for (let n = 0; n < 2; n++)
    for (let s = i + n * 0.45; s < a; s += 0.9) {
      let i = hashFloat3Wrapper(Math.round(s * 8), r * 5 + n, t.i * 131 + t.j * 17 + 881),
        a = hashFloat3Wrapper(Math.round(s * 8), r * 5 + n, t.i * 131 + t.j * 17 + 882);
      if (i < 0.3) continue;
      let c = 1 + n * 0.8 + (a - 0.5) * 0.6,
        l = r === 1 ? t.x1 - c : r === 3 ? t.x0 + c : s,
        u = r === 0 ? t.z0 + c : r === 2 ? t.z1 - c : s;
      if (t.houses.some((e) => l > e.x0 - 1 && l < e.x1 + 1 && u > e.z0 - 1 && u < e.z1 + 1)) continue;
      let d = heightAt(l, u) - 0.03;
      if (o++ % 8 == 0) {
        let t = e.p(l, d, u);
        e.lampFor(e.px(t), d + 1, e.pz(t));
      }
      buildIris(e, l, u, d, i);
    }
}

function buildFountainFlowers(e, t) {
  let n = t.solids.find((e) => e.fountain);
  if (!n) return;
  let r = (n.x0 + n.x1) / 2,
    i = (n.z0 + n.z1) / 2,
    a = e.p(r, n.top, i);
  e.lampFor(e.px(a), n.top + 0.5, e.pz(a));
  for (let n = 0; n < 14; n++) {
    let a = hashFloat3Wrapper(n, t.i * 31 + t.j, 4301);
    if (a < 0.2) continue;
    let o = (n / 14) * TWO_PI,
      s = Math.cos(o),
      c = Math.sin(o),
      l = 2.05 / Math.max(Math.abs(s), Math.abs(c)),
      u = r + s * l,
      d = i + c * l;
    buildIris(e, u, d, heightAt(u, d) - 0.03, a);
  }
}

function buildVegetation(e, t) {
  t.kind === `field` ? placeFieldFlowers(e, t) : t.kind === `meadow` ? placeMeadowIrises(e, t) : t.kind === `plaza` && buildFountainFlowers(e, t);
}

function isSpecialOlive(e, t) {
  return (
    e.kind === `olive` &&
    !!t &&
    (t.kind === `plaza` || t.kind === `town`) &&
    hashFloat3Wrapper(Math.round(e.x * 4), Math.round(e.z * 4), 5151) < 0.8
  );
}

function buildAwning(e, t, n, r, i, a) {
  let o = t + r * 0.06,
    s = t + r * 3.1,
    c = i + 3.75,
    l = i + 2.95,
    u = 0.3,
    d = e.p(t + r * 1.2, l, n);
  e.lampFor(e.px(d), l - 0.2, e.pz(d));
  for (let t = 0; t < 3; t++) {
    let r = n - a + (2 * a * t) / 3,
      i = n - a + (2 * a * (t + 1)) / 3;
    e.color(flowerColors.awning).data(blockKinds.CLOTH, 0.31, 0, 0),
      e.quad(e.p(o, c, r), e.p(s, l, r), e.p(s, l, i), e.p(o, c, i), 0, r, 0.3, i),
      e.color(flowerColors.awningEdge).data(blockKinds.CLOTH, 0.47, 0, 0),
      e.quad(e.p(s, l - u, r), e.p(s, l - u, i), e.p(s, l, i), e.p(s, l, r), r * 1.6, 0, i * 1.6, u);
  }
  e.color([0.012, 0.014, 0.02]).data(blockKinds.PLAIN, 0.3, 1, 0);
  for (let t of [n - a + 0.05, n + a - 0.05])
    e.quad(e.p(o, c - 1.1, t), e.p(s, l - 0.02, t), e.p(s, l + 0.04, t), e.p(o, c - 1.04, t), 0, 0, 3, 0.06);
}

var hallSignCache = new Map();

function hallSignSlots(e) {
  let t = hallSignCache.get(e.key);
  if (t) return t;
  let n = [];
  for (let t = e.x0 + 5.5; t < e.x1 - 4.5; t += 7.2) n.push(t);
  let [r, i] = e.key.split(`:`).map(Number),
    a = hashInt3(r, i, 4242) >>> 5,
    o = Math.floor(n.length / 2);
  t = [];
  let s = 0;
  for (let e of [-1, 1]) for (let r of [o - 1, o]) t.push({ x: n[r], side: e, n: (s++ + a) % 4 });
  return hallSignCache.size > 400 && hallSignCache.clear(), hallSignCache.set(e.key, t), t;
}

var srgbDecode2 = (e) => (e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4);

var hexToLinearRGB2 = (e) => [srgbDecode2(((e >> 16) & 255) / 255), srgbDecode2(((e >> 8) & 255) / 255), srgbDecode2((e & 255) / 255)];

var qo = [4872824, 6057871, 3885670, 7045013, 5596538, 8228515, 4477806].map(hexToLinearRGB2);

var Jo = [2832998, 3821696, 3625066, 3097712, 9060400, 4876896, 10115636].map(hexToLinearRGB2);

var Yo = [
    14263361, 15259040, 13132860, 13204074, 8364154, 4164748, 7110616, 9202880, 11026476, 14203e3, 2903968,
    14725168, 15321520, 6000569,
  ].map(hexToLinearRGB2);

var Xo = [3692720, 5257376, 12077088, 2123896, 9445424, 2635912, 3829413, 12737066].map(hexToLinearRGB2);

var Zo = [14725168, 13123628, 3116906, 3692720, 14252586].map(hexToLinearRGB2);

var worldColors = {
    cobble: hexToLinearRGB2(8024208),
    dirt: hexToLinearRGB2(10254932),
    paving: hexToLinearRGB2(8682902),
    garden: hexToLinearRGB2(2771514),
    meadow: hexToLinearRGB2(3103300),
    groveFloor: hexToLinearRGB2(3363916),
    wheat: hexToLinearRGB2(12098106),
    knoll: hexToLinearRGB2(3824180),
    cypress: hexToLinearRGB2(1194534),
    olive: hexToLinearRGB2(4875384),
    trunk: hexToLinearRGB2(3811868),
    stone: hexToLinearRGB2(9413304),
    churchRoof: hexToLinearRGB2(3426684),
    spire: hexToLinearRGB2(2504286),
    chimney: hexToLinearRGB2(4866640),
    iron: hexToLinearRGB2(1316380),
    plinth: hexToLinearRGB2(3947080),
    lampGlass: [1, 0.74, 0.3],
    warm: [1, 0.62, 0.2],
    hay: hexToLinearRGB2(13214780),
    water: hexToLinearRGB2(2775706),
    cafeRed: hexToLinearRGB2(11874844),
    cafeDado: hexToLinearRGB2(3828282),
    cafeGreen: hexToLinearRGB2(5931072),
    cafeFloor: hexToLinearRGB2(13145658),
    cafeFacade: hexToLinearRGB2(15119928),
    galWall: hexToLinearRGB2(8005168),
    galDado: hexToLinearRGB2(3811874),
    galCeil: hexToLinearRGB2(14208432),
    galFloor: hexToLinearRGB2(10129286),
    galFacade: hexToLinearRGB2(12170148),
    gold: hexToLinearRGB2(13936698),
    wood: hexToLinearRGB2(6964260),
    baize: hexToLinearRGB2(3111498),
    ivory: hexToLinearRGB2(15262416),
    bottle: hexToLinearRGB2(2779706),
  };

var Qo = [
    [1, 0.85, 0.5],
    [1, 0.6, 0.2],
    [1, 0.95, 0.8],
    [1, 0.4, 0.25],
    [0.6, 0.85, 1],
  ];

var $o = (e, t) => e[t % e.length];

function buildCurbPattern(e, t, n, r) {
  let i = [e, t],
    a = [0],
    o = Math.max(1, Math.ceil((n - t) / 6.5));
  for (let e = 1; e <= o; e++) i.push(t + ((n - t) * e) / o), a.push(1);
  return i.push(r), a.push(2), [i, a];
}

var blockMaterialPairs = {
  town: [blockKinds.GARDEN, worldColors.garden],
  plaza: [blockKinds.PAVING, worldColors.paving],
  grove: [blockKinds.GRASS, worldColors.groveFloor],
  field: [blockKinds.WHEAT, worldColors.wheat],
  meadow: [blockKinds.GRASS, worldColors.meadow],
  knoll: [blockKinds.GRASS, worldColors.knoll],
};

function buildStreetGround(e, t, n) {
  let r = cachedCurve1(t),
    i = cachedCurve1(t + 1),
    a = cachedCurve2(n),
    o = cachedCurve2(n + 1),
    [s, c] = buildCurbPattern(r, r + cachedCurve3(t), i - cachedCurve3(t + 1), i),
    [l, u] = buildCurbPattern(a, a + cachedCurve4(n), o - cachedCurve4(n + 1), o),
    d = getBlock(t, n),
    f = $a(d.kind),
    [p, m] = blockMaterialPairs[d.kind],
    h = getStreet(`x`, t, n).paved,
    g = getStreet(`x`, t + 1, n).paved,
    _ = getStreet(`z`, t, n).paved,
    v = getStreet(`z`, t, n + 1).paved,
    y = (e, t) => $a(cachedHash(e - 1, t - 1)) || $a(cachedHash(e, t - 1)) || $a(cachedHash(e - 1, t)) || $a(cachedHash(e, t)),
    b = s.length - 1,
    x = l.length - 1,
    S = new Float64Array((b + 1) * (x + 1)),
    C = new Float32Array((b + 1) * (x + 1)),
    w = [];
  for (let e = t - 1; e <= t + 1; e++)
    for (let t = n - 1; t <= n + 1; t++)
      for (let n of getBlock(e, t).houses) {
        if (n.shed) continue;
        let e = n.church ? 1.4 : n.shop ? 2 : n.lit > 0.3 ? 0.55 + n.lit : 0;
        e > 0 &&
          n.x1 > r - 14 &&
          n.x0 < i + 14 &&
          n.z1 > a - 14 &&
          n.z0 < o + 14 &&
          w.push(n.x0, n.x1, n.z0, n.z1, e);
      }
  for (let e = 0; e <= x; e++)
    for (let t = 0; t <= b; t++) {
      let n = s[t],
        r = l[e];
      S[e * (b + 1) + t] = heightAt(n, r);
      let i = 0;
      for (let e = 0; e < w.length; e += 5) {
        let t = Math.max(w[e] - n, 0, n - w[e + 1]),
          a = Math.max(w[e + 2] - r, 0, r - w[e + 3]),
          o = t * t + a * a;
        if (o < 169) {
          let t = Math.sqrt(o);
          i += w[e + 4] * Math.exp(-t * 0.36) * Math.min(1, (13 - t) / 4);
        }
      }
      C[e * (b + 1) + t] = Math.min(i, 1.6) * 0.5;
    }
  for (let r = 0; r < x; r++)
    for (let i = 0; i < b; i++) {
      let a = c[i],
        o = u[r],
        x = s[i],
        w = s[i + 1],
        T = l[r],
        E = l[r + 1],
        D = S[r * (b + 1) + i],
        O = S[r * (b + 1) + i + 1],
        k = S[(r + 1) * (b + 1) + i],
        A = S[(r + 1) * (b + 1) + i + 1],
        j = 1,
        M = 1,
        N = 1,
        ee = 1;
      if (a === 1 && o === 1) e.color(m).data(p, (d.seed % 97) / 97, 0, 0);
      else {
        let r,
          i = 0;
        a !== 1 && o === 1
          ? ((r = a === 0 ? h : g), (i = 1))
          : a === 1 && o !== 1
            ? ((r = o === 0 ? _ : v), (i = 0))
            : (r = y(a === 0 ? t : t + 1, o === 0 ? n : n + 1)),
          e.color(r ? worldColors.cobble : worldColors.dirt).data(r ? blockKinds.COBBLE : blockKinds.DIRT, 0.37, i, 0),
          f && o === 1 && (a === 0 ? (M = N = 0.72) : a === 2 && (j = ee = 0.72)),
          f && a === 1 && (o === 0 ? (j = M = 0.72) : o === 2 && (ee = N = 0.72));
      }
      let te = e.p(x, k, E),
        P = e.p(w, A, E),
        ne = e.p(w, O, T),
        re = e.p(x, D, T);
      e.lampFor((e.px(te) + e.px(ne)) / 2, (k + O) / 2, (e.pz(te) + e.pz(ne)) / 2);
      let ie = e.gu(x),
        ae = e.gu(w),
        oe = e.gv(E),
        se = e.gv(T),
        FORMAT_37488 = r * (b + 1) + i,
        FORMAT_37489 = (r + 1) * (b + 1) + i;
      e.quadW(te, P, ne, re, ie, oe, ae, se, j, M, N, ee, C[FORMAT_37489], C[FORMAT_37489 + 1], C[FORMAT_37488 + 1], C[FORMAT_37488]);
      // 模型生成管理器：只在非建筑地块加一层水墨铺装；默认风格返回 false，逐点不变。
      buildManagedStreetAccent(e, {
        x0: x, x1: w, z0: T, z1: E,
        y00: D, y10: O, y01: k, y11: A,
        kind: d.kind, seed: d.seed,
        pavedX: h || g, pavedZ: _ || v,
      });
    }
}

function buildWallFace(e, t, n, r, i, a, o, s, c, l, u) {
  let d = Math.hypot(r - t, i - n),
    f = Math.max(1, Math.round(d / 2.7)),
    p = c.eave / c.stories,
    m = e.p(t, a, n),
    h = e.p(r, a, i),
    g = e.p(r, s, i),
    _ = e.p(t, s, n);
  return (
    e.lampFor((e.px(m) + e.px(h)) / 2, o + 2.4, (e.pz(m) + e.pz(h)) / 2),
    e.data(blockKinds.WALL, c.seed, u ? c.stories : 0, l),
    e.quad(m, h, g, _, 0, (a - o) / p, f, c.stories, 0.74, 0.74, 1, 1),
    f
  );
}

function buildHouse(e, t, n, r) {
  // 模型生成管理器：水墨风格下换一整套中式房屋几何；orig/cel 由管理器返回 false 走原逻辑。
  if (buildManagedHouse(e, t, n)) return;
  let i = r.home,
    a = n.church ? worldColors.stone : $o(i ? qo : Yo, n.wall),
    o = n.church ? worldColors.churchRoof : $o(i ? Jo : Xo, n.roof),
    { x0: s, x1: c, z0: l, z1: LUMINANCE_ALPHA_FORMAT } = n,
    d = n.baseY,
    f = d + n.eave,
    p = f + n.rise,
    m = Math.min(heightAt(s, l), heightAt(c, l), heightAt(s, LUMINANCE_ALPHA_FORMAT), heightAt(c, LUMINANCE_ALPHA_FORMAT), d) - 0.6,
    h = Math.min(n.lit, 0.97),
    g = n.church ? 2 : 0,
    _ = g + h,
    v = (n.shop ? 1 : g) + h;
  e.color(a),
    buildWallFace(e, s, LUMINANCE_ALPHA_FORMAT, c, LUMINANCE_ALPHA_FORMAT, m, d, f, n, n.face === `S` ? v : _, !0),
    buildWallFace(e, c, LUMINANCE_ALPHA_FORMAT, c, l, m, d, f, n, n.face === `E` ? v : _, !0),
    buildWallFace(e, c, l, s, l, m, d, f, n, n.face === `N` ? v : _, !0),
    buildWallFace(e, s, l, s, LUMINANCE_ALPHA_FORMAT, m, d, f, n, n.face === `W` ? v : _, !0);
  let y = n.shed ? 0.2 : 0.38,
    b = n.eave / n.stories;
  if ((e.data(blockKinds.WALL, n.seed, 0, 0), n.roofType === `hip`))
    e.color(o),
      e.lampFor(e.px(e.p((s + c) / 2, f, (l + LUMINANCE_ALPHA_FORMAT) / 2)), f, e.pz(e.p((s + c) / 2, f, (l + LUMINANCE_ALPHA_FORMAT) / 2))),
      buildHipRoof(e, n, y);
  else if (n.ridge === `x`) {
    let t = (l + LUMINANCE_ALPHA_FORMAT) / 2,
      r = (LUMINANCE_ALPHA_FORMAT - l) / 2,
      i = Math.hypot(r, n.rise),
      d = (y * n.rise) / r,
      m = Math.max(1, Math.round((LUMINANCE_ALPHA_FORMAT - l) / 2.7));
    e.color(a),
      e.lampFor(e.px(e.p(c, f, t)), f, e.pz(e.p(c, f, t))),
      e.tri(
        e.p(c, f, LUMINANCE_ALPHA_FORMAT),
        e.p(c, f, l),
        e.p(c, p, t),
        0,
        n.stories,
        m,
        n.stories,
        m / 2,
        n.stories + n.rise / b,
        1,
        1,
        1.1,
      ),
      e.tri(
        e.p(s, f, l),
        e.p(s, f, LUMINANCE_ALPHA_FORMAT),
        e.p(s, p, t),
        0,
        n.stories,
        m,
        n.stories,
        m / 2,
        n.stories + n.rise / b,
        1,
        1,
        1.1,
      ),
      e.color(o).data(blockKinds.ROOF, n.seed, i, 0);
    let h = c - s + 2 * y,
      g = i * (1 + y / r);
    e.quad(
      e.p(s - y, f - d, LUMINANCE_ALPHA_FORMAT + y),
      e.p(c + y, f - d, LUMINANCE_ALPHA_FORMAT + y),
      e.p(c + y, p, t),
      e.p(s - y, p, t),
      0,
      g,
      h,
      0,
    ),
      e.quad(
        e.p(c + y, f - d, l - y),
        e.p(s - y, f - d, l - y),
        e.p(s - y, p, t),
        e.p(c + y, p, t),
        0,
        g,
        h,
        0,
      );
  } else {
    let t = (s + c) / 2,
      r = (c - s) / 2,
      i = Math.hypot(r, n.rise),
      d = (y * n.rise) / r,
      m = Math.max(1, Math.round((c - s) / 2.7));
    e.color(a),
      e.lampFor(e.px(e.p(t, f, LUMINANCE_ALPHA_FORMAT)), f, e.pz(e.p(t, f, LUMINANCE_ALPHA_FORMAT))),
      e.tri(
        e.p(s, f, LUMINANCE_ALPHA_FORMAT),
        e.p(c, f, LUMINANCE_ALPHA_FORMAT),
        e.p(t, p, LUMINANCE_ALPHA_FORMAT),
        0,
        n.stories,
        m,
        n.stories,
        m / 2,
        n.stories + n.rise / b,
        1,
        1,
        1.1,
      ),
      e.tri(
        e.p(c, f, l),
        e.p(s, f, l),
        e.p(t, p, l),
        0,
        n.stories,
        m,
        n.stories,
        m / 2,
        n.stories + n.rise / b,
        1,
        1,
        1.1,
      ),
      e.color(o).data(blockKinds.ROOF, n.seed, i, 0);
    let h = LUMINANCE_ALPHA_FORMAT - l + 2 * y,
      g = i * (1 + y / r);
    e.quad(
      e.p(c + y, f - d, LUMINANCE_ALPHA_FORMAT + y),
      e.p(c + y, f - d, l - y),
      e.p(t, p, l - y),
      e.p(t, p, LUMINANCE_ALPHA_FORMAT + y),
      0,
      g,
      h,
      0,
    ),
      e.quad(
        e.p(s - y, f - d, l - y),
        e.p(s - y, f - d, LUMINANCE_ALPHA_FORMAT + y),
        e.p(t, p, LUMINANCE_ALPHA_FORMAT + y),
        e.p(t, p, l - y),
        0,
        g,
        h,
        0,
      );
  }
  if (n.chimney) {
    let r = chimneyPosition(n),
      i = r.x,
      a = r.z,
      o = r.top;
    if (
      (e.color(worldColors.chimney).data(blockKinds.STONE, n.seed, 0, 0),
      e.box(i - 0.36, i + 0.36, a - 0.36, a + 0.36, r.base, o),
      h > 0.5 && (n.wall + n.roof) % 3 == 0)
    )
      for (let e = 0; e < 3; e++) t.add(i, o + 0.3, a, 1.5, [0.5, 0.62, 0.95], 0.32, 6, (n.seed + e / 3) % 1);
  }
  if (n.shop) {
    let t = $o(Zo, n.wall + n.roof),
      r = d + 2.95,
      i = d + 2.35,
      a = 1.35;
    e.color(t).data(blockKinds.CLOTH, n.seed, 0, 0);
    let o, f, p, m;
    n.face === `S`
      ? ((o = e.p(s + 0.3, i, LUMINANCE_ALPHA_FORMAT + a)),
        (f = e.p(c - 0.3, i, LUMINANCE_ALPHA_FORMAT + a)),
        (p = e.p(c - 0.3, r, LUMINANCE_ALPHA_FORMAT)),
        (m = e.p(s + 0.3, r, LUMINANCE_ALPHA_FORMAT)))
      : n.face === `N`
        ? ((o = e.p(c - 0.3, i, l - a)),
          (f = e.p(s + 0.3, i, l - a)),
          (p = e.p(s + 0.3, r, l)),
          (m = e.p(c - 0.3, r, l)))
        : n.face === `E`
          ? ((o = e.p(c + a, i, LUMINANCE_ALPHA_FORMAT - 0.3)),
            (f = e.p(c + a, i, l + 0.3)),
            (p = e.p(c, r, l + 0.3)),
            (m = e.p(c, r, LUMINANCE_ALPHA_FORMAT - 0.3)))
          : ((o = e.p(s - a, i, l + 0.3)),
            (f = e.p(s - a, i, LUMINANCE_ALPHA_FORMAT - 0.3)),
            (p = e.p(s, r, LUMINANCE_ALPHA_FORMAT - 0.3)),
            (m = e.p(s, r, l + 0.3))),
      e.lampFor(e.px(o), i, e.pz(o)),
      e.quad(o, f, p, m, 0, 0, n.face === `S` || n.face === `N` ? c - s : LUMINANCE_ALPHA_FORMAT - l, 1.5);
  }
  let x = n.face === `W` ? s - 0.2 : n.face === `E` ? c + 0.2 : (s + c) / 2,
    S = n.face === `N` ? l - 0.2 : n.face === `S` ? LUMINANCE_ALPHA_FORMAT + 0.2 : (l + LUMINANCE_ALPHA_FORMAT) / 2;
  h > 0.3 && t.add(x, d + n.eave * 0.55, S, 1, worldColors.warm, 0.9 + h, 1, n.seed);
}

function buildHipRoof(e, t, n) {
  let r = (t.ridge === `x` ? t.z1 - t.z0 : t.x1 - t.x0) / 2,
    i = t.rise / r,
    a = t.baseY + t.eave,
    o = t.x0 - n,
    s = t.x1 + n,
    c = t.z0 - n,
    l = t.z1 + n,
    u = a - n * i,
    d = s - o,
    f = l - c,
    p = Math.min(d, f) / 2,
    m = Math.min(a + t.rise, u + i * p),
    h = (m - u) / i,
    g = Math.hypot(h, m - u);
  e.data(blockKinds.ROOF, t.seed, g, 0);
  let _ = e.p(o, u, l),
    v = e.p(s, u, l),
    y = e.p(s, u, c),
    b = e.p(o, u, c),
    x = e.p(o + h, m, l - h),
    S = e.p(s - h, m, l - h),
    C = e.p(s - h, m, c + h),
    w = e.p(o + h, m, c + h);
  e.quad(_, v, S, x, 0, g, d, 0),
    e.quad(v, y, C, S, 0, g, f, 0),
    e.quad(y, b, w, C, 0, g, d, 0),
    e.quad(b, _, x, w, 0, g, f, 0),
    d - 2 * h > 0.05 && f - 2 * h > 0.05 && e.quad(x, S, C, w, 0, 0, d - 2 * h, f - 2 * h);
}

function buildChurchTower(e, t, n) {
  let r = n.church;
  if (!r) return;
  let i = r.tower,
    a = r.baseY - 0.8,
    o = r.baseY + r.towerH,
    s = o + r.spireH,
    c = { eave: r.towerH, stories: 3, seed: 0.613, wall: 0 };
  e.color(worldColors.stone),
    buildWallFace(e, i.x0, i.z1, i.x1, i.z1, a, r.baseY, o, c, 2.9, !0),
    buildWallFace(e, i.x1, i.z1, i.x1, i.z0, a, r.baseY, o, c, 2.9, !0),
    buildWallFace(e, i.x1, i.z0, i.x0, i.z0, a, r.baseY, o, c, 2.9, !0),
    buildWallFace(e, i.x0, i.z0, i.x0, i.z1, a, r.baseY, o, c, 2.9, !0);
  let l = 0.3,
    u = (i.x0 + i.x1) / 2,
    d = (i.z0 + i.z1) / 2,
    f = Math.hypot(r.spireH, 2.4);
  e.color(worldColors.spire).data(blockKinds.ROOF, 0.2, f, 0).noLamp();
  let p = e.p(i.x0 - l, o, i.z1 + l),
    m = e.p(i.x1 + l, o, i.z1 + l),
    h = e.p(i.x1 + l, o, i.z0 - l),
    g = e.p(i.x0 - l, o, i.z0 - l),
    _ = e.p(u, s, d);
  e.tri(p, m, _, 0, f, 4.8, f, 2.4, 0),
    e.tri(m, h, _, 0, f, 4.8, f, 2.4, 0),
    e.tri(h, g, _, 0, f, 4.8, f, 2.4, 0),
    e.tri(g, p, _, 0, f, 4.8, f, 2.4, 0),
    t.add(u, o - 2, i.z1 + 0.4, 1.3, worldColors.warm, 2, 1, 0.5);
}

function buildLampRing(e, t, n, r, i, a, o = 10) {
  let s = [],
    c = [];
  for (let l = 0; l < o; l++) {
    let u = (l / o) * Math.PI * 2,
      d = t + Math.cos(u) * a,
      f = n + Math.sin(u) * a;
    s.push(e.p(d, i, f)), c.push(e.p(d, r, f));
  }
  let l = e.p(t, i, n);
  for (let t = 0; t < o; t++) {
    let n = (t + 1) % o;
    e.tri(l, s[n], s[t], 0.5, 0.5, 1, 0.4, 1, 0.6),
      e.quad(c[t], c[n], s[n], s[t], t * 0.3, 0, t * 0.3 + 0.3, 0.2);
  }
}

function buildLampPost(e, t, n, r, i) {
  e.color(worldColors.iron).data(blockKinds.PLAIN, 0.3 + i, 1, 0),
    buildLampRing(e, t, n, r, r + 0.035, 0.24, 8),
    e.box(t - 0.035, t + 0.035, n - 0.035, n + 0.035, r + 0.03, r + 0.69, !1),
    buildLampRing(e, t, n, r + 0.66, r + 0.7, 0.11, 8),
    e.color(worldColors.ivory).data(blockKinds.STONE, 0.3 + i, 0, 0),
    buildLampRing(e, t, n, r + 0.7, r + 0.745, 0.43, 12),
    e.color(worldColors.bottle).data(blockKinds.PLAIN, 0.6 + i, 0.6, 0),
    e.box(t - 0.14, t - 0.07, n - 0.06, n + 0.01, r + 0.745, r + 0.97),
    e.box(t - 0.12, t - 0.09, n - 0.04, n - 0.01, r + 0.97, r + 1.05, !1),
    e.color(worldColors.ivory, 1.1).data(blockKinds.PLAIN, 0.2 + i, 0.4, 0),
    e.box(t + 0.1, t + 0.16, n + 0.04, n + 0.1, r + 0.745, r + 0.86);
}

function buildBench(e, t, n, r, i, a, o) {
  let s = 0.2,
    c = r + 0.46,
    l = 0.022;
  e.color(worldColors.wood).data(blockKinds.PLAIN, 0.5 + o, 1.2, 0), e.box(t - s, t + s, n - s, n + s, c - 0.035, c);
  for (let [o, s] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    let u = t + o * 0.17,
      d = n + s * 0.17,
      f = (i && o === i) || (a && s === a);
    e.box(u - l, u + l, d - l, d + l, r, f ? c + 0.48 : c - 0.03, f);
  }
  let u = i ? t + i * 0.17 - l : t - s + 0.03,
    d = i ? t + i * 0.17 + l : t + s - 0.03,
    f = a ? n + a * 0.17 - l : n - s + 0.03,
    p = a ? n + a * 0.17 + l : n + s - 0.03;
  e.box(u, d, f, p, c + 0.4, c + 0.48), e.box(u, d, f, p, c + 0.2, c + 0.25);
}

function buildArch(e, t, n) {
  let r = n.arch;
  if (!r) return;
  let { c: i, hw: a } = n,
    o = n.axis === `x`,
    s = (t, n, r) => (o ? e.p(i + t, n, r) : e.p(r, n, i + t)),
    c = r.base + 2.9,
    l = r.under + 0.9,
    u = $o(Yo, Math.floor(r.seed * 1e3)),
    d = (e) => (e - (r.top - 3)) / 3,
    f = (e) => c + (l - c) * Math.sqrt(Math.max(0, 1 - (e / a) * (e / a))),
    p = s(0, r.under, (r.a0 + r.a1) / 2);
  e.lampFor(e.px(p), r.under - 0.5, e.pz(p));
  for (let t = 0; t < 10; t++) {
    let n = -a + (2 * a * t) / 10,
      i = -a + (2 * a * (t + 1)) / 10,
      o = f(n),
      c = f(i),
      l = (n + a) / 2.7,
      p = (i + a) / 2.7;
    e.color(u).data(blockKinds.WALL, r.seed, 1, 0.8);
    for (let t of [r.a1, r.a0]) {
      let a = s(n, o, t),
        u = s(i, c, t),
        f = s(i, r.top, t),
        m = s(n, r.top, t);
      e.tri(a, u, f, l, d(o), p, d(c), p, 1), e.tri(a, f, m, l, d(o), p, 1, l, 1);
    }
    e.color(worldColors.stone, 0.8).data(blockKinds.STONE, r.seed, 0, 0);
    let m = s(n, o, r.a0),
      h = s(i, c, r.a0),
      g = s(i, c, r.a1),
      _ = s(n, o, r.a1);
    e.quad(m, h, g, _, 0, n, r.a1 - r.a0, i);
  }
  let m = a + 0.6;
  e.color(u).data(blockKinds.WALL, r.seed, 1, 0.8);
  for (let t of [-1, 1]) {
    let n = t * a,
      i = t * m,
      o = (n + a) / 2.7,
      l = (i + a) / 2.7;
    for (let t of [r.a1, r.a0]) e.quad(s(n, c, t), s(i, c, t), s(i, r.top, t), s(n, r.top, t), o, d(c), l, 1);
    e.quad(
      s(i, c - 0.6, r.a0),
      s(i, c - 0.6, r.a1),
      s(i, r.top, r.a1),
      s(i, r.top, r.a0),
      0,
      d(c - 0.6),
      (r.a1 - r.a0) / 2.7,
      1,
    );
  }
  e.color($o(Xo, Math.floor(r.seed * 777))).data(blockKinds.ROOF, r.seed, 6, 0);
  let h = s(-m, r.top, r.a1),
    g = s(m, r.top, r.a1),
    _ = s(m, r.top, r.a0),
    v = s(-m, r.top, r.a0);
  e.quad(h, g, _, v, 0, 0, 2 * m, r.a1 - r.a0);
  let y = (r.a0 + r.a1) / 2,
    [b, x] = o ? [i, y] : [y, i];
  buildLampGlass(e, t, b, r.under + 0.35, x, 0.9);
}

function buildTree(e, t, n) {
  let r = heightAt(t.x, t.z) - 0.3,
    i = churchWorldOffset(t.x, t.z) - e.ox,
    a = spireWorldOffset(t.x, t.z) - e.oz;
  if ((e.lampFor(i, r + 2, a), t.kind === `cypress`)) {
    e.color(worldColors.cypress).data(blockKinds.CYPRESS, t.seed, 0, 0);
    let n = [];
    for (let o = 0; o <= 8; o++) {
      let s = o / 8,
        c = r + t.h * s ** 0.92,
        l = Math.sin(Math.PI * (0.1 + 0.9 * s)) ** 0.8 * (1 - 0.22 * s),
        u = [];
      for (let n = 0; n <= 7; n++) {
        let d = (n / 7) * Math.PI * 2,
          f = 1 + 0.2 * Math.sin(3 * d + s * 7 + t.seed * 10) + 0.1 * Math.sin(5 * d - s * 11 + t.seed * 3),
          p = o === 8 ? 0.02 : t.r * l * f,
          m = 0.25 * Math.sin(s * 2.6 + t.seed * 9) * s,
          h = Math.cos(d),
          g = Math.sin(d),
          _ = 0.55 + 0.45 * s;
        u.push(e.vert(i + h * p + m, c, a + g * p, h * 0.92, 0.38, g * 0.92, d * t.r, c - r, _));
      }
      n.push(u);
    }
    for (let t = 0; t < 8; t++)
      for (let r = 0; r < 7; r++) {
        let i = n[t][r],
          a = n[t][r + 1],
          o = n[t + 1][r + 1],
          s = n[t + 1][r];
        e.tri3(i, o, a), e.tri3(i, s, o);
      }
  } else {
    let o = isSpecialOlive(t, n);
    e.color(o ? oliveTrunkColor : worldColors.trunk).data(blockKinds.PLAIN, t.seed, 1.5, 0);
    let s = 0.22,
      c = e.pl(i - s, r, a + s),
      l = e.pl(i + s, r, a + s),
      u = e.pl(i + s, r, a - s),
      d = e.pl(i - s, r, a - s),
      f = t.h * 0.42,
      p = e.pl(i - s, r + f, a + s),
      m = e.pl(i + s, r + f, a + s),
      h = e.pl(i + s, r + f, a - s),
      g = e.pl(i - s, r + f, a - s);
    e.quad(c, l, m, p, 0, 0, 0.4, f),
      e.quad(l, u, h, m, 0, 0, 0.4, f),
      e.quad(u, d, g, h, 0, 0, 0.4, f),
      e.quad(d, c, p, g, 0, 0, 0.4, f),
      e.color(o ? flowerDeepColor : worldColors.olive).data(blockKinds.LEAF, t.seed, 0, 0);
    let _ = r + t.h * 0.66,
      v = t.h * 0.42,
      y = [];
    for (let n = 0; n <= 5; n++) {
      let r = n / 5,
        o = r * Math.PI,
        s = [];
      for (let n = 0; n <= 7; n++) {
        let c = (n / 7) * Math.PI * 2,
          l = 1 + 0.22 * Math.sin(3 * c + t.seed * 12 + o * 2) + 0.14 * Math.sin(5 * c + o * 3 + t.seed * 5),
          u = t.r * Math.sin(o) * l,
          d = Math.cos(c) * Math.sin(o),
          f = -Math.cos(o),
          p = Math.sin(c) * Math.sin(o);
        s.push(
          e.vert(
            i + Math.cos(c) * u,
            _ - Math.cos(o) * v * (0.85 + 0.15 * l),
            a + Math.sin(c) * u,
            d,
            f,
            p,
            c * t.r,
            r * v * 2.4,
            0.5 + 0.5 * r,
          ),
        );
      }
      y.push(s);
    }
    for (let t = 0; t < 5; t++)
      for (let n = 0; n < 7; n++) {
        let r = y[t][n],
          i = y[t][n + 1],
          a = y[t + 1][n + 1],
          o = y[t + 1][n];
        e.tri3(r, a, i), e.tri3(r, o, a);
      }
  }
}

function buildLampGlass(e, t, n, r, i, a = 1, o = 1.55) {
  e
    .rgb(...worldColors.lampGlass)
    .data(blockKinds.GLOW, 0, 5.5, 0)
    .noLamp(),
    e.box(n - 0.16, n + 0.16, i - 0.16, i + 0.16, r - 0.24, r + 0.2),
    t.add(n, r, i, o, worldColors.lampGlass, 1.25 * a, 0, hashFloat3(Math.round(n * 7), Math.round(i * 7), 5));
}

function buildLamp(e, t, n, r) {
  if (n.hang)
    e.color(worldColors.iron).data(blockKinds.PLAIN, 0.3, 1, 0).noLamp(),
      e.box(n.x - 0.025, n.x + 0.025, n.z - 0.025, n.z + 0.025, n.y + 0.2, n.y + 0.75, !1),
      buildLampGlass(e, t, n.x, n.y, n.z, n.power ?? 1, n.halo ?? 1.55);
  else {
    if (n.post) {
      let t = heightAt(n.x, n.z);
      e.color(worldColors.iron).data(blockKinds.PLAIN, 0.3, 1, 0).noLamp(),
        e.box(n.x - 0.07, n.x + 0.07, n.z - 0.07, n.z + 0.07, t - 0.3, n.y - 0.2, !1);
    } else if (r) {
      let t = 0.55;
      e.color(worldColors.iron).data(blockKinds.PLAIN, 0.3, 1, 0).noLamp(),
        r.axis === `x`
          ? e.box(
              Math.min(n.x, n.x + n.side * t),
              Math.max(n.x, n.x + n.side * t),
              n.z - 0.04,
              n.z + 0.04,
              n.y + 0.22,
              n.y + 0.3,
            )
          : e.box(
              n.x - 0.04,
              n.x + 0.04,
              Math.min(n.z, n.z + n.side * t),
              Math.max(n.z, n.z + n.side * t),
              n.y + 0.22,
              n.y + 0.3,
            );
    }
    buildLampGlass(e, t, n.x, n.y, n.z);
  }
}

function buildStringLights(e, t) {
  if (!t.strings.length) return;
  let n = t.axis === `x`;
  t.strings.forEach((r, i) => {
    let a = heightAt(...(n ? [t.c, r] : [r, t.c]));
    for (let o = 0; o <= 8; o++) {
      let s = o / 8,
        c = (s * 2 - 1) * (t.hw - 0.2),
        l = a + 5.6 - 1 * (1 - (2 * s - 1) * (2 * s - 1)),
        [u, d] = n ? [t.c + c, r] : [r, t.c + c];
      e.add(u, l, d, 0.34, Qo[(o + i) % Qo.length], 1.5, 3, o * 0.13);
    }
  });
}

function buildProps(e, t, n) {
  for (let t of n.solids) {
    if (!t.fountain) continue;
    let n = t.top - 0.9;
    e.color(worldColors.stone).data(blockKinds.STONE, 0.4, 0, 0);
    let r = (t.x0 + t.x1) / 2,
      i = (t.z0 + t.z1) / 2,
      a = e.p(r, n, i);
    e.lampFor(e.px(a), n + 1, e.pz(a)),
      e.box(t.x0, t.x1, t.z0, t.z1, n - 0.4, t.top),
      e.box(r - 0.3, r + 0.3, i - 0.3, i + 0.3, t.top, t.top + 1.3),
      e.color(worldColors.water).data(blockKinds.PLAIN, 0.7, 2, 0);
    let o = e.p(t.x0 + 0.3, t.top + 0.02, t.z1 - 0.3),
      s = e.p(t.x1 - 0.3, t.top + 0.02, t.z1 - 0.3),
      c = e.p(t.x1 - 0.3, t.top + 0.02, t.z0 + 0.3),
      l = e.p(t.x0 + 0.3, t.top + 0.02, t.z0 + 0.3);
    e.quad(o, s, c, l, 0, 0, 2.6, 2.6);
  }
  for (let t of n.props) {
    if (t.type === `stall`) {
      let n = heightAt(t.x, t.z),
        r = e.p(t.x, n + 1, t.z);
      e.lampFor(e.px(r), n + 1.2, e.pz(r)),
        e.color(worldColors.wood).data(blockKinds.PLAIN, 0.4, 1.6, 0),
        e.box(t.x - 1.5, t.x + 1.5, t.z - 0.6, t.z + 0.6, n + 0.75, n + 0.85);
      for (let [r, i] of [
        [-1.4, -0.5],
        [1.4, -0.5],
        [-1.4, 0.5],
        [1.4, 0.5],
      ])
        e.box(t.x + r - 0.05, t.x + r + 0.05, t.z + i - 0.05, t.z + i + 0.05, n, n + 2.25, !1);
      let i = [
        [0.95, 0.45, 0.08],
        [0.85, 0.12, 0.08],
        [0.95, 0.8, 0.15],
        [0.35, 0.6, 0.15],
        [0.55, 0.15, 0.45],
      ];
      for (let r = 0; r < 5; r++) {
        e.color(i[(r + Math.floor(t.seed * 5)) % 5]).data(blockKinds.LEAF, t.seed + r * 0.1, 0, 0);
        let a = t.x - 1.2 + r * 0.6;
        e.box(a - 0.24, a + 0.24, t.z - 0.4, t.z + 0.4, n + 0.85, n + 1.05 + (r % 2) * 0.06);
      }
      e.color($o(Zo, Math.floor(t.seed * 97))).data(blockKinds.CLOTH, t.seed, 0, 0),
        e.quad(
          e.p(t.x - 1.7, n + 2.05, t.z + 1),
          e.p(t.x + 1.7, n + 2.05, t.z + 1),
          e.p(t.x + 1.7, n + 2.55, t.z - 0.8),
          e.p(t.x - 1.7, n + 2.55, t.z - 0.8),
          0,
          0,
          3.4,
          1.9,
        );
      continue;
    }
    if (t.type !== `stack`) continue;
    let n = heightAt(t.x, t.z) - 0.2,
      r = t.r * 1.7,
      i = churchWorldOffset(t.x, t.z) - e.ox,
      a = spireWorldOffset(t.x, t.z) - e.oz;
    e.color(worldColors.hay).data(blockKinds.WHEAT, t.seed, 0, 0), e.lampFor(i, n + 1, a);
    let o = [],
      s = [];
    for (let c = 0; c <= 8; c++) {
      let l = (c / 8) * Math.PI * 2,
        u = Math.cos(l),
        d = Math.sin(l);
      o.push(e.vert(i + u * t.r, n, a + d * t.r, u, 0.3, d, l * t.r, 0, 0.7)),
        s.push(e.vert(i + u * t.r * 0.85, n + r * 0.5, a + d * t.r * 0.85, u, 0.5, d, l * t.r, r * 0.5, 0.9));
    }
    let c = e.vert(i, n + r, a, 0, 1, 0, 0, r, 1);
    for (let t = 0; t < 8; t++)
      e.tri3(o[t], s[t + 1], o[t + 1]), e.tri3(o[t], s[t], s[t + 1]), e.tri3(s[t], c, s[t + 1]);
  }
}

var gs = 2;

var _s = [
    [0, 0, 1, 1],
    [0.33, 0.42, 0.8, 0.82],
    [0.78, 0.64, 1, 0.98],
    [0.45, 0.02, 0.92, 0.42],
    [0.1, 0.05, 0.45, 0.98],
    [0, 0.42, 0.34, 0.99],
  ];

function buildHallInterior(e, t, n) {
  let FORMAT_1003 = n.hall;
  if (!FORMAT_1003) return;
  let i = FORMAT_1003.theme === `cafe`,
    a = FORMAT_1003.z0 + FORMAT_1003.wall,
    o = FORMAT_1003.z1 - FORMAT_1003.wall,
    s = FORMAT_1003.zc,
    c = Math.max(2, Math.round((FORMAT_1003.x1 - FORMAT_1003.x0) / 6)),
    l = [];
  for (let e = 0; e <= c; e++) l.push(FORMAT_1003.x0 + ((FORMAT_1003.x1 - FORMAT_1003.x0) * e) / c);
  let u = Math.min(heightAt(FORMAT_1003.x0, s), heightAt(FORMAT_1003.x1, s), FORMAT_1003.baseY) - 0.7;
  FORMAT_1003.baseY + 1.15;
  let d = (t, n, r) => {
    let i = e.p(t, n, r);
    e.lampFor(e.px(i), n, e.pz(i));
  };
  for (let t = 0; t < c; t++) {
    let n = l[t],
      c = l[t + 1],
      f = (n + c) / 2;
    for (let [t, l] of [
      [a, s],
      [s, o],
    ]) {
      d(f, FORMAT_1003.baseY, (t + l) / 2),
        e.color(i ? worldColors.cafeFloor : worldColors.galFloor).data(i ? blockKinds.DIRT : blockKinds.PAVING, 2.4, 0, 0);
      let a = 0.05,
        o = e.p(n, heightAt(n, l) + a, l),
        s = e.p(c, heightAt(c, l) + a, l),
        u = e.p(c, heightAt(c, t) + a, t),
        p = e.p(n, heightAt(n, t) + a, t);
      e.quadW(o, s, u, p, e.gu(n), e.gv(l), e.gu(c), e.gv(t), 1, 1, 1, 1, 0.22, 0.22, 0.22, 0.22);
    }
    for (let [t, s] of [
      [a, !1],
      [o, !0],
    ]) {
      let a = s ? c : n,
        o = s ? n : c;
      d(f, FORMAT_1003.baseY + 2.2, t), e.color(i ? worldColors.cafeDado : worldColors.galDado).data(blockKinds.WALL, 2.31, 0, 0);
      let l = heightAt(a, t) + 1.15,
        p = heightAt(o, t) + 1.15;
      e.quad(
        e.p(a, u, t),
        e.p(o, u, t),
        e.p(o, p, t),
        e.p(a, l, t),
        a / 2.7,
        0,
        o / 2.7,
        0.4,
        0.8,
        0.8,
        1,
        1,
      ),
        e.color(i ? worldColors.cafeRed : worldColors.galWall).data(blockKinds.WALL, 2.67, 0, 0),
        e.quad(
          e.p(a, l, t),
          e.p(o, p, t),
          e.p(o, FORMAT_1003.under, t),
          e.p(a, FORMAT_1003.under, t),
          a / 2.7,
          0.4,
          o / 2.7,
          1.5,
          1,
          1,
          0.9,
          0.9,
        );
    }
    d(f, FORMAT_1003.under, s),
      e.color(i ? worldColors.cafeGreen : worldColors.galCeil).data(blockKinds.STONE, 2.5, 0, 0),
      e.quad(e.p(n, FORMAT_1003.under, a), e.p(c, FORMAT_1003.under, a), e.p(c, FORMAT_1003.under, o), e.p(n, FORMAT_1003.under, o), n, a, c, o),
      e.color(worldColors.wood).data(blockKinds.PLAIN, 2.2, 1.4, 0),
      e.box(n - 0.12, n + 0.12, a, o, FORMAT_1003.under - 0.22, FORMAT_1003.under + 0.02, !1),
      d(f, FORMAT_1003.top, s),
      e.color($o(Xo, Math.floor(FORMAT_1003.seed * 997))).data(blockKinds.ROOF, FORMAT_1003.seed, 8, 0),
      e.quad(
        e.p(n, FORMAT_1003.top, FORMAT_1003.z1),
        e.p(c, FORMAT_1003.top, FORMAT_1003.z1),
        e.p(c, FORMAT_1003.top, FORMAT_1003.z0),
        e.p(n, FORMAT_1003.top, FORMAT_1003.z0),
        n,
        0,
        c,
        FORMAT_1003.z1 - FORMAT_1003.z0,
      );
  }
  let f = { eave: FORMAT_1003.top - FORMAT_1003.baseY, stories: 1, seed: FORMAT_1003.seed };
  e.color($o(Yo, Math.floor(FORMAT_1003.seed * 613)));
  for (let t = 0; t < c; t++)
    buildWallFace(e, l[t], FORMAT_1003.z1, l[t + 1], FORMAT_1003.z1, u, FORMAT_1003.baseY, FORMAT_1003.top, f, 0.85, !0),
      buildWallFace(e, l[t + 1], FORMAT_1003.z0, l[t], FORMAT_1003.z0, u, FORMAT_1003.baseY, FORMAT_1003.top, f, 0.85, !0);
  let p = 2.3,
    m = 3.75,
    h = i ? worldColors.cafeFacade : worldColors.galFacade;
  for (let [n, a] of [
    [FORMAT_1003.x0, -1],
    [FORMAT_1003.x1, 1],
  ]) {
    let o = heightAt(n, s),
      c = (e) => {
        let t = Math.abs(e - s);
        return t < FORMAT_1003.door
          ? o + p + 1.4500000000000002 * Math.sqrt(Math.max(0, 1 - (t / FORMAT_1003.door) * (t / FORMAT_1003.door)))
          : u;
      },
      l = (e) => FORMAT_1003.top + Math.max(0, 1.5 - Math.abs(e - s) * 0.42);
    d(n + a * 0.5, o + 2.5, s);
    for (let t = 0; t < 16; t++) {
      let u = FORMAT_1003.z0 + ((FORMAT_1003.z1 - FORMAT_1003.z0) * t) / 16,
        d = FORMAT_1003.z0 + ((FORMAT_1003.z1 - FORMAT_1003.z0) * (t + 1)) / 16;
      for (let t of [n, n - a * FORMAT_1003.wall]) {
        e.color(t === n ? h : i ? worldColors.cafeRed : worldColors.galWall).data(blockKinds.WALL, 0.5 + (t === n ? 0 : gs), 0, 0);
        let r = e.p(t, c(u), u),
          a = e.p(t, c(d), d),
          s = e.p(t, l(d), d),
          f = e.p(t, l(u), u),
          p = (e) => (e - o) / 3;
        e.tri(r, a, s, u / 2.7, p(c(u)), d / 2.7, p(c(d)), d / 2.7, p(l(d))),
          e.tri(r, s, f, u / 2.7, p(c(u)), d / 2.7, p(l(d)), u / 2.7, p(l(u)));
      }
      Math.abs((u + d) / 2 - s) < FORMAT_1003.door &&
        (e.color(worldColors.stone, 0.9).data(blockKinds.STONE, 0.4, 0, 0),
        e.quad(
          e.p(n, c(u), u),
          e.p(n - a * FORMAT_1003.wall, c(u), u),
          e.p(n - a * FORMAT_1003.wall, c(d), d),
          e.p(n, c(d), d),
          0,
          u,
          FORMAT_1003.wall,
          d,
        ));
    }
    for (let t of [-FORMAT_1003.door, FORMAT_1003.door])
      e.color(worldColors.stone, 0.9).data(blockKinds.STONE, 0.4, 0, 0),
        e.quad(
          e.p(n, u, s + t),
          e.p(n - a * FORMAT_1003.wall, u, s + t),
          e.p(n - a * FORMAT_1003.wall, o + p, s + t),
          e.p(n, o + p, s + t),
          0,
          0,
          FORMAT_1003.wall,
          p,
        );
    for (let t of [-3.6, 3.6]) {
      let o = Math.sign(t),
        c = n + a * 1.5,
        l = s + t,
        u = l - o * 0.8;
      buildLampPost(e, c, u, heightAt(c, u), 0),
        buildBench(e, c, l, heightAt(c, l), 0, o, 0),
        buildBench(e, c, u - o * 0.8, heightAt(c, u - o * 0.8), 0, -o, 0),
        i && buildVase(e, c + 0.12, u - o * 0.1, heightAt(c, u) + 0.745, 0, (FORMAT_1003.seed * 13 + t + a) % 1);
    }
    i && buildAwning(e, n, s, a, o, (FORMAT_1003.z1 - FORMAT_1003.z0) / 2 - 0.15),
      e
        .rgb(1, i ? 0.72 : 0.84, i ? 0.22 : 0.52)
        .data(blockKinds.GLOW, 0, 2.6, 0)
        .noLamp();
    let f = n + a * 0.04,
      g = n + a * 0.14;
    e.box(Math.min(f, g), Math.max(f, g), s - 1.9, s + 1.9, o + m + 0.35, o + m + 1),
      t.add(n + a * 0.6, o + m + 0.7, s, 3.4, i ? [1, 0.7, 0.25] : [1, 0.88, 0.6], 0.9, 3, FORMAT_1003.seed);
  }
  if (i) {
    let t = FORMAT_1003.obstacles[0],
      n = t.top - 0.86;
    d((t.x0 + t.x1) / 2, t.top, s),
      e.color(worldColors.wood).data(blockKinds.PLAIN, 2.4, 1.6, 0),
      e.box(t.x0, t.x1, t.z0, t.z1, n, t.top - 0.02, !1),
      e.color(worldColors.baize).data(blockKinds.PLAIN, 2.7, 1.2, 0),
      e.quad(
        e.p(t.x0 + 0.1, t.top, t.z1 - 0.1),
        e.p(t.x1 - 0.1, t.top, t.z1 - 0.1),
        e.p(t.x1 - 0.1, t.top, t.z0 + 0.1),
        e.p(t.x0 + 0.1, t.top, t.z0 + 0.1),
        0,
        0,
        2.6,
        1.3,
      ),
      e.color(worldColors.wood, 1.3);
    for (let [n, r, i, a] of [
      [t.x0, t.x1, t.z0, t.z0 + 0.1],
      [t.x0, t.x1, t.z1 - 0.1, t.z1],
      [t.x0, t.x0 + 0.1, t.z0, t.z1],
      [t.x1 - 0.1, t.x1, t.z0, t.z1],
    ])
      e.box(n, r, i, a, t.top - 0.02, t.top + 0.05);
    let i = (t.x0 + t.x1) / 2;
    for (let [n, r, a] of [
      [i - 0.5, s + 0.2, worldColors.ivory],
      [i + 0.3, s - 0.25, [0.6, 0.05, 0.04]],
      [i + 0.6, s + 0.1, worldColors.gold],
    ]) {
      e.color(a).data(blockKinds.FIGURE, 2.5, 0.5, 0);
      let i = e.p(n, t.top + 0.04, r),
        o = e.px(i),
        s = e.pz(i),
        c = t.top + 0.045;
      for (let t = 0; t < 6; t++) {
        let n = (t / 6) * Math.PI * 2,
          r = ((t + 1) / 6) * Math.PI * 2;
        e.tri(
          e.pl(o, c + 0.045, s),
          e.pl(o + Math.cos(n) * 0.045, c, s + Math.sin(n) * 0.045),
          e.pl(o + Math.cos(r) * 0.045, c, s + Math.sin(r) * 0.045),
          0,
          0,
          0.05,
          0,
          0.05,
          0.05,
        );
      }
    }
    for (let t = FORMAT_1003.x0 + 6; t < FORMAT_1003.x1 - 5; t += 6.5)
      for (let n of [-1, 1]) {
        let i = n < 0 ? a + 0.95 : o - 0.95,
          s = heightAt(t, i) + 0.05;
        d(t, s + 0.8, i),
          buildLampPost(e, t, i, s, gs),
          (Math.round(t) + +(n > 0)) % 2 == 0 &&
            buildVase(e, t + 0.1, i + n * 0.12, s + 0.745, gs, (FORMAT_1003.seed * 7 + t * 0.13) % 1);
        for (let n of [-0.75, 0.75]) buildBench(e, t + n, i, s, Math.sign(n), 0, gs);
      }
  } else {
    for (let t of FORMAT_1003.obstacles)
      d((t.x0 + t.x1) / 2, t.top, s),
        e.color(worldColors.wood).data(blockKinds.PLAIN, 2.4, 1.6, 0),
        e.box(t.x0, t.x1, t.z0, t.z1, t.top - 0.5, t.top);
    let n = multiplayerDisabled ? hallSignSlots(FORMAT_1003) : [],
      i = Math.floor(FORMAT_1003.seed * 6);
    for (let s = FORMAT_1003.x0 + 5.5; s < FORMAT_1003.x1 - 4.5; s += 7.2)
      for (let r of [-1, 1]) {
        if (n.some((e) => e.side === r && Math.abs(s - e.x) < 0.01)) {
          i++;
          continue;
        }
        let [c, l, u, f] = _s[i++ % _s.length],
          p = ((u - c) * 1500) / ((f - l) * 1188),
          m = p < 1 ? 2.5 : 1.9,
          h = m * p,
          g = r < 0 ? a + 0.06 : o - 0.06,
          _ = g - r * 0.07,
          v = heightAt(s, g) + 2.35;
        d(s, v, _), e.color(worldColors.gold).data(blockKinds.PLAIN, 2.8, 0.7, 0);
        let y = Math.min(g, _),
          b = Math.max(g, _);
        e.box(s - h / 2 - 0.13, s + h / 2 + 0.13, y, b, v - m / 2 - 0.13, v + m / 2 + 0.13),
          e.rgb(1, 1, 1).data(15, 2.5, 0, 0);
        let x = _ - r * 0.012,
          S = r < 0 ? s - h / 2 : s + h / 2,
          C = r < 0 ? s + h / 2 : s - h / 2;
        e.quad(
          e.p(S, v - m / 2, x),
          e.p(C, v - m / 2, x),
          e.p(C, v + m / 2, x),
          e.p(S, v + m / 2, x),
          c,
          l,
          u,
          f,
        ),
          t.add(s, v + m / 2 + 0.35, _ - r * 0.25, 0.8, [1, 0.9, 0.7], 0.8, 3, s * 0.1);
      }
  }
}

function buildBox(e, t, n, r, i, a, o, s, c = 0) {
  let l = i - t,
    u = a - n,
    d = o - r,
    f = Math.hypot(l, u, d) || 1e-6,
    p = -u,
    m = l,
    h = 0,
    g = Math.hypot(p, m, h);
  g < 1e-5 && ((p = 1), (m = 0), (h = 0), (g = 1)), (p /= g), (m /= g), (h /= g);
  let _ = (u * h - d * m) / f,
    v = (d * p - l * h) / f,
    y = (l * m - u * p) / f,
    b = s / 2,
    x = (t, n, r, i, a) => e.pl(r + (p * t + _ * n) * b, i + (m * t + v * n) * b, a + (h * t + y * n) * b),
    S = x(-1, -1, t, n, r),
    C = x(1, -1, t, n, r),
    w = x(1, 1, t, n, r),
    T = x(-1, 1, t, n, r),
    E = x(-1, -1, i, a, o),
    D = x(1, -1, i, a, o),
    O = x(1, 1, i, a, o),
    k = x(-1, 1, i, a, o);
  e.quad(S, C, D, E, c, 0, c + s, f),
    e.quad(C, w, O, D, c, 0, c + s, f),
    e.quad(w, T, k, O, c, 0, c + s, f),
    e.quad(T, S, E, k, c, 0, c + s, f),
    e.quad(T, w, C, S, 0, 0, s, s),
    e.quad(E, D, O, k, 0, 0, s, s);
}

function buildEllipsoid(e, t, n, r, i, a, o) {
  let s = t - i / 2,
    c = t + i / 2,
    l = n - a / 2,
    u = n + a / 2,
    d = r - o / 2,
    f = r + o / 2,
    p = e.pl(s, l, f),
    m = e.pl(c, l, f),
    h = e.pl(c, l, d),
    g = e.pl(s, l, d),
    _ = e.pl(s, u, f),
    v = e.pl(c, u, f),
    y = e.pl(c, u, d),
    b = e.pl(s, u, d);
  e.quad(p, m, v, _, 0, 0, i, a),
    e.quad(m, h, y, v, 0, 0, o, a),
    e.quad(h, g, b, y, 0, 0, i, a),
    e.quad(g, p, _, b, 0, 0, o, a),
    e.quad(_, v, y, b, 0, 0, i, o),
    e.quad(g, h, m, p, 0, 0, i, o);
}

function buildLoft(e, t, n = 12, r = !1, i = !1, a = null) {
  let o = [],
    s = 0;
  for (let r = 0; r < t.length; r++) {
    let i = t[r];
    r > 0 && (s += Math.hypot(i.c[0] - t[r - 1].c[0], i.c[1] - t[r - 1].c[1], i.c[2] - t[r - 1].c[2]));
    let c = Math.PI * (Math.hypot(...i.u) + Math.hypot(...i.v)),
      l = 1 / (i.sq || 1),
      u = i.back ?? 1,
      d = [];
    for (let t = 0; t <= n; t++) {
      let o = (t / n) * Math.PI * 2,
        f = Math.cos(o),
        p = Math.sin(o);
      (f = Math.sign(f) * Math.abs(f) ** +l), (p = Math.sign(p) * Math.abs(p) ** +l);
      let m = p < 0 ? p * u : p,
        h = i.u[0] * f + i.v[0] * m,
        g = i.u[1] * f + i.v[1] * m,
        _ = i.u[2] * f + i.v[2] * m,
        v = Math.hypot(h, g, _) || 1;
      d.push(
        e.vert(i.c[0] + h, i.c[1] + g, i.c[2] + _, h / v, g / v, _ / v, (t / n) * c, s, a ? a(r, t / n) : 1),
      );
    }
    o.push(d);
  }
  let c = !1;
  if (e.orient) {
    let t = e.pos,
      r = e.nrm,
      i = 0;
    for (let e = 0; e < o.length - 1; e++)
      for (let a = 0; a < n; a++) {
        let n = o[e][a] * 3,
          s = o[e][a + 1] * 3,
          c = o[e + 1][a + 1] * 3,
          l = t[s] - t[n],
          u = t[s + 1] - t[n + 1],
          d = t[s + 2] - t[n + 2],
          f = t[c] - t[n],
          p = t[c + 1] - t[n + 1],
          m = t[c + 2] - t[n + 2];
        i += (u * m - d * p) * r[n] + (d * f - l * m) * r[n + 1] + (l * p - u * f) * r[n + 2];
      }
    c = i < 0;
  }
  for (let t = 0; t < o.length - 1; t++)
    for (let r = 0; r < n; r++) {
      let n = o[t][r],
        i = o[t][r + 1],
        a = o[t + 1][r + 1],
        s = o[t + 1][r];
      c ? (e.tri3(n, a, i), e.tri3(n, s, a)) : (e.tri3(n, i, a), e.tri3(n, a, s));
    }
  let l = (t, r, i, a) => {
    let o = r.u[1] * r.v[2] - r.u[2] * r.v[1],
      s = r.u[2] * r.v[0] - r.u[0] * r.v[2],
      c = r.u[0] * r.v[1] - r.u[1] * r.v[0],
      l = (Math.hypot(o, s, c) || 1) * i,
      u = !1;
    if (e.orient) {
      let n = r.c[0] - a.c[0],
        i = r.c[1] - a.c[1],
        d = r.c[2] - a.c[2];
      (o * n + s * i + c * d) / l < 0 && (l = -l);
      let f = e.pos,
        p = t[0] * 3,
        m = t[1] * 3,
        h = f[p] - r.c[0],
        g = f[p + 1] - r.c[1],
        _ = f[p + 2] - r.c[2],
        v = f[m] - r.c[0],
        y = f[m + 1] - r.c[1],
        b = f[m + 2] - r.c[2];
      u = ((g * b - _ * y) * o + (_ * v - h * b) * s + (h * y - g * v) * c) / l < 0;
    }
    let d = e.vert(r.c[0], r.c[1], r.c[2], o / l, s / l, c / l, 0, 0, 1);
    for (let r = 0; r < n; r++) u ? e.tri3(d, t[r + 1], t[r]) : e.tri3(d, t[r], t[r + 1]);
  };
  r && l(o[0], t[0], -1, t[1]), i && l(o[o.length - 1], t[t.length - 1], 1, t[t.length - 2]);
}

function frameBasis(e, t) {
  let n = [t[0] - e[0], t[1] - e[1], t[2] - e[2]],
    r = Math.hypot(...n) || 1e-6;
  (n[0] /= r), (n[1] /= r), (n[2] /= r);
  let i = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0],
    a = [n[1] * i[2] - n[2] * i[1], n[2] * i[0] - n[0] * i[2], n[0] * i[1] - n[1] * i[0]],
    o = Math.hypot(...a);
  return (
    (a[0] /= o),
    (a[1] /= o),
    (a[2] /= o),
    (i = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]]),
    { d: n, p: i, q: a, len: r }
  );
}

function buildTube(e, t, n, r, i = 10) {
  let { d: a, p: o, q: s, len: c } = frameBasis(t, n),
    l = (e, n) => ({
      c: [t[0] + a[0] * e, t[1] + a[1] * e, t[2] + a[2] * e],
      u: [o[0] * n, o[1] * n, o[2] * n],
      v: [s[0] * n, s[1] * n, s[2] * n],
    }),
    u = r[0][1],
    d = r[r.length - 1][1],
    f = [l(-u * 0.8, u * 0.42), l(-u * 0.45, u * 0.82)];
  for (let [e, t] of r) f.push(l(c * e, t));
  f.push(l(c + d * 0.45, d * 0.82), l(c + d * 0.8, d * 0.42)), buildLoft(e, f, i, !0, !0);
}

function buildTaperedTube(e, t, n, r, i, a = 9) {
  buildTube(
    e,
    t,
    n,
    [
      [0, r],
      [0.5, ((r + i) / 2) * 1.04],
      [1, i],
    ],
    a,
  );
}

function buildEllipsoidShape(e, t, n, r, i, a, o, s = 10, c = 7) {
  let l = [];
  for (let u = 0; u <= c; u++) {
    let d = (u / c) * Math.PI,
      f = [];
    for (let c = 0; c <= s; c++) {
      let l = (c / s) * Math.PI * 2,
        u = Math.cos(l) * Math.sin(d),
        p = Math.cos(d),
        m = Math.sin(l) * Math.sin(d);
      f.push(e.vert(t + u * i, n + p * a, r + m * o, u, p, m, l * i, d * a, 1));
    }
    l.push(f);
  }
  for (let t = 0; t < c; t++)
    for (let n = 0; n < s; n++) {
      let r = l[t][n],
        i = l[t][n + 1],
        a = l[t + 1][n + 1],
        o = l[t + 1][n];
      e.tri3(r, i, a), e.tri3(r, a, o);
    }
}

function buildDisc(e, t, n, r, i = 16, a = 0, o = 0, s = 1) {
  let c = [],
    l = [];
  for (let u = 0; u <= i; u++) {
    let d = (u / i) * Math.PI * 2,
      f = Math.cos(d),
      p = Math.sin(d);
    c.push(e.vert(t[0] + f * n, t[1] - f * n * o, t[2] + p * n, 0, 1, 0, d * r, 0, s)),
      l.push(
        e.vert(
          t[0] + f * r,
          t[1] - a - f * r * o,
          t[2] + p * r,
          f * 0.3,
          0.95,
          p * 0.3,
          d * r,
          r - n,
          s * 0.86,
        ),
      );
  }
  for (let t = 0; t < i; t++) e.tri3(c[t], c[t + 1], l[t + 1]), e.tri3(c[t], l[t + 1], l[t]);
}

var srgbDecode3 = (e) => (e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4);

var Y = (e) => [srgbDecode3(((e >> 16) & 255) / 255), srgbDecode3(((e >> 8) & 255) / 255), srgbDecode3((e & 255) / 255)];

var figureSkinColors = [2504030, 4861732, 3099194, 3816018, 2310218, 5255264, 1842214, 5917236].map(Y);

var figureHairColors = [3104680, 3828408, 5534618, 6979418, 9071164, 8030880].map(Y);

var figureDressColors = [9055290, 3103370, 12092972, 4160090, 6965898, 12081722, 2779768, 11051152, 8007760].map(Y);

var figureApronColors = [14207136, 13160672, 14725280, 11585704, 9055290].map(Y);

var figureCoatColors = [14262394, 13604464, 12879458, 14725258, 11564114, 10118212].map(Y);

var figureHatColors = [2763318, 4864554, 3489610, 5917236, 3815994].map(Y);

var figureShoeColors = [2759700, 5913116, 9067050, 1842204, 10132120, 11817770].map(Y);

var figureSuitColors = [9071172, 3811872, 14208180, 5917242, 11565628].map(Y);

var figureGoldColor = Y(14728276);

var figureApronColor = Y(14999504);

var figureBowColor = Y(1381660);

var figureLegColor = Y(1840144);

var figureBrushColor = Y(6964260);

var darkenColor = (e) => {
    let t = 0.3 * e[0] + 0.55 * e[1] + 0.15 * e[2];
    return [
      (e[0] * 0.72 + t * 0.28) * 0.86,
      (e[1] * 0.72 + t * 0.28) * 0.86,
      (e[2] * 0.72 + t * 0.28) * 0.86,
    ];
  };

var pickFromArray = (e, t) => e[Math.floor(t * e.length) % e.length];

var scaleColor = (e, t) => [e[0] * t, e[1] * t, e[2] * t];

var boneIndices = {
    BODY: 0,
    THIGH_L: 1,
    THIGH_R: 2,
    SHIN_L: 3,
    SHIN_R: 4,
    UARM_L: 5,
    UARM_R: 6,
    FARM_L: 7,
    FARM_R: 8,
    HEAD: 9,
    SKIRT: 10,
    HELD: 10,
    APRON: 11,
  };

var FigureBuilder = class extends MeshBuilder {
    constructor(e = 8192) {
      super(e),
        (this.wa = [0, 0, 0, 0]),
        (this.wb = [0, 0, 1, 0]),
        (this.ac = [0, 0, 0, 0]),
        (this.pt = [0.5, 0, 0, 0]),
        (this.fs = 1),
        (this.orient = !0);
    }
    alloc() {
      super.alloc(),
        (this.walkA = new Float32Array(this.vcap * 4)),
        (this.walkB = new Float32Array(this.vcap * 4)),
        (this.act = new Float32Array(this.vcap * 4)),
        (this.part = new Float32Array(this.vcap * 4));
    }
    growV() {
      super.growV();
      let e = (e) => {
        let t = new Float32Array(this.vcap * 4);
        return t.set(e), t;
      };
      (this.walkA = e(this.walkA)),
        (this.walkB = e(this.walkB)),
        (this.act = e(this.act)),
        (this.part = e(this.part));
    }
    figure(e, t, n) {
      (this.wa = e), (this.wb = t), (this.ac = n);
    }
    bone(e, t = 0, n = 0, r = 0) {
      this.pt = [e + Math.min(0.495, Math.max(0.05, this.fs / 2)), t, n, r];
    }
    vert(...e) {
      let t = super.vert(...e);
      return (
        this.walkA.set(this.wa, t * 4),
        this.walkB.set(this.wb, t * 4),
        this.act.set(this.ac, t * 4),
        this.part.set(this.pt, t * 4),
        t
      );
    }
    build() {
      let e = super.build(),
        t = this.nv;
      return (
        e.setAttribute(`aWalkA`, new BufferAttribute(this.walkA.slice(0, t * 4), 4)),
        e.setAttribute(`aWalkB`, new BufferAttribute(this.walkB.slice(0, t * 4), 4)),
        e.setAttribute(`aAct`, new BufferAttribute(this.act.slice(0, t * 4), 4)),
        e.setAttribute(`aPart`, new BufferAttribute(this.part.slice(0, t * 4), 4)),
        e
      );
    }
  };

var Z = (e, t, n, r = 1) => e.color(t).data(blockKinds.FIGURE, n, r, 0);

var workerKinds = [`worker`, `worker`, `worker`, `gent`, `gent`, `gent`, `zouave`];

var ladyKinds = [`lady`, `lady`, `lady`, `arlesienne`];

var figureSkin = Y(15002854);

var figureLip = Y(9049638);

function buildGlass(e, t, n, r, i = figureLip) {
  Z(e, figureSkin, 0.5),
    buildTube(
      e,
      [t, n, r],
      [t, n + 0.078, r],
      [
        [0, 0.003],
        [0.02, 0.029],
        [0.07, 0.029],
        [0.14, 0.007],
        [0.9, 0.005],
        [1, 0.01],
      ],
      10,
    );
  let a = 0.0338,
    o = n + 0.1515;
  for (let n = 0; n < 10; n++) {
    let i = (n / 10) * Math.PI * 2,
      s = ((n + 1) / 10) * Math.PI * 2;
    buildTube(
      e,
      [t + Math.cos(i) * a, o, r + Math.sin(i) * a],
      [t + Math.cos(s) * a, o, r + Math.sin(s) * a],
      [
        [0, 0.003],
        [1, 0.003],
      ],
      4,
    );
  }
  Z(e, i, 0.5),
    buildTube(
      e,
      [t, n + 0.078, r],
      [t, n + 0.149, r],
      [
        [0, 0.01],
        [0.2, 0.026],
        [0.45, 0.033],
        [0.7, 0.036],
        [0.97, 0.0345],
        [1, 0.003],
      ],
      10,
    );
}

function buildFigure(e, t, n = {}) {
  let r = n.kind === `boy` || n.kind === `girl`,
    i = n.s ?? (r ? 0.6 + t() * 0.1 : 0.94 + t() * 0.12);
  e.fs = i;
  let a = n.x0 || 0,
    o = n.kind || (t() < 0.45 ? pickFromArray(ladyKinds, t()) : pickFromArray(workerKinds, t())),
    s = o === `lady` || o === `arlesienne` || o === `girl`,
    c = !!n.seated,
    l = pickFromArray(figureCoatColors, t()),
    u = t(),
    d = pickFromArray(figureShoeColors, t());
  {
    let t = e.census && e.census[e.census.length - 1];
    t &&
      !t.kind &&
      ((t.kind = o),
      (t.woman = s),
      (t.seed = u),
      (t.seated = c),
      (t.tall = (c ? 1.2 : 1.72) * i),
      (t.doing = n.broom
        ? `sweeping`
        : n.violin
          ? `fiddling`
          : n.pole
            ? `lamplighting`
            : n.cue || n.cueUp
              ? `billiards`
              : n.paper
                ? `reading`
                : n.glass
                  ? `drinking`
                  : t.mode === 5 && t.p1 === 3
                    ? `selling`
                    : n.hold && (n.hold.R === `lantern` || n.hold.L === `lantern`)
                      ? `lantern`
                      : null));
  }
  let FORMAT_1012 = (c ? 0.5 : 0.92) * i,
    p = 0.5 * i,
    m = 0.08 * i,
    FORMAT_1015 = FORMAT_1012 + 0.52 * i,
    g = FORMAT_1015 + 0.05 * i,
    FORMAT_1017 = r ? 1.22 : 1,
    FORMAT_1018 = FORMAT_1015 + 0.2 * i * FORMAT_1017 + 0.012 * i,
    y = (e, t, n, r = 1, i = 0) => ({ c: [a, e, i], u: [t, 0, 0], v: [0, 0, n], sq: r }),
    FORMAT_35902,
    x = pickFromArray(figureHatColors, t()),
    FORMAT_1021 = null,
    C = figureBowColor,
    w = !1,
    T = !1,
    E = !1,
    D = null,
    O = !1;
  if (
    (o === `worker`
      ? ((FORMAT_35902 = pickFromArray(figureHairColors, t())), (FORMAT_1021 = t() < 0.55 ? `straw` : `cap`), (C = pickFromArray(figureHatColors, t())), (E = t() < 0.35))
      : o === `gent`
        ? ((FORMAT_35902 = pickFromArray(figureSkinColors, t())), (FORMAT_1021 = t() < 0.5 ? `top` : `bowler`), (w = !0), (E = t() < 0.4))
        : o === `postman`
          ? ((FORMAT_35902 = Y(2046586)), (x = Y(2046586)), (FORMAT_1021 = `kepi`), (C = Y(2046586)), (E = !0), (d = Y(6965802)))
          : o === `zouave`
            ? ((FORMAT_35902 = Y(1846366)), (x = Y(11019292)), (FORMAT_1021 = `fez`), (O = !0), (E = t() < 0.5))
            : o === `waiter`
              ? ((FORMAT_35902 = figureBowColor), (x = figureBowColor), (T = !0))
              : o === `patron`
                ? ((FORMAT_35902 = Y(14210244)), (x = Y(13618107)), (E = t() < 0.5))
                : o === `painter`
                  ? ((FORMAT_35902 = Y(3104680)), (x = Y(4872826)), (FORMAT_1021 = `straw`), (E = !0), (d = Y(11817770)))
                  : o === `boy`
                    ? ((FORMAT_35902 = pickFromArray(figureHairColors, t())), (FORMAT_1021 = t() < 0.6 ? `cap` : null), (C = pickFromArray(figureHatColors, t())))
                    : o === `girl`
                      ? ((FORMAT_35902 = pickFromArray(figureDressColors, t())), (FORMAT_1021 = `bun`))
                      : o === `arlesienne`
                        ? ((FORMAT_35902 = figureBowColor), (FORMAT_1021 = `coif`), (D = figureApronColor))
                        : ((FORMAT_35902 = pickFromArray(figureDressColors, t())),
                          (FORMAT_1021 = t() < 0.5 ? `bonnet` : `bun`),
                          (C = pickFromArray(figureSkinColors, t())),
                          (D = t() < 0.5 ? pickFromArray(figureApronColors, t()) : null),
                          (T = t() < 0.25)),
    n.top && (FORMAT_35902 = n.top),
    n.legs && (x = n.legs),
    c)
  ) {
    e.bone(boneIndices.BODY, FORMAT_1012, 0, FORMAT_1012), Z(e, s ? FORMAT_35902 : x, u);
    for (let t of [-1, 1]) {
      let n = a + t * 0.1 * i;
      buildTube(
        e,
        [n, FORMAT_1012, 0],
        [n, FORMAT_1012, 0.4 * i],
        [
          [0, 0.086 * i],
          [1, 0.068 * i],
        ],
        7,
      ),
        buildTube(
          e,
          [n, FORMAT_1012, 0.4 * i],
          [n, m, 0.43 * i],
          [
            [0, 0.062 * i],
            [1, 0.046 * i],
          ],
          7,
        );
    }
    Z(e, figureLegColor, 0.2);
    for (let t of [-1, 1]) buildEllipsoidShape(e, a + t * 0.1 * i, 0.045 * i, 0.5 * i, 0.05 * i, 0.045 * i, 0.12 * i, 6, 4);
  } else if (s) {
    let t = o === `girl` ? 0.4 * i : 0.05;
    e.bone(boneIndices.SKIRT, FORMAT_1012, 0, FORMAT_1012),
      Z(e, scaleColor(FORMAT_35902, 0.92), u),
      buildLoft(
        e,
        [
          y(t, 0.3 * i, 0.28 * i),
          y(t + (FORMAT_1012 - t) * 0.3, 0.27 * i, 0.25 * i),
          y(t + (FORMAT_1012 - t) * 0.68, 0.21 * i, 0.19 * i),
          y(FORMAT_1012, 0.17 * i, 0.138 * i),
          y(FORMAT_1012 + 0.12 * i, 0.135 * i, 0.11 * i),
        ],
        10,
        !0,
        !1,
        (e) => 0.8 + 0.05 * e,
      ),
      T &&
        (Z(e, figureApronColor, 0.6),
        e.quad(
          e.pl(a - 0.15 * i, t + 0.2 * i, 0.29 * i),
          e.pl(a + 0.15 * i, t + 0.2 * i, 0.29 * i),
          e.pl(a + 0.11 * i, FORMAT_1012 + 0.1 * i, 0.125 * i),
          e.pl(a - 0.11 * i, FORMAT_1012 + 0.1 * i, 0.125 * i),
          0,
          0,
          0.3,
          0.7,
        ));
    for (let [t, n] of [
      [-1, boneIndices.THIGH_L],
      [1, boneIndices.THIGH_R],
    ]) {
      let r = a + t * 0.085 * i;
      e.bone(n, FORMAT_1012, 0, FORMAT_1012),
        o === `girl` &&
          (Z(e, figureApronColor, 0.4),
          buildTube(
            e,
            [r, 0.46 * i, 0],
            [r, m, 0],
            [
              [0, 0.05 * i],
              [1, 0.04 * i],
            ],
            6,
          )),
        Z(e, figureLegColor, 0.2),
        buildEllipsoidShape(e, r, 0.045 * i, 0.07 * i, 0.048 * i, 0.045 * i, 0.11 * i, 6, 4);
    }
  } else
    for (let [t, n, r] of [
      [-1, boneIndices.THIGH_L, boneIndices.SHIN_L],
      [1, boneIndices.THIGH_R, boneIndices.SHIN_R],
    ]) {
      let s = a + t * 0.095 * i;
      e.bone(n, FORMAT_1012, 0, FORMAT_1012),
        Z(e, x, u + t * 0.1),
        buildTube(
          e,
          [s, FORMAT_1012, 0],
          [s, p, 0],
          [
            [0, (O ? 0.118 : 0.098) * i],
            [0.55, (O ? 0.112 : 0.088) * i],
            [1, (O ? 0.1 : 0.076) * i],
          ],
          8,
        ),
        e.bone(r, p, 0, FORMAT_1012),
        o === `boy`
          ? (Z(e, darkenColor(l), 0.3, 0.6),
            buildTube(
              e,
              [s, p, 0],
              [s, m, 0],
              [
                [0, 0.056 * i],
                [0.3, 0.06 * i],
                [1, 0.04 * i],
              ],
              7,
            ))
          : buildTube(
              e,
              [s, p, 0],
              [s, m + 0.01 * i, 0.004 * i],
              [
                [0, (O ? 0.098 : 0.074) * i],
                [0.5, (O ? 0.1 : 0.068) * i],
                [1, (O ? 0.06 : 0.064) * i],
              ],
              8,
            ),
        Z(e, figureLegColor, 0.2, 0.6),
        buildLoft(
          e,
          [
            { c: [s, 0.034 * i, -0.062 * i], u: [0.034 * i, 0, 0], v: [0, 0.034 * i, 0] },
            { c: [s, 0.046 * i, -0.02 * i], u: [0.046 * i, 0, 0], v: [0, 0.046 * i, 0] },
            { c: [s, 0.04 * i, 0.07 * i], u: [0.05 * i, 0, 0], v: [0, 0.04 * i, 0] },
            { c: [s, 0.03 * i, 0.14 * i], u: [0.046 * i, 0, 0], v: [0, 0.03 * i, 0] },
            { c: [s, 0.02 * i, 0.178 * i], u: [0.028 * i, 0, 0], v: [0, 0.02 * i, 0] },
          ],
          7,
          !0,
          !0,
        );
    }
  if ((e.bone(boneIndices.BODY, FORMAT_1012, 0, FORMAT_1012), Z(e, FORMAT_35902, u), s))
    buildLoft(
      e,
      [
        y(FORMAT_1012 - 0.02 * i, 0.16 * i, 0.13 * i),
        y(FORMAT_1012 + 0.1 * i, 0.148 * i, 0.118 * i),
        y(FORMAT_1012 + 0.22 * i, 0.122 * i, 0.102 * i),
        y(FORMAT_1012 + 0.37 * i, 0.152 * i, 0.122 * i, 1.1, 0.014 * i),
        y(FORMAT_1012 + 0.45 * i, 0.158 * i, 0.112 * i, 1.15, 0.006 * i),
        y(FORMAT_1015 - 0.02 * i, 0.156 * i, 0.092 * i, 1.25),
        y(FORMAT_1015 + 0.018 * i, 0.104 * i, 0.074 * i, 1.1),
        y(FORMAT_1015 + 0.05 * i, 0.062 * i, 0.056 * i),
      ],
      10,
      !0,
      !0,
      (e) => 0.9 + 0.02 * e,
    );
  else {
    let t = o === `gent` || o === `patron` || o === `postman` ? 1.05 : 1;
    buildLoft(
      e,
      [
        y(FORMAT_1012 - 0.05 * i, 0.158 * i * t, 0.124 * i * t),
        y(FORMAT_1012 + 0.08 * i, 0.16 * i * t, 0.128 * i * t),
        y(FORMAT_1012 + 0.22 * i, 0.15 * i * t, 0.12 * i * t),
        y(FORMAT_1012 + 0.36 * i, 0.168 * i * t, 0.13 * i * t, 1.1, 0.006 * i),
        y(FORMAT_1012 + 0.45 * i, 0.178 * i, 0.124 * i * t, 1.15),
        y(FORMAT_1015 - 0.02 * i, 0.176 * i, 0.102 * i, 1.25),
        y(FORMAT_1015 + 0.018 * i, 0.118 * i, 0.08 * i, 1.1),
        y(FORMAT_1015 + 0.05 * i, 0.07 * i, 0.062 * i),
      ],
      10,
      !0,
      !0,
      (e) => 0.9 + 0.02 * e,
    ),
      (o === `worker` || o === `painter` || o === `boy`) &&
        (e.bone(boneIndices.SKIRT, FORMAT_1012, 0, FORMAT_1012),
        Z(e, FORMAT_35902, u),
        buildLoft(
          e,
          [
            y(FORMAT_1012 - 0.17 * i, 0.182 * i, 0.148 * i),
            y(FORMAT_1012 - 0.06 * i, 0.172 * i, 0.138 * i),
            y(FORMAT_1012 + 0.09 * i, 0.156 * i, 0.124 * i),
          ],
          10,
          !1,
          !1,
          (e) => 0.86 + 0.02 * e,
        ),
        e.bone(boneIndices.BODY, FORMAT_1012, 0, FORMAT_1012),
        Z(e, FORMAT_35902, u));
  }
  if (
    (o === `zouave` &&
      (Z(e, Y(11019292), 0.5),
      buildLoft(e, [y(FORMAT_1012 + 0.04 * i, 0.176 * i, 0.136 * i), y(FORMAT_1012 + 0.15 * i, 0.172 * i, 0.132 * i)], 10, !1, !1)),
    o === `postman`)
  ) {
    Z(e, Y(5913116), 0.5),
      buildEllipsoid(e, a - 0.2 * i, FORMAT_1012 + 0.05 * i, 0.02, 0.1 * i, 0.24 * i, 0.3 * i),
      e.rgb(1, 0.8, 0.3).data(blockKinds.GLOW, 0, 0.5, 0);
    for (let t = 0; t < 4; t++) buildEllipsoid(e, a, FORMAT_1012 + (0.14 + t * 0.09) * i, 0.128 * i, 0.022, 0.022, 0.012);
  }
  if (T && !s) {
    let t = figureApronColor,
      n = FORMAT_1012 + 0.045 * i;
    e.bone(boneIndices.BODY, FORMAT_1012, 0, FORMAT_1012),
      Z(e, t, 0.6),
      buildLoft(
        e,
        [
          y(n - 0.035 * i, 0.205 * i, 0.152 * i),
          y(n, 0.2 * i, 0.15 * i),
          y(n + 0.035 * i, 0.192 * i, 0.146 * i),
        ],
        11,
        !1,
        !1,
      );
    for (let t of [-1, 1])
      buildEllipsoidShape(e, a + t * 0.05 * i, n + 0.005 * i, -0.16 * i, 0.045 * i, 0.026 * i, 0.016 * i, 6, 4),
        buildTube(
          e,
          [a + t * 0.012 * i, n - 0.01 * i, -0.162 * i],
          [a + t * 0.045 * i, n - 0.2 * i, -0.17 * i],
          [
            [0, 0.013 * i],
            [0.8, 0.012 * i],
            [1, 0.006 * i],
          ],
          5,
        );
    buildEllipsoidShape(e, a, n, -0.165 * i, 0.02 * i, 0.022 * i, 0.016 * i, 6, 4), e.bone(boneIndices.APRON, FORMAT_1012, 0, FORMAT_1012), Z(e, t, 0.6);
    let r = 0.3 * i,
      o = n - 0.02 * i,
      s = [];
    for (let t = 0; t <= 5; t++) {
      let n = t / 5,
        c = o + (r - o) * n,
        l = [];
      for (let r = 0; r <= 18; r++) {
        let o = -2.05 + (4.1 * r) / 18,
          s = 1 + 0.045 * n * Math.sin(o * 6.3 + 0.7) + 0.02 * n * Math.sin(o * 11 + 2),
          u = (0.203 + 0.02 * n) * i * s,
          d = (0.15 + 0.03 * n) * i * s,
          f = (0.012 * Math.sin(o * 6.3 + 0.7) - 0.01 * Math.cos(o)) * n * i,
          p = Math.sin(o) / 0.21,
          m = Math.cos(o) / 0.16,
          h = Math.hypot(p, m);
        l.push(
          e.vert(
            a + Math.sin(o) * u,
            c + (t === 5 ? f : 0),
            Math.cos(o) * d,
            p / h,
            0.05,
            m / h,
            o * 0.25,
            n * 0.6,
            0.86 + 0.14 * Math.sin(o * 6.3 + 0.7 + 1.57),
          ),
        );
      }
      s.push(l);
    }
    for (let t = 0; t < 5; t++)
      for (let n = 0; n < 18; n++) {
        let r = s[t][n],
          i = s[t][n + 1],
          a = s[t + 1][n + 1],
          o = s[t + 1][n];
        e.tri3(r, i, a), e.tri3(r, a, o), e.tri3(r, a, i), e.tri3(r, o, a);
      }
    e.bone(boneIndices.BODY, FORMAT_1012, 0, FORMAT_1012);
  }
  w &&
    !c &&
    (e.bone(boneIndices.SKIRT, FORMAT_1012, 0, FORMAT_1012),
    Z(e, scaleColor(FORMAT_35902, 0.94), u),
    buildLoft(
      e,
      [
        y(FORMAT_1012 - 0.36 * i, 0.215 * i, 0.168 * i),
        y(FORMAT_1012 - 0.16 * i, 0.2 * i, 0.156 * i),
        y(FORMAT_1012 + 0.08 * i, 0.176 * i, 0.136 * i),
      ],
      10,
      !1,
      !1,
      (e) => 0.85 + 0.05 * e,
    )),
    D &&
      (e.bone(boneIndices.BODY, FORMAT_1012, 0, FORMAT_1012),
      Z(e, D, 0.6),
      buildLoft(
        e,
        [
          y(FORMAT_1015 - 0.21 * i, 0.2 * i, 0.146 * i),
          y(FORMAT_1015 - 0.02 * i, 0.19 * i, 0.112 * i),
          y(FORMAT_1015 + 0.045 * i, 0.092 * i, 0.078 * i),
        ],
        10,
        !1,
        !1,
      ));
  let k = {};
  for (let [o, d, f, p] of [
    [-1, boneIndices.UARM_L, boneIndices.FARM_L, `L`],
    [1, boneIndices.UARM_R, boneIndices.FARM_R, `R`],
  ]) {
    let m = n.hold && n.hold[p],
      g = a + o * (s ? 0.16 : 0.182) * i,
      _ = [g, FORMAT_1015 - 0.072 * i, 0],
      v = s ? 0.88 : r ? 0.92 : 1,
      y,
      FORMAT_35899;
    m === `tray`
      ? ((y = [g + o * 0.04 * i, FORMAT_1015 - 0.2 * i, 0.14 * i]), (FORMAT_35899 = [g + o * 0.1 * i, FORMAT_1015 + 0.02 * i, 0.3 * i]))
      : m
        ? ((y = [g + o * 0.02 * i, FORMAT_1015 - 0.3 * i, 0]), (FORMAT_35899 = [g + o * 0.01 * i, FORMAT_1015 - 0.36 * i, 0.25 * i]))
        : c && n.table && p === `R` && n.glass
          ? ((y = [g + o * 0.02 * i, FORMAT_1015 - 0.25 * i, 0.07 * i]),
            (FORMAT_35899 = [a + o * 0.125 * i, n.table + 0.05 * i, 0.355 * i]))
          : c && n.table
            ? ((y = [g + o * 0.02 * i, FORMAT_1015 - 0.25 * i, 0.07 * i]),
              (FORMAT_35899 = [a + o * 0.075 * i, n.table + 0.04 * i, 0.365 * i]))
            : c
              ? ((y = [g + o * 0.02 * i, FORMAT_1015 - 0.27 * i, 0.07 * i]),
                (FORMAT_35899 = [a + o * 0.13 * i, FORMAT_1015 - 0.3 * i, 0.34 * i]))
              : ((y = [g + o * 0.028 * i, FORMAT_1015 - 0.31 * i, -0.012 * i]),
                (FORMAT_35899 = [g + o * 0.022 * i, FORMAT_1015 - 0.565 * i, 0.045 * i]));
    let S = m ? boneIndices.HELD : 0;
    e.bone(d + S, _[1], 0, _[1]),
      Z(e, FORMAT_35902, u),
      buildTube(
        e,
        _,
        y,
        [
          [0, 0.058 * i * v],
          [0.35, 0.056 * i * v],
          [1, 0.046 * i * v],
        ],
        8,
      ),
      e.bone(f + S, y[1], y[2], _[1]),
      buildTube(
        e,
        y,
        FORMAT_35899,
        [
          [0, 0.047 * i * v],
          [0.3, 0.046 * i * v],
          [1, 0.034 * i * v],
        ],
        7,
      );
    {
      let t = [FORMAT_35899[0] - y[0], FORMAT_35899[1] - y[1], FORMAT_35899[2] - y[2]],
        r = Math.hypot(...t) || 1,
        a = t.map((e) => e / r),
        s = (e) => [FORMAT_35899[0] + a[0] * e * i, FORMAT_35899[1] + a[1] * e * i, FORMAT_35899[2] + a[2] * e * i];
      if ((Z(e, darkenColor(l), 0.3, 0.5), n.table && c)) {
        let t = n.table,
          r = -o,
          a = FORMAT_35899[0] - y[0],
          s = FORMAT_35899[2] - y[2],
          c = Math.hypot(a, s) || 1;
        (a /= c), (s /= c);
        let u = s,
          d = -a;
        u * r < 0 && ((u = -u), (d = -d));
        let f = (e, t, n) => [FORMAT_35899[0] + (a * e + u * n) * i, t, FORMAT_35899[2] + (s * e + d * n) * i],
          m = (e, t, n, r, a) => ({ c: f(e, t, n), u: [u * r * i, 0, d * r * i], v: [0, a * i, 0] });
        if (p === `R` && n.glass) {
          buildLoft(
            e,
            [
              m(-0.014, FORMAT_35899[1], 0, 0.01, 0.012),
              m(-0.004, FORMAT_35899[1], 0, 0.021, 0.027),
              m(0.03, t + 0.045 * i, -0.007, 0.0135, 0.034),
              m(0.066, t + 0.043 * i, -0.013, 0.0115, 0.036),
              m(0.074, t + 0.043 * i, -0.013, 0.006, 0.03),
            ],
            10,
            !0,
            !0,
          );
          for (let n = 0; n < 4; n++) {
            let r = t + (0.072 - 0.0185 * n) * i,
              a = (n === 3 ? 0.0085 : 0.0095) * i,
              o = n === 3 ? 0.006 : 0,
              s = [
                f(0.066, r, -0.013),
                f(0.109, r, -0.009999999999999998),
                f(0.119 - o, r - 0.002 * i, 0.024),
                f(0.1 - o, r - 0.004 * i, 0.05),
              ];
            buildTube(
              e,
              s[0],
              s[1],
              [
                [0, a],
                [1, a],
              ],
              6,
            ),
              buildTube(
                e,
                s[1],
                s[2],
                [
                  [0, a],
                  [1, a * 0.95],
                ],
                6,
              ),
              buildTube(
                e,
                s[2],
                s[3],
                [
                  [0, a * 0.95],
                  [1, a * 0.8],
                ],
                6,
              );
          }
          let n = f(0.012, t + 0.068 * i, 0.006),
            r = f(0.044, t + 0.07 * i, 0.02),
            a = f(0.05600000000000001, t + 0.068 * i, 0.05);
          buildTube(
            e,
            n,
            r,
            [
              [0, 0.0135 * i],
              [1, 0.012 * i],
            ],
            6,
          ),
            buildTube(
              e,
              r,
              a,
              [
                [0, 0.0118 * i],
                [1, 0.0092 * i],
              ],
              6,
            );
          let o = f(0.082, t, 0.02);
          buildGlass(e, o[0], t, o[2]), Z(e, darkenColor(l), 0.3, 0.5);
        } else {
          buildLoft(
            e,
            [
              m(-0.012, FORMAT_35899[1], 0, 0.012, 0.01),
              m(-0.004, FORMAT_35899[1], 0, 0.029, 0.024),
              m(0.03, t + 0.027 * i, 0, 0.038, 0.0165),
              m(0.07, t + 0.02 * i, 0, 0.04, 0.0135),
              m(0.088, t + 0.0165 * i, 0, 0.037, 0.0105),
              m(0.094, t + 0.015 * i, 0, 0.02, 0.006),
            ],
            10,
            !0,
            !0,
          );
          let n = [0.068, 0.08, 0.075, 0.057];
          for (let r = 0; r < 4; r++) {
            let a = 0.0285 - 0.019 * r,
              o = n[r],
              s = a * 0.1,
              c = f(0.082 + o * 0.5, t + 0.0215 * i, a + s * 0.5);
            buildTube(
              e,
              f(0.082, t + 0.0175 * i, a),
              c,
              [
                [0, 0.0098 * i],
                [1, 0.0094 * i],
              ],
              6,
            ),
              buildTube(
                e,
                c,
                f(0.082 + o, t + 0.0095 * i, a + s),
                [
                  [0, 0.0094 * i],
                  [0.7, 0.0086 * i],
                  [1, 0.0072 * i],
                ],
                6,
              );
          }
          let r = f(0.05, t + 0.015 * i, 0.05);
          buildTube(
            e,
            f(0.018, t + 0.022 * i, 0.03),
            r,
            [
              [0, 0.0135 * i],
              [1, 0.0115 * i],
            ],
            6,
          ),
            buildTube(
              e,
              r,
              f(0.08, t + 0.0105 * i, 0.052),
              [
                [0, 0.0112 * i],
                [1, 0.0088 * i],
              ],
              6,
            );
        }
      } else {
        buildTube(
          e,
          s(-0.005),
          s(0.085),
          [
            [0, 0.026 * i * v],
            [0.45, 0.034 * i * v],
            [1, 0.02 * i * v],
          ],
          6,
        );
        let t = s(0.03);
        buildTube(
          e,
          [t[0], t[1], t[2] + 0.024 * i],
          [t[0] - o * 0.006 * i, t[1] - 0.036 * i, t[2] + 0.04 * i],
          [
            [0, 0.013 * i],
            [1, 0.01 * i],
          ],
          5,
        );
      }
    }
    if (((k[p] = FORMAT_35899), m === `lantern`))
      e.rgb(1, 0.74, 0.3).data(blockKinds.GLOW, 0, 4.5, 0), buildEllipsoid(e, FORMAT_35899[0], FORMAT_35899[1] - 0.2 * i, FORMAT_35899[2], 0.11, 0.16, 0.11);
    else if (m === `basket`)
      Z(e, Y(11042876), 0.7),
        buildEllipsoid(e, FORMAT_35899[0], FORMAT_35899[1] - 0.17 * i, FORMAT_35899[2] - 0.08 * i, 0.3 * i, 0.2 * i, 0.24 * i),
        Z(e, pickFromArray([Y(13117498), Y(15249440), Y(4885050), Y(14999504)], t()), 0.5),
        buildEllipsoidShape(e, FORMAT_35899[0], FORMAT_35899[1] - 0.06 * i, FORMAT_35899[2] - 0.08 * i, 0.12 * i, 0.06 * i, 0.1 * i, 6, 3);
    else if (m === `tray`)
      Z(e, Y(9079440), 0.5),
        buildDisc(e, [FORMAT_35899[0], FORMAT_35899[1] + 0.05 * i, FORMAT_35899[2]], 0, 0.2 * i, 10, 0, 0, 1),
        Z(e, Y(1522212), 0.5),
        buildTube(
          e,
          [FORMAT_35899[0] - 0.06, FORMAT_35899[1] + 0.055 * i, FORMAT_35899[2]],
          [FORMAT_35899[0] - 0.06, FORMAT_35899[1] + 0.35 * i, FORMAT_35899[2]],
          [
            [0, 0.006],
            [0.02, 0.037],
            [0.55, 0.037],
            [0.66, 0.03],
            [0.76, 0.014],
            [0.97, 0.0125],
            [1, 0.016],
          ],
          10,
        ),
        buildGlass(e, FORMAT_35899[0] + 0.08, FORMAT_35899[1] + 0.055 * i, FORMAT_35899[2] + 0.05);
    else if (m === `palette`) {
      Z(e, figureBrushColor, 0.5), buildDisc(e, [FORMAT_35899[0], FORMAT_35899[1] + 0.03 * i, FORMAT_35899[2] + 0.06], 0, 0.16 * i, 9, 0, 0, 1);
      for (let [t, n, r] of [
        [-0.06, 0.02, 15249440],
        [0.05, 0.08, 3104680],
        [0.02, -0.04, 14999504],
      ])
        Z(e, Y(r), 0.4), buildEllipsoidShape(e, FORMAT_35899[0] + t, FORMAT_35899[1] + 0.045 * i, FORMAT_35899[2] + 0.06 + n, 0.03, 0.012, 0.03, 5, 3);
    }
    p === `R` &&
      !m &&
      (n.cane && (Z(e, Y(2759700), 0.5), buildBox(e, FORMAT_35899[0], FORMAT_35899[1], FORMAT_35899[2], FORMAT_35899[0] + 0.03, 0.02, FORMAT_35899[2] + 0.16 * i, 0.028)),
      n.glass && !(n.table && c) && buildGlass(e, FORMAT_35899[0], FORMAT_35899[1] - 0.012 * i, FORMAT_35899[2] + 0.03),
      n.brush && (Z(e, Y(2759700), 0.5), buildBox(e, FORMAT_35899[0], FORMAT_35899[1], FORMAT_35899[2], FORMAT_35899[0], FORMAT_35899[1] - 0.26 * i, FORMAT_35899[2] + 0.04, 0.016)),
      n.bow &&
        (Z(e, Y(2759700), 0.5), buildBox(e, FORMAT_35899[0], FORMAT_35899[1] - 0.3 * i, FORMAT_35899[2], FORMAT_35899[0], FORMAT_35899[1] + 0.34 * i, FORMAT_35899[2] + 0.02, 0.016)));
  }
  if (
    (e.bone(boneIndices.BODY, FORMAT_1012, 0, FORMAT_1012),
    n.paper &&
      (Z(e, Y(14210240), 0.5, 0.6),
      e.quad(
        e.pl(a - 0.24 * i, FORMAT_1015 - 0.34 * i, 0.37 * i),
        e.pl(a + 0.24 * i, FORMAT_1015 - 0.34 * i, 0.37 * i),
        e.pl(a + 0.24 * i, FORMAT_1015 - 0.02 * i, 0.3 * i),
        e.pl(a - 0.24 * i, FORMAT_1015 - 0.02 * i, 0.3 * i),
        0,
        0,
        0.5,
        0.34,
      )),
    n.cueUp && (Z(e, figureBrushColor, 0.5), buildBox(e, a + 0.27 * i, 0.02, 0.1, a + 0.26 * i, 1.5, 0.08, 0.026)),
    n.cue)
  ) {
    let t = Math.cos(0.85),
      n = Math.sin(0.85),
      r = (e, r) => [FORMAT_1012 + e * t + r * n, -e * n + r * t],
      [o, s] = r(0.16, -0.5),
      [c, l] = r(0.04, 1.05);
    Z(e, figureBrushColor, 0.5), buildBox(e, a + 0.2 * i, o, s, a + 0.06 * i, c, l, 0.024);
  }
  n.broom &&
    (Z(e, figureBrushColor, 0.5),
    buildBox(e, a + 0.1 * i, FORMAT_1012 + 0.5 * i, 0.34 * i, a, 0.12, 1 * i, 0.03),
    Z(e, figureGoldColor, 0.6),
    buildEllipsoid(e, a, 0.09, 1.02 * i, 0.34, 0.16, 0.1)),
    n.violin &&
      (Z(e, Y(8010260), 0.5),
      buildEllipsoid(e, a + 0.13 * i, FORMAT_1015 + 0.03 * i, 0.17 * i, 0.13 * i, 0.05 * i, 0.26 * i),
      buildBox(e, a + 0.13 * i, FORMAT_1015 + 0.04 * i, 0.28 * i, a + 0.2 * i, FORMAT_1015 + 0.02 * i, 0.52 * i, 0.03)),
    n.pole &&
      (Z(e, Y(2759700), 0.5),
      buildBox(e, a, FORMAT_1015 - 0.1 * i, 0.3 * i, a, n.pole, 0.5, 0.026),
      e.rgb(1, 0.7, 0.3).data(blockKinds.GLOW, 0, 3.5, 0),
      buildEllipsoid(e, a, n.pole + 0.04, 0.5, 0.05, 0.08, 0.05)),
    e.bone(boneIndices.HEAD, g, 0, FORMAT_1012);
  let FORMAT_1031 = i * FORMAT_1017,
    FORMAT_1033 = darkenColor(l),
    M = scaleColor(FORMAT_1033, 0.74),
    N = Y(1839630),
    ee = (t() - 0.5) * 0.008;
  Z(e, FORMAT_1033, 0.3, 0.5),
    buildTube(
      e,
      [a, FORMAT_1015 + 0.02 * i, 0],
      [a, FORMAT_1018 - 0.07 * FORMAT_1031, 0.008],
      [
        [0, 0.048 * i],
        [1, 0.042 * i],
      ],
      7,
    ),
    !s &&
      o !== `boy` &&
      o !== `worker` &&
      o !== `painter` &&
      (Z(e, figureApronColor, 0.4, 0.6),
      buildLoft(
        e,
        [
          { c: [a, FORMAT_1015 + 0.035 * i, 0.004], u: [0.062 * i, 0, 0], v: [0, 0, 0.058 * i] },
          { c: [a, FORMAT_1015 + 0.085 * i, 0.008], u: [0.054 * i, 0, 0], v: [0, 0, 0.052 * i] },
        ],
        8,
        !1,
        !1,
      ));
  let FORMAT_33779 = (e, t, n, r = 0, i = 1) => ({
    c: [a, FORMAT_1018 + e * FORMAT_1031, r * FORMAT_1031],
    u: [t * FORMAT_1031, 0, 0],
    v: [0, 0, n * FORMAT_1031],
    back: i,
  });
  Z(e, FORMAT_1033, 0.3, 0.5),
    buildLoft(
      e,
      [
        FORMAT_33779(-0.122, 0.03, 0.034, 0.03),
        FORMAT_33779(-0.1, 0.056, 0.062, 0.022),
        FORMAT_33779(-0.066, 0.076, 0.084, 0.014, 1.05),
        FORMAT_33779(-0.022, 0.09, 0.096, 0.008, 1.08),
        FORMAT_33779(0.022, 0.092, 0.1, 0.002, 1.1),
        FORMAT_33779(0.066, 0.088, 0.098, -0.004, 1.08),
        FORMAT_33779(0.1, 0.066, 0.076, -0.008),
        FORMAT_33779(0.118, 0.034, 0.04, -0.01),
      ],
      12,
      !0,
      !0,
      (e, t) => (e < 2 ? 0.78 : 0.92 + 0.08 * Math.sin(t * Math.PI * 2)),
    ),
    Z(e, M, 0.4, 0.6),
    buildEllipsoidShape(e, a, FORMAT_1018 + 0.036 * FORMAT_1031, 0.084 * FORMAT_1031, 0.064 * FORMAT_1031, 0.01 * FORMAT_1031, 0.018 * FORMAT_1031, 8, 3);
  for (let t of [-1, 1])
    Z(e, M, 0.4, 0.6),
      buildEllipsoidShape(e, a + t * 0.036 * FORMAT_1031, FORMAT_1018 + 0.014 * FORMAT_1031, 0.086 * FORMAT_1031, 0.023 * FORMAT_1031, 0.015 * FORMAT_1031, 0.012 * FORMAT_1031, 6, 3),
      Z(e, Y(13617336), 0.2, 0.5),
      buildEllipsoidShape(e, a + t * 0.036 * FORMAT_1031, FORMAT_1018 + 0.013 * FORMAT_1031, 0.093 * FORMAT_1031, 0.015 * FORMAT_1031, 0.0085 * FORMAT_1031, 0.007 * FORMAT_1031, 6, 3),
      Z(e, N, 0.2, 0.5),
      buildEllipsoidShape(e, a + t * 0.036 * FORMAT_1031 + ee * FORMAT_1031, FORMAT_1018 + 0.013 * FORMAT_1031, 0.098 * FORMAT_1031, 0.0075 * FORMAT_1031, 0.0078 * FORMAT_1031, 0.005 * FORMAT_1031, 5, 3),
      Z(e, [FORMAT_1033[0] * 1.04, FORMAT_1033[1] * 0.97, FORMAT_1033[2] * 0.96], 0.3, 0.45),
      buildEllipsoidShape(e, a + t * 0.05 * FORMAT_1031, FORMAT_1018 - 0.028 * FORMAT_1031, 0.068 * FORMAT_1031, 0.03 * FORMAT_1031, 0.024 * FORMAT_1031, 0.022 * FORMAT_1031, 6, 3),
      Z(e, d, 0.5, 0.6),
      buildEllipsoidShape(e, a + t * 0.038 * FORMAT_1031, FORMAT_1018 + 0.04 * FORMAT_1031, 0.092 * FORMAT_1031, 0.024 * FORMAT_1031, 0.006 * FORMAT_1031, 0.01 * FORMAT_1031, 5, 3),
      Z(e, scaleColor(FORMAT_1033, 0.9), 0.4, 0.5),
      buildEllipsoidShape(e, a + t * 0.092 * FORMAT_1031, FORMAT_1018 - 0.006 * FORMAT_1031, 0.002 * FORMAT_1031, 0.009 * FORMAT_1031, 0.022 * FORMAT_1031, 0.014 * FORMAT_1031, 5, 4);
  if (
    (Z(e, scaleColor(FORMAT_1033, 0.97), 0.3, 0.5),
    buildLoft(
      e,
      [
        { c: [a, FORMAT_1018 + 0.03 * FORMAT_1031, 0.094 * FORMAT_1031], u: [0.01 * FORMAT_1031, 0, 0], v: [0, 0, 0.008 * FORMAT_1031] },
        { c: [a, FORMAT_1018 - 0.008 * FORMAT_1031, 0.106 * FORMAT_1031], u: [0.013 * FORMAT_1031, 0, 0], v: [0, 0, 0.012 * FORMAT_1031] },
        { c: [a, FORMAT_1018 - 0.036 * FORMAT_1031, 0.112 * FORMAT_1031], u: [0.019 * FORMAT_1031, 0, 0], v: [0, 0, 0.016 * FORMAT_1031] },
        { c: [a, FORMAT_1018 - 0.046 * FORMAT_1031, 0.098 * FORMAT_1031], u: [0.016 * FORMAT_1031, 0, 0], v: [0, 0, 0.006 * FORMAT_1031] },
      ],
      6,
      !1,
      !0,
      (e) => (e > 2 ? 0.7 : 1),
    ),
    Z(e, Y(s ? 9056816 : 5909030), 0.3, 0.5),
    buildEllipsoidShape(e, a, FORMAT_1018 - 0.068 * FORMAT_1031, 0.086 * FORMAT_1031, (s ? 0.022 : 0.026) * FORMAT_1031, 0.007 * FORMAT_1031, 0.012 * FORMAT_1031, 6, 3),
    Z(e, d, 0.5),
    buildEllipsoidShape(e, a, FORMAT_1018 + 0.03 * FORMAT_1031, -0.026 * FORMAT_1031, 0.099 * FORMAT_1031, 0.1 * FORMAT_1031, 0.098 * FORMAT_1031, 10, 6),
    (s || (o === `boy` && !FORMAT_1021)) && buildEllipsoidShape(e, a, FORMAT_1018 + 0.094 * FORMAT_1031, 0.012 * FORMAT_1031, 0.094 * FORMAT_1031, 0.04 * FORMAT_1031, 0.092 * FORMAT_1031, 10, 5),
    s)
  )
    for (let t of [-1, 1])
      buildEllipsoidShape(e, a + t * 0.072 * FORMAT_1031, FORMAT_1018 + 0.03 * FORMAT_1031, 0.03 * FORMAT_1031, 0.034 * FORMAT_1031, 0.07 * FORMAT_1031, 0.06 * FORMAT_1031, 6, 4);
  else if (o !== `boy`) {
    for (let t of [-1, 1])
      buildEllipsoidShape(e, a + t * 0.088 * FORMAT_1031, FORMAT_1018 - 0.03 * FORMAT_1031, 0.03 * FORMAT_1031, 0.012 * FORMAT_1031, 0.04 * FORMAT_1031, 0.022 * FORMAT_1031, 5, 3);
    (E || t() < 0.55) && buildEllipsoidShape(e, a, FORMAT_1018 - 0.052 * FORMAT_1031, 0.094 * FORMAT_1031, 0.036 * FORMAT_1031, 0.011 * FORMAT_1031, 0.014 * FORMAT_1031, 6, 3);
  }
  if (E) {
    let t = o === `postman` ? 0.085 : 0.03;
    buildLoft(
      e,
      [
        { c: [a, FORMAT_1018 - 0.062 * FORMAT_1031, 0.012 * FORMAT_1031], u: [0.082 * FORMAT_1031, 0, 0], v: [0, 0, 0.082 * FORMAT_1031], back: 0.2 },
        { c: [a, FORMAT_1018 - 0.098 * FORMAT_1031, 0.02 * FORMAT_1031], u: [0.07 * FORMAT_1031, 0, 0], v: [0, 0, 0.082 * FORMAT_1031], back: 0.1 },
        { c: [a, FORMAT_1018 - (0.128 + t * 0.5) * FORMAT_1031, 0.03 * FORMAT_1031], u: [0.05 * FORMAT_1031, 0, 0], v: [0, 0, 0.068 * FORMAT_1031], back: 0.1 },
        { c: [a, FORMAT_1018 - (0.15 + t) * FORMAT_1031, 0.04 * FORMAT_1031], u: [0.022 * FORMAT_1031, 0, 0], v: [0, 0, 0.034 * FORMAT_1031], back: 0.3 },
      ],
      9,
      !1,
      !0,
    ),
      Z(e, Y(5909030), 0.3, 0.5),
      buildEllipsoidShape(e, a, FORMAT_1018 - 0.068 * FORMAT_1031, 0.094 * FORMAT_1031, 0.02 * FORMAT_1031, 0.006 * FORMAT_1031, 0.008 * FORMAT_1031, 6, 3),
      Z(e, d, 0.5);
  }
  let FORMAT_35840 = FORMAT_1018 + 0.075 * i * FORMAT_1017,
    FORMAT_35841 = (t, n, r, i, o = 0) =>
      buildLoft(
        e,
        [
          { c: [a, t, o], u: [r, 0, 0], v: [0, 0, r] },
          { c: [a, n, o], u: [i, 0, 0], v: [0, 0, i] },
        ],
        9,
        !1,
        !0,
      );
  FORMAT_1021 === `straw`
    ? (Z(e, figureGoldColor, 0.8),
      buildDisc(e, [a, FORMAT_35840 + 0.01 * i, 0], 0.07 * i, 0.215 * i, 12, 0.025, 0, 1),
      FORMAT_35841(FORMAT_35840, FORMAT_35840 + 0.085 * i, 0.1 * i, 0.09 * i),
      Z(e, Y(3099258), 0.4),
      FORMAT_35841(FORMAT_35840, FORMAT_35840 + 0.028 * i, 0.103 * i, 0.103 * i))
    : FORMAT_1021 === `cap`
      ? (Z(e, C, 0.8),
        buildLoft(
          e,
          [
            { c: [a, FORMAT_35840 - 0.005, 0.01], u: [0.112 * i * FORMAT_1017, 0, 0], v: [0, 0, 0.125 * i * FORMAT_1017] },
            { c: [a, FORMAT_35840 + 0.045 * i, 0], u: [0.09 * i * FORMAT_1017, 0, 0], v: [0, 0, 0.1 * i * FORMAT_1017] },
          ],
          9,
          !1,
          !0,
        ),
        buildEllipsoidShape(e, a, FORMAT_35840 - 0.01, 0.13 * i * FORMAT_1017, 0.07 * i, 0.012, 0.05 * i, 6, 3))
      : FORMAT_1021 === `top`
        ? (Z(e, figureBowColor, 0.8),
          buildDisc(e, [a, FORMAT_35840 + 0.01 * i, 0], 0.06 * i, 0.155 * i, 12, 0.008, 0, 1),
          FORMAT_35841(FORMAT_35840, FORMAT_35840 + 0.17 * i, 0.098 * i, 0.104 * i))
        : FORMAT_1021 === `bowler`
          ? (Z(e, Y(2760728), 0.8),
            buildDisc(e, [a, FORMAT_35840 + 0.005 * i, 0], 0.06 * i, 0.145 * i, 12, 0.01, 0, 1),
            buildEllipsoidShape(e, a, FORMAT_35840, 0, 0.102 * i, 0.085 * i, 0.108 * i, 9, 5))
          : FORMAT_1021 === `kepi`
            ? (Z(e, C, 0.8),
              FORMAT_35841(FORMAT_35840 - 0.01 * i, FORMAT_35840 + 0.075 * i, 0.1 * i, 0.092 * i),
              Z(e, Y(1381660), 0.5),
              buildEllipsoidShape(e, a, FORMAT_35840 - 0.008 * i, 0.12 * i, 0.07 * i, 0.01, 0.05 * i, 6, 3),
              e.rgb(1, 0.8, 0.3).data(blockKinds.GLOW, 0, 0.5, 0),
              buildEllipsoid(e, a, FORMAT_35840 + 0.03 * i, 0.101 * i, 0.03, 0.03, 0.01))
            : FORMAT_1021 === `fez`
              ? (Z(e, Y(11545120), 0.8),
                FORMAT_35841(FORMAT_35840 - 0.01 * i, FORMAT_35840 + 0.11 * i, 0.092 * i, 0.07 * i),
                Z(e, Y(1846366), 0.4),
                buildEllipsoidShape(e, a - 0.08 * i, FORMAT_35840 + 0.04 * i, -0.03, 0.02, 0.05 * i, 0.02, 5, 3))
              : FORMAT_1021 === `bonnet`
                ? (Z(e, C, 0.8),
                  buildDisc(e, [a, FORMAT_35840 + 0.005 * i, 0.01], 0.07 * i, 0.2 * i, 12, 0.035, 0, 1),
                  FORMAT_35841(FORMAT_35840, FORMAT_35840 + 0.06 * i, 0.1 * i, 0.085 * i),
                  Z(e, Y(12073546), 0.3),
                  FORMAT_35841(FORMAT_35840, FORMAT_35840 + 0.025 * i, 0.103 * i, 0.103 * i))
                : FORMAT_1021 === `coif`
                  ? (Z(e, figureApronColor, 0.5),
                    buildEllipsoidShape(e, a, FORMAT_35840 + 0.035 * i, -0.05 * i, 0.05 * i, 0.045 * i, 0.05 * i, 6, 4),
                    Z(e, figureBowColor, 0.5),
                    buildEllipsoid(e, a, FORMAT_35840 + 0 * i, -0.115 * i, 0.05 * i, 0.13 * i, 0.02))
                  : FORMAT_1021 === `bun` &&
                    (Z(e, d, 0.5),
                    buildEllipsoidShape(e, a, FORMAT_1018 + 0.06 * i * FORMAT_1017, -0.115 * i * FORMAT_1017, 0.05 * i, 0.05 * i, 0.05 * i, 6, 4),
                    o === `girl` &&
                      (Z(e, Y(13117498), 0.4),
                      buildEllipsoid(e, a, FORMAT_1018 + 0.12 * i * FORMAT_1017, -0.07 * i, 0.14 * i, 0.045 * i, 0.03)));
}

function buildSeatedFigure(e, t, n, r) {
  e.fs = 1;
  let i = pickFromArray(figureSuitColors, t()),
    a = t(),
    o = 0.85 + t() * 0.4,
    s = 0.92,
    c = (e, t, i, a) => ({ c: [n, a * o, r + e * o], u: [t * o, 0, 0], v: [0, i * o, 0] });
  e.bone(boneIndices.BODY, s, 0, s),
    Z(e, i, a),
    buildLoft(
      e,
      [
        c(-0.3, 0.05, 0.06, 0.41),
        c(-0.22, 0.085, 0.1, 0.4),
        c(0.05, 0.09, 0.105, 0.39),
        c(0.22, 0.1, 0.12, 0.4),
        c(0.32, 0.07, 0.085, 0.44),
      ],
      8,
      !0,
      !0,
    ),
    buildEllipsoidShape(e, n, 0.53 * o, r + 0.42 * o, 0.07 * o, 0.075 * o, 0.095 * o, 7, 5),
    buildEllipsoidShape(e, n, 0.5 * o, r + 0.53 * o, 0.04 * o, 0.038 * o, 0.06 * o, 6, 4),
    buildTube(
      e,
      [n, 0.45 * o, r - 0.3 * o],
      [n, 0.62 * o, r - 0.42 * o],
      [
        [0, 0.028 * o],
        [1, 0.014 * o],
      ],
      5,
    ),
    Z(e, scaleColor(i, 0.6), a);
  for (let t of [-1, 1]) buildEllipsoidShape(e, n + t * 0.055 * o, 0.6 * o, r + 0.38 * o, 0.022 * o, 0.045 * o, 0.03 * o, 5, 3);
  Z(e, Y(1182730), 0.2),
    buildEllipsoidShape(e, n, 0.5 * o, r + 0.59 * o, 0.018 * o, 0.016 * o, 0.014 * o, 5, 3),
    Z(e, scaleColor(i, 0.9), a);
  for (let [t, i, a] of [
    [-1, 0.22, boneIndices.THIGH_L],
    [1, 0.22, boneIndices.THIGH_R],
    [-1, -0.2, boneIndices.THIGH_R],
    [1, -0.2, boneIndices.THIGH_L],
  ])
    e.bone(a, 0.36 * o, r + i * o, 0.36 * o),
      buildTube(
        e,
        [n + t * 0.06 * o, 0.36 * o, r + i * o],
        [n + t * 0.06 * o, 0.03, r + i * o],
        [
          [0, 0.04 * o],
          [1, 0.024 * o],
        ],
        5,
      );
}

function buildBicycle(e) {
  (e.fs = 1),
    e.bone(boneIndices.BODY, 0, 0, 0),
    Z(e, figureBrushColor, 0.5),
    buildBox(e, -0.38, 0.02, 0.1, -0.2, 1.75, -0.02, 0.04),
    buildBox(e, 0.38, 0.02, 0.1, 0.2, 1.75, -0.02, 0.04),
    buildBox(e, 0, 0.02, -0.62, 0, 1.7, -0.04, 0.04),
    buildEllipsoid(e, 0, 0.82, 0.06, 0.86, 0.04, 0.07),
    e.rgb(1, 1, 1).data(15, 0.5, 0, 0),
    e.quad(
      e.pl(-0.44, 0.85, 0.07),
      e.pl(0.44, 0.85, 0.07),
      e.pl(0.44, 1.55, 0.03),
      e.pl(-0.44, 1.55, 0.03),
      0,
      0,
      1,
      1,
    );
}

function addFigure(e, t, n, r, i, a, o = 0, s = 0, c = {}) {
  let l = churchWorldOffset(n[0], n[1]) - e.ox,
    u = spireWorldOffset(n[0], n[1]) - e.oz,
    d = churchWorldOffset(r[0], r[1]) - e.ox,
    f = spireWorldOffset(r[0], r[1]) - e.oz,
    p = c.y ?? heightAt(n[0], n[1]),
    m = c.y ?? heightAt(r[0], r[1]),
    h = c.phase ?? t();
  e.figure([l, p, u, i], [d, m, f, h], [a, o, s, c.x0 || 0]),
    e.census &&
      e.census.push({
        ax: l + e.ox,
        ay: p,
        az: u + e.oz,
        bx: d + e.ox,
        by: m,
        bz: f + e.oz,
        speed: i,
        mode: a,
        p1: o,
        p2: s,
        phase: h,
        kind: null,
      }),
    e.lampFor((l + d) / 2, p + 1.2, (u + f) / 2);
}

function addWalker(e, t, n, r, i, a = {}) {
  let o = r[0] - n[0],
    s = r[1] - n[1],
    c = i[0] * s - i[1] * o,
    l = a.dwellB ?? 2.6 + t() * 4.5,
    u = a.dwellA ?? 1.6 + t() * 2;
  addFigure(e, t, n, r, a.speed ?? 0.95 + t() * 0.45, 1, l, (c >= 0 ? 1 : -1) * u, a);
}

function addCircleFigures(e, t, n, r, i, a = {}) {
  let o = t(),
    s = t() * 6.28,
    c = i === 2 ? 0.5 : 0.62;
  for (let l = 0; l < i; l++) {
    let u = s + (l / i) * 6.28;
    addFigure(e, t, [n + Math.cos(u) * c, r + Math.sin(u) * c], [n, r], 0, 2, 0, 0, {
      phase: (o + l / i) % 1,
      y: a.y,
    }),
      t(),
      buildFigure(e, t, { kind: a.kinds ? a.kinds[l] : void 0 });
  }
}

function populateStreet(e, t) {
  let n = createRng(hashInt3(t.i, t.j, t.axis === `x` ? 4401 : 4409)),
    r = t.a1 - t.a0,
    i = (e, n) => (t.axis === `x` ? [t.c + n, e] : [e, t.c + n]),
    a = (e) => (t.axis === `x` ? [e, 0] : [0, e]);
  if (!t.paved) {
    if (n() < 0.14) {
      let o = t.a0 + r * (0.15 + n() * 0.3),
        s = (n() < 0.5 ? -1 : 1) * (t.hw - 0.8);
      addWalker(e, n, i(o, s), i(Math.min(o + 16, t.a1 - 2), s), a(Math.sign(s)), {
        speed: 1.1,
        dwellB: 1.6,
        dwellA: 1.6,
      }),
        buildFigure(e, n, { kind: n() < 0.7 ? `worker` : `lady`, hold: { R: `lantern` } });
    }
    return;
  }
  let o = Math.round(r / 21 + n() * 1.7);
  for (let s = 0; s < o; s++) {
    let o = n() < 0.5 ? -1 : 1,
      s = o * (t.hw - 0.85 - n() * 0.45),
      c = 8 + n() * 9,
      l = t.a0 + 3 + n() * Math.max(1, r - c - 6),
      u = Math.min(l + c, t.a1 - 3),
      d = a(o),
      f = n();
    if (f < 0.36) {
      addWalker(e, n, i(l, s), i(u, s), d);
      let t = n() < 0.45 ? pickFromArray(ladyKinds, n()) : pickFromArray(workerKinds, n());
      buildFigure(e, n, {
        kind: t,
        cane: t === `gent` && n() < 0.6,
        hold: t === `lady` && n() < 0.4 ? { L: `basket` } : n() < 0.07 ? { R: `lantern` } : null,
      });
    } else if (f < 0.52) {
      let t = { speed: 0.82 + n() * 0.2, phase: n(), dwellB: 3 + n() * 4, dwellA: 2 };
      addWalker(e, n, i(l, s - o * 0.3), i(u, s - o * 0.3), d, { ...t, x0: -0.27 }),
        buildFigure(e, n, { kind: n() < 0.6 ? `gent` : `worker`, x0: -0.27, cane: n() < 0.3 }),
        addWalker(e, n, i(l, s - o * 0.3), i(u, s - o * 0.3), d, { ...t, x0: 0.27 }),
        buildFigure(e, n, { kind: n() < 0.3 ? `arlesienne` : `lady`, x0: 0.27 });
    } else if (f < 0.61) {
      let t = { speed: 1.05 + n() * 0.3, phase: n(), dwellB: 2 + n() * 3, dwellA: 1.8 };
      addWalker(e, n, i(l, s), i(u, s), d, t), buildFigure(e, n, { kind: n() < 0.5 ? `gent` : `lady` });
      let r = n() < 0.5 ? -0.5 : 0.5;
      addWalker(e, n, i(l, s), i(u, s), d, { ...t, x0: r }), buildSeatedFigure(e, n, r, 0.25);
    } else if (f < 0.77) addCircleFigures(e, n, ...i(l, s), n() < 0.7 ? 2 : 3);
    else if (f < 0.83)
      addFigure(e, n, i(l, o * (t.hw - 0.95)), i(l + 1, o * (t.hw - 0.6)), 0, 5, 0, 0),
        buildFigure(e, n, { kind: n() < 0.6 ? `lady` : `worker`, broom: !0 });
    else if (f < 0.89)
      addWalker(e, n, i(l, o * (t.hw - 0.8)), i(u, o * (t.hw - 0.8)), d, { speed: 1.6, dwellB: 2.2, dwellA: 2.2 }),
        buildFigure(e, n, { kind: `postman` });
    else if (f < 0.94 && t.hw > 4) {
      let r = n();
      for (let a = 0; a < 2; a++)
        addWalker(e, n, i(l, s - o * (0.6 + a * 0.5)), i(Math.min(l + 16, t.a1 - 3), s - o * (0.6 + a * 0.5)), d, {
          speed: 3,
          dwellB: 1.5,
          dwellA: 1.5,
          phase: (r + a * 0.012) % 1,
        }),
          buildFigure(e, n, { kind: n() < 0.5 ? `boy` : `girl` });
    } else
      addFigure(e, n, i(l, o * (t.hw - 0.55)), i(l, 0), 0, 0, 1, 0),
        buildFigure(e, n, { kind: n() < 0.5 ? `worker` : `lady` });
  }
  let s = t.lamps[0];
  if (s && !s.post && n() < 0.085) {
    let r = i(t.axis === `x` ? s.z : s.x, s.side * (t.hw - 1)),
      a = heightAt(r[0], r[1]);
    addFigure(e, n, r, [s.x + (t.axis === `x` ? s.side : 0), s.z + (t.axis === `x` ? 0 : s.side)], 0, 5, 5, 0),
      buildFigure(e, n, { kind: `worker`, pole: s.y - a - 0.3 });
  }
}

function populatePlaza(e, t) {
  let n = createRng(hashInt3(t.i, t.j, 4421));
  if (t.kind === `plaza`) {
    let r = t.church,
      i = (e, t) => !(r && e > r.tx - 6 && e < r.tx + 23 && Math.abs(t - r.tz) < 9),
      a = 3 + Math.floor(n() * 4);
    for (let r = 0; r < a; r++) {
      let r = t.x0 + 5 + n() * (t.x1 - t.x0 - 10),
        a = t.z0 + 5 + n() * (t.z1 - t.z0 - 10),
        o = n() * 6.28,
        s = 8 + n() * 8,
        c = Math.min(Math.max(r + Math.cos(o) * s, t.x0 + 4), t.x1 - 4),
        l = Math.min(Math.max(a + Math.sin(o) * s, t.z0 + 4), t.z1 - 4);
      if (!i(r, a) || !i(c, l) || !i((r + c) / 2, (a + l) / 2) || Math.hypot(c - r, l - a) < 5) continue;
      addWalker(e, n, [r, a], [c, l], [Math.cos(o + 1.57), Math.sin(o + 1.57)]);
      let u = n() < 0.45 ? pickFromArray(ladyKinds, n()) : pickFromArray(workerKinds, n());
      buildFigure(e, n, {
        kind: u,
        cane: u === `gent` && n() < 0.5,
        hold: u === `lady` && n() < 0.5 ? { L: `basket` } : null,
      });
    }
    let o = t.i === 0 && t.j === -1;
    if (o || n() < 0.7) {
      let r = o ? t.x0 + 13 : t.x0 + 9 + n() * (t.x1 - t.x0 - 18),
        a = o ? t.z1 - 13 : t.z0 + 9 + n() * 10;
      if (i(r, a) && i(r + 5, a - 4)) {
        addFigure(e, n, [r, a], [r + 1, a - 1], 0, 5, 1, 0), buildFigure(e, n, { kind: `worker`, violin: !0, bow: !0 });
        let t = 3 + Math.floor(n() * 3);
        for (let i = 0; i < t; i++) {
          let o = -0.9 + (i / Math.max(1, t - 1)) * 1.8 - 0.78,
            s = 2.6 + n() * 0.8;
          addFigure(e, n, [r + Math.cos(o) * s, a + Math.sin(o) * s], [r, a], 0, 0, 0.5, 0),
            buildFigure(e, n, { kind: n() < 0.2 ? `girl` : void 0 });
        }
        if (o || n() < 0.6) {
          let t = r + 5.5,
            i = a - 4.5,
            o = 1.25 * (n() < 0.5 ? 1 : -1),
            s = n();
          addFigure(e, n, [t, i], [t + 0.34, i], 0, 4, o, 0, { phase: s }),
            buildFigure(e, n, { kind: n() < 0.5 ? `gent` : `zouave` }),
            addFigure(e, n, [t, i], [t - 0.34, i], 0, 4, o, 0, { phase: s }),
            buildFigure(e, n, { kind: n() < 0.4 ? `arlesienne` : `lady` });
        }
      }
    }
    let s = t.solids.find((e) => e.fountain);
    if (s) {
      let t = (s.x0 + s.x1) / 2,
        r = (s.z0 + s.z1) / 2;
      if (n() < 0.75) {
        let i = 2 + Math.floor(n() * 2),
          a = (n() < 0.5 ? 1 : -1) * 0.78,
          o = n() * 6.28;
        for (let s = 0; s < i; s++) {
          let i = o + s * 0.55;
          addFigure(e, n, [t, r], [t + Math.cos(i) * 3.5, r + Math.sin(i) * 3.5], 0, 4, a, 1),
            buildFigure(e, n, { kind: n() < 0.5 ? `boy` : `girl` });
        }
      }
      for (let [i, a] of [
        [0, 1],
        [1, 0],
      ])
        n() < 0.4 ||
          (addFigure(e, n, [t + i * 1.45, r + a * 1.45], [t + i * 4, r + a * 4], 0, 3, 0, 0, { y: s.top - 0.47 }),
          buildFigure(e, n, { seated: !0, kind: n() < 0.5 ? `lady` : `worker` }));
    }
    for (let r of t.props) {
      if (r.type !== `stall`) continue;
      addFigure(e, n, [r.x + (n() - 0.5), r.z + 1.05], [r.x, r.z - 3], 0, 5, 3, 0),
        buildFigure(e, n, { kind: n() < 0.5 ? `lady` : `worker` });
      let t = Math.floor(n() * 3);
      for (let i = 0; i < t; i++) {
        let t = r.x - 1 + i * 1.1 + n() * 0.4;
        addFigure(e, n, [t, r.z - 1.15 - n() * 0.3], [t + 0.2, r.z], 0, i === 0 ? 2 : 0, 0.6, 0),
          buildFigure(e, n, { kind: n() < 0.6 ? `lady` : void 0, hold: n() < 0.6 ? { L: `basket` } : null });
      }
    }
    if (
      (r &&
        n() < 0.8 &&
        addCircleFigures(e, n, r.nave.x1 + 3.2, r.tz + (n() < 0.5 ? -1 : 1) * (3.4 + n() * 1.2), 2 + Math.floor(n() * 2)),
      r)
    ) {
      let t = r.nave,
        i = r.tz + 2.9,
        a = heightAt(t.x0 + 6, i) + 0.03;
      addWalker(e, n, [t.x0 + 5.5, i], [t.x1 - 3.5, i], [0, 1], { speed: 0.6, dwellB: 6, dwellA: 6, y: a }),
        buildFigure(e, n, { kind: n() < 0.5 ? `arlesienne` : `gent`, cane: n() < 0.4 });
    }
  }
  let r = worldLayout.camGrid;
  if (r.gx > t.x0 && r.gx < t.x1 && r.gz > t.z0 && r.gz < t.z1) {
    let t = r.gx + 1.2,
      i = r.gz - 2.2;
    addFigure(e, n, [t, i + 0.95], [t, i - 4], 0, 5, 2, 0),
      buildFigure(e, n, { kind: `painter`, hold: { L: `palette` }, brush: !0 }),
      addFigure(e, n, [t, i], [t, i + 4], 0, 9, 0, 0),
      buildBicycle(e);
  }
  let i = t.hall;
  if (i) {
    let t = i.z0 + i.wall,
      r = i.z1 - i.wall,
      a = (e, t) => heightAt(e, t) + 0.03;
    if (i.theme === `cafe`) {
      for (let o = i.x0 + 6; o < i.x1 - 5; o += 6.5)
        for (let i of [-1, 1]) {
          let s = i < 0 ? t + 0.95 : r - 0.95;
          for (let t of [-0.75, 0.75]) {
            if (n() < 0.4) continue;
            let r = n() < 0.2;
            addFigure(e, n, [o + t, s], [o, s], 0, 3, +!r, 0, { y: a(o + t, s) }),
              buildFigure(e, n, {
                seated: !0,
                glass: !r,
                paper: r,
                kind: n() < 0.3 ? `lady` : n() < 0.3 ? `zouave` : void 0,
              });
          }
        }
      {
        let t = i.zc + (n() < 0.5 ? -2.2 : 2.2),
          r = i.x0 + 5,
          o = Math.min(r + 15, i.x1 - 6);
        addWalker(e, n, [r, t], [o, t], [0, Math.sign(t - i.zc)], {
          speed: 1.25,
          dwellB: 3.5,
          dwellA: 3.5,
          y: a(r, t),
        }),
          buildFigure(e, n, { kind: `waiter`, hold: { L: `tray` } });
      }
      let o = i.obstacles[0];
      if (o) {
        let t = (o.x0 + o.x1) / 2;
        addFigure(e, n, [o.x0 - 0.62, i.zc + 0.15], [o.x1, i.zc + 0.1], 0, 5, 4, 0, { y: a(o.x0 - 0.62, i.zc) }),
          buildFigure(e, n, { kind: `worker`, cue: !0 }),
          addFigure(e, n, [o.x1 + 0.9, i.zc - 1.5], [t, i.zc], 0, 0, 0.4, 0, { y: a(o.x1 + 0.9, i.zc - 1.5) }),
          buildFigure(e, n, { kind: `gent`, cueUp: !0 }),
          addFigure(e, n, [t + 0.6, i.zc + 1.9], [t - 3, i.zc - 1], 0, 0, 0.8, 0, { y: a(t + 0.6, i.zc + 1.9) }),
          buildFigure(e, n, { kind: `patron` });
      }
    } else {
      for (let o = 0; o < 4; o++) {
        let o = n() < 0.5 ? -1 : 1,
          s = o < 0 ? t + 1.7 : r - 1.7,
          c = i.x0 + 5.5 + 7.2 * Math.floor(n() * Math.max(1, (i.x1 - i.x0 - 17) / 7.2));
        addWalker(e, n, [c, s], [c + 7.2, s], [0, o], {
          speed: 0.6 + n() * 0.25,
          dwellB: 5 + n() * 5,
          dwellA: 5 + n() * 5,
          y: a(c, s),
        }),
          buildFigure(e, n, { kind: n() < 0.5 ? `gent` : `lady`, cane: n() < 0.3 });
      }
      let o = i.x0 + 5.5 + 14.4;
      addCircleFigures(e, n, o, t + 1.8, 2, { y: a(o, t + 1.8), kinds: [`gent`, `arlesienne`] });
    }
    for (let [t, r] of [
      [i.x0, -1],
      [i.x1, 1],
    ])
      for (let a of [-3.6, 3.6])
        n() < 0.3 ||
          (addFigure(e, n, [t + r * 1.5, i.zc + a], [t + r * 1.5, i.zc + a - Math.sign(a) * 1], 0, 3, 1, 0),
          buildFigure(e, n, { seated: !0, glass: !0 }));
  }
}

var shopSignCount = 16;

var gallerySignCount = 17;

var oppositeFace = { N: `S`, S: `N`, E: `W`, W: `E` };

var faceOrder = [`S`, `E`, `N`, `W`];

var shutterColors = [997932, 1192028, 5904914, 933960, 3945808, 6965786, 2771490, 1845834, 8030874].map(hexToLinearRGB2);

var doorColors = [3809810, 1849904, 2240602, 5906456, 2763312, 4863e3, 997932].map(hexToLinearRGB2);

var sashColors = [14209208, 13156520, 3811868, 12109e3, 2767412, 14209208].map(hexToLinearRGB2);

var flowerBoxColors = [13117498, 14703242, 15249440, 15261904, 10107584, 14707232].map(hexToLinearRGB2);

var signColors = [1324074, 4854808, 1320010, 1710622, 4862992].map(hexToLinearRGB2);

var potColor = hexToLinearRGB2(2774578);

var fasciaColor = hexToLinearRGB2(2759184);

var leafColor = hexToLinearRGB2(11031596);

var trimColor = hexToLinearRGB2(14207912);

var casingColor = hexToLinearRGB2(10131084);

var lerpColor = (e, t, n) => [e[0] + (t[0] - e[0]) * n, e[1] + (t[1] - e[1]) * n, e[2] + (t[2] - e[2]) * n];

var scaleColorVec = (e, t) => [e[0] * t, e[1] * t, e[2] * t];

function faceEdges(e, t) {
  let { x0: n, x1: r, z0: i, z1: a } = e;
  return t === `S` ? [n, a, r, a] : t === `E` ? [r, a, r, i] : t === `N` ? [r, i, n, i] : [n, i, n, a];
}

function faceFrame(e, t, n, r, i) {
  let a = Math.hypot(r - t, i - n),
    o = (r - t) / a,
    s = (i - n) / a,
    c = -s,
    l = o;
  return {
    len: a,
    jet: 0,
    extA: 0,
    extB: 0,
    p: (r, i, a = 0) => e.p(t + o * r + c * a, i, n + s * r + l * a),
    ground: (e, r = 0) => heightAt(t + o * e + c * r, n + s * e + l * r),
  };
}

function drawFaceQuad(e, t, n, r, i, a, o, s = 1, c = 1) {
  e.quad(t.p(n, r, o), t.p(i, r, o), t.p(i, a, o), t.p(n, a, o), n, r, i, a, s, s, c, c);
}

function drawWall(e, t, n, r, i, a, o, s, c = !0, l = !0, u = !0) {
  e.quad(t.p(n, i, s), t.p(r, i, s), t.p(r, a, s), t.p(n, a, s), 0, 0, r - n, a - i),
    u && e.quad(t.p(n, a, s), t.p(r, a, s), t.p(r, a, o), t.p(n, a, o), 0, 0, r - n, s - o),
    l &&
      e.quad(
        t.p(n, i, o),
        t.p(r, i, o),
        t.p(r, i, s),
        t.p(n, i, s),
        0,
        0,
        r - n,
        s - o,
        0.62,
        0.62,
        0.62,
        0.62,
      ),
    c &&
      (e.quad(
        t.p(n, i, o),
        t.p(n, i, s),
        t.p(n, a, s),
        t.p(n, a, o),
        0,
        0,
        s - o,
        a - i,
        0.85,
        0.85,
        0.85,
        0.85,
      ),
      e.quad(
        t.p(r, i, s),
        t.p(r, i, o),
        t.p(r, a, o),
        t.p(r, a, s),
        0,
        0,
        s - o,
        a - i,
        0.85,
        0.85,
        0.85,
        0.85,
      ));
}

function drawWindowRecess(e, t, n, r, i, a, o, s) {
  let c = o - s,
    l = s / 2.7;
  e.quad(t.p(n, r, o), t.p(n, r, c), t.p(n, a, c), t.p(n, a, o), 0, r / 3, l, a / 3, 0.9, 0.7, 0.7, 0.9),
    e.quad(t.p(i, r, c), t.p(i, r, o), t.p(i, a, o), t.p(i, a, c), 0, r / 3, l, a / 3, 0.7, 0.9, 0.9, 0.7),
    e.quad(
      t.p(n, a, c),
      t.p(i, a, c),
      t.p(i, a, o),
      t.p(n, a, o),
      n / 2.7,
      0,
      i / 2.7,
      s / 3,
      0.55,
      0.55,
      0.7,
      0.7,
    ),
    e.quad(
      t.p(n, r, o),
      t.p(i, r, o),
      t.p(i, r, c),
      t.p(n, r, c),
      n / 2.7,
      0,
      i / 2.7,
      s / 3,
      1,
      1,
      0.8,
      0.8,
    );
}

function drawCasing(e, t, n, r, i, a, o, s) {
  drawFaceQuad(e, t, n - s, r, n, a + s, o), drawFaceQuad(e, t, i, r, i + s, a + s, o), drawFaceQuad(e, t, n, a, i, a + s, o);
}

function drawSash(e, t, n, r, i, a, o, s, c, l, u, d) {
  e.color(u).data(shopSignCount, d, s, +!!c + l * 0.97),
    e.quad(t.p(n, r, o), t.p(i, r, o), t.p(i, a, o), t.p(n, a, o), 0, 0, 1, 1);
}

function drawDoor(e, t, n, r, i, a, o, s) {
  e.color(o).data(gallerySignCount, s, a, 0), e.quad(t, n, r, i, 0, 0, 1, 1);
}

function drawShutters(e, t, n, r, i, a, o, s, c, l, u, d) {
  let f = (i - n) / 2,
    p = o + 0.03,
    m = Math.cos(u),
    h = Math.sin(u),
    g = Math.cos(d),
    _ = Math.sin(d);
  drawDoor(e, t.p(n + f * m, r, p + f * h), t.p(n, r, p), t.p(n, a, p), t.p(n + f * m, a, p + f * h), s, c, l),
    drawDoor(
      e,
      t.p(i, r, p),
      t.p(i - f * g, r, p + f * _),
      t.p(i - f * g, a, p + f * _),
      t.p(i, a, p),
      s,
      c,
      l + 0.31,
    );
}

function drawRail(e, t, n, r, i, a, o) {
  e.quad(
    t.p(n - o / 2, i, r),
    t.p(n + o / 2, i, r),
    t.p(n + o / 2, a, r),
    t.p(n - o / 2, a, r),
    0,
    0,
    o,
    a - i,
  ),
    e.quad(
      t.p(n, i, r - o / 2),
      t.p(n, i, r + o / 2),
      t.p(n, a, r + o / 2),
      t.p(n, a, r - o / 2),
      0,
      0,
      o,
      a - i,
    );
}

function drawRailZ(e, t, n, r, i, a, o) {
  e.quad(
    t.p(n, a - o / 2, i),
    t.p(r, a - o / 2, i),
    t.p(r, a + o / 2, i),
    t.p(n, a + o / 2, i),
    0,
    0,
    r - n,
    o,
  ),
    e.quad(
      t.p(n, a, i + o / 2),
      t.p(r, a, i + o / 2),
      t.p(r, a, i - o / 2),
      t.p(n, a, i - o / 2),
      0,
      0,
      r - n,
      o,
    );
}

function drawRailX(e, t, n, r, i, a, o) {
  e.quad(
    t.p(n, a - o / 2, r),
    t.p(n, a - o / 2, i),
    t.p(n, a + o / 2, i),
    t.p(n, a + o / 2, r),
    0,
    0,
    i - r,
    o,
  ),
    e.quad(
      t.p(n - o / 2, a, r),
      t.p(n - o / 2, a, i),
      t.p(n + o / 2, a, i),
      t.p(n + o / 2, a, r),
      0,
      0,
      i - r,
      o,
    );
}

function drawBalcony(e, t, n, r, i, a, o) {
  let s = 0.74,
    c = 0.13;
  e.color(n.trimCol).data(blockKinds.STONE, n.seed, 0, 0), drawWall(e, t, r, i, a - c, a, o, o + s);
  for (let n of [r + 0.2, i - 0.2])
    e.tri(
      t.p(n, a - c, o),
      t.p(n, a - c, o + s * 0.8),
      t.p(n, a - c - 0.46, o),
      0,
      0,
      0.6,
      0,
      0,
      0.46,
      0.8,
      0.8,
      0.6,
    );
  e.color(worldColors.iron).data(blockKinds.PLAIN, 0.3, 1, 0);
  let l = a + 0.96,
    u = o + s - 0.05,
    d = r + 0.05,
    f = i - 0.05;
  for (let n of [l, a + 0.1])
    drawRailZ(e, t, d, f, u, n, 0.05), drawRailX(e, t, d, o, u, n, 0.05), drawRailX(e, t, f, o, u, n, 0.05);
  let p = Math.max(4, Math.round((f - d) / 0.17));
  for (let n = 0; n <= p; n++) drawRail(e, t, d + ((f - d) * n) / p, u, a + 0.1, l, 0.03);
  for (let n of [d, f]) for (let r of [0.33, 0.66]) drawRail(e, t, n, o + (u - o) * r, a + 0.1, l, 0.03);
}

function drawFlowerBox(e, t, n, r, i, a) {
  e.color(leafColor, 0.8).data(blockKinds.PLAIN, n.seed, 1.2, 0),
    drawWall(e, t, r.s0 + 0.03, r.s1 - 0.03, r.y0 - 0.25, r.y0 - 0.04, i + 0.1, i + 0.3, !0, !0, !1),
    e.color(a).data(blockKinds.LEAF, n.seed + r.r, 0, 0),
    drawWall(e, t, r.s0 - 0.04, r.s1 + 0.04, r.y0 - 0.06, r.y0 + 0.2, i + 0.07, i + 0.36, !0, !1, !0);
}

function drawPottedPlant(e, t, n, r, i, a) {
  e.color(leafColor).data(blockKinds.PLAIN, n.seed, 1.2, 0),
    drawWall(e, t, r - 0.15, r + 0.15, i - 0.1, i + 0.3, 0.1, 0.4, !0, !1, !1);
  let o = t.p(r, i, 0.25);
  e.color(a).data(blockKinds.LEAF, n.seed + r, 0, 0), buildEllipsoidShape(e, e.px(o), i + 0.58, e.pz(o), 0.26, 0.34, 0.26, 7, 5);
}

function drawRoof(e, t, n, r, i) {
  let { pitch: a, ov: o, ye: s, seed: c } = n,
    l = t.len,
    u = l / r,
    d = o + t.jet,
    f = s - a * d,
    p = i ? n.hipRun : n.half + d,
    m = -o - t.extA,
    h = l + o + t.extB,
    g = [m, h];
  for (let e = 0; e <= r; e++) g.push(e * u);
  i && g.push(m + p, h - p), g.sort((e, t) => e - t);
  let _ = (e) => (i ? Math.max(0, Math.min(p, e - m, h - e)) : p),
    v = Math.hypot(1, a);
  for (let r = 0; r < g.length - 1; r++) {
    let i = g[r],
      o = g[r + 1];
    if (o - i < 0.02 || i < m - 1e-6 || o > h + 1e-6) continue;
    let s = _(i),
      l = _(o);
    e.color(n.roofCol).data(blockKinds.ROOF, c, p * v, 0);
    let u = t.p(i, f, d),
      y = t.p(o, f, d),
      b = t.p(o, f + a * l, d - l),
      x = t.p(i, f + a * s, d - s),
      S = i - m,
      C = o - m,
      w = p * v;
    l > 0.001 && e.tri(u, y, b, S, w, C, w, C, (p - l) * v),
      s > 0.001 && e.tri(u, b, x, S, w, C, (p - l) * v, S, (p - s) * v),
      e.color(n.fasciaCol).data(blockKinds.PLAIN, c, 1.3, 0),
      e.quad(
        t.p(i, f - 0.17, d),
        t.p(o, f - 0.17, d),
        t.p(o, f + 0.012, d),
        t.p(i, f + 0.012, d),
        i,
        0,
        o,
        0.18,
      ),
      e.color(n.fasciaCol, 0.62),
      e.quad(
        t.p(i, f - 0.17, t.jet - 0.01),
        t.p(o, f - 0.17, t.jet - 0.01),
        t.p(o, f - 0.17, d),
        t.p(i, f - 0.17, d),
        i,
        0,
        o,
        d,
      );
  }
  if (!i) {
    e.color(n.fasciaCol).data(blockKinds.PLAIN, c, 1.3, 0);
    for (let n of [m, h])
      e.quad(
        t.p(n, f - 0.18, d),
        t.p(n, f + a * p - 0.18, d - p),
        t.p(n, f + a * p + 0.012, d - p),
        t.p(n, f + 0.012, d),
        0,
        0,
        p * v,
        0.19,
      );
  }
}

function drawFascia(e, t, n, r) {
  let i = t.len,
    a = i / r,
    o = n.ye + n.rise + 0.05,
    s = -n.half;
  e.color(n.roofCol, 0.78).data(blockKinds.ROOF, n.seed + 0.3, 1, 0);
  let c = [-n.ov - t.extA];
  for (let e = 0; e <= r; e++) c.push(e * a);
  c.push(i + n.ov + t.extB);
  for (let n = 0; n < c.length - 1; n++) {
    let r = c[n],
      i = c[n + 1];
    i - r < 0.02 ||
      (e.quad(
        t.p(r, o, s + 0.17),
        t.p(i, o, s + 0.17),
        t.p(i, o + 0.05, s),
        t.p(r, o + 0.05, s),
        0,
        r,
        0.2,
        i,
      ),
      e.quad(
        t.p(r, o + 0.05, s),
        t.p(i, o + 0.05, s),
        t.p(i, o, s - 0.17),
        t.p(r, o, s - 0.17),
        0,
        r,
        0.2,
        i,
      ));
  }
}

function drawDormer(e, t, n, r, i, a) {
  let { pitch: o, ye: s, seed: c } = n,
    l = 0.64,
    u = 0.5,
    d = s + o * 0.5,
    f = d + 1.14,
    p = f + u,
    m = (e) => -(e - s) / o;
  if (-m(p + 0.05) > n.half - 0.3) return;
  let h = -0.5,
    g = r - l,
    _ = r + l,
    v = r - 0.4,
    y = r + 0.4,
    b = d + 0.2,
    x = d + 1;
  e.color(n.upperCol).data(blockKinds.WALL, c, 0, i ? 0.3 : 0);
  let S = (n, r, i, a) =>
    e.quad(t.p(n, r, h), t.p(i, r, h), t.p(i, a, h), t.p(n, a, h), n / 2.7, r / 3, i / 2.7, a / 3);
  S(g, d, _, b),
    S(g, b, v, x),
    S(y, b, _, x),
    S(g, x, _, f),
    e.tri(t.p(g, f, h), t.p(_, f, h), t.p(r, p, h), g / 2.7, f / 3, _ / 2.7, f / 3, r / 2.7, p / 3),
    e.tri(t.p(g, d, h), t.p(g, f, h), t.p(g, f, m(f)), 0, 0, 0, 0.4, 0.5, 0.4, 0.8, 0.9, 0.9),
    e.tri(t.p(_, d, h), t.p(_, f, m(f)), t.p(_, f, h), 0, 0, 0.5, 0.4, 0, 0.4, 0.8, 0.9, 0.9),
    drawSash(e, t, v, b, y, x, -0.55, 4, i, a, n.sashCol, c),
    e.color(n.sillCol).data(blockKinds.STONE, c, 0, 0),
    drawWall(e, t, v - 0.06, y + 0.06, b - 0.07, b, h, -0.42, !1, !0, !0);
  let C = 0.13,
    w = f - (u / l) * C;
  e.color(n.roofCol).data(blockKinds.ROOF, c + 0.2, 1, 0);
  let T = Math.hypot(0.77, 0.6015625);
  e.quad(t.p(g - C, w, -0.32), t.p(r, p, -0.32), t.p(r, p, m(p)), t.p(g - C, w, m(w)), T, 0, 0, 1.6),
    e.quad(t.p(r, p, -0.32), t.p(_ + C, w, -0.32), t.p(_ + C, w, m(w)), t.p(r, p, m(p)), 0, 0, T, 1.6);
}

function drawFacade(e, FORMAT_1001, n, r, i) {
  let { h: a, rnd: o, style: s, sh: c, yb: LUMINANCE_FORMAT, ye: u, seed: FORMAT_1011 } = n,
    f = FORMAT_1001.len,
    FORMAT_1013 = Math.max(1, Math.round(f / 2.7)),
    m = f / FORMAT_1013,
    h = a.stories,
    g = FORMAT_1001.p(f / 2, LUMINANCE_FORMAT + 2.4, 0.4);
  e.lampFor(e.px(g), LUMINANCE_FORMAT + 2.4, e.pz(g));
  let _ = r === `front` && a.shop,
    v = n.win,
    y = u - (i ? 0 : n.pitch * FORMAT_1001.jet),
    b = (e) => 0.76 + 0.24 * clamp((e - LUMINANCE_FORMAT) / (u - LUMINANCE_FORMAT), 0, 1),
    x = (n, r, i, a, o) => {
      if (i - n < 0.012 || a - r < 0.012) return;
      let s = b(r),
        c = b(a);
      e.quad(
        FORMAT_1001.p(n, r, o),
        FORMAT_1001.p(i, r, o),
        FORMAT_1001.p(i, a, o),
        FORMAT_1001.p(n, a, o),
        n / 2.7,
        (r - LUMINANCE_FORMAT) / 3,
        i / 2.7,
        (a - LUMINANCE_FORMAT) / 3,
        s,
        s,
        c,
        c,
      );
    },
    S = -1;
  s === `church`
    ? (S = -1)
    : r === `front`
      ? (S = clamp(Math.round((FORMAT_1013 - 1) * (0.2 + 0.6 * o())), 0, FORMAT_1013 - 1))
      : r === `yard` && o() < 0.45 && (S = Math.floor(o() * FORMAT_1013));
  let C = r === `front` && n.balcony && h >= 2 ? (FORMAT_1013 >= 3 ? Math.floor(FORMAT_1013 / 2) : S) : -1,
    w = [];
  for (let e = 0; e < h; e++) {
    let u = LUMINANCE_FORMAT + e * c,
      d = [];
    for (let h = 0; h < FORMAT_1013; h++) {
      let FORMAT_1016 = (h + 0.5) * m,
        b = o(),
        x = o(),
        w = o(),
        T = null,
        E = Math.min(v.w, m - 0.75);
      if (s === `church`) {
        if (!i)
          T = {
            t: `lancet`,
            s0: FORMAT_1016 - 0.42,
            s1: FORMAT_1016 + 0.42,
            y0: LUMINANCE_FORMAT + 1.7,
            y1: Math.min(LUMINANCE_FORMAT + 5.4, y - 0.5),
            lit: !0,
            r: w,
          };
        else if (h === Math.floor(FORMAT_1013 / 2)) {
          let e = r !== `party`,
            t = e ? churchDoorMetrics.door : churchDoorMetrics.arch;
          T = {
            t: `portal`,
            s0: f / 2 - t,
            s1: f / 2 + t,
            y0: n.y0,
            y1: LUMINANCE_FORMAT + (e ? churchDoorMetrics.doorH : churchDoorMetrics.archH),
            lit: !1,
            r: w,
            deep: e ? churchDoorMetrics.wall : 0,
          };
        }
      } else if (r === `party`)
        e > 0 &&
          b < 0.08 &&
          E > 0.5 &&
          (T = {
            t: `win`,
            s0: FORMAT_1016 - 0.34,
            s1: FORMAT_1016 + 0.34,
            y0: u + 1.3,
            y1: u + 2.15,
            lit: x < a.lit,
            r: w,
            plain: !0,
          });
      else if (e === 0 && h === S) {
        let e = _ ? 1.1 : n.doorW,
          i = _ ? 2.5 : n.doorH,
          a = clamp(FORMAT_1001.ground(FORMAT_1016, 0.25) + 0.04, LUMINANCE_FORMAT, LUMINANCE_FORMAT + 0.45);
        T = {
          t: _ ? `shopdoor` : `door`,
          s0: FORMAT_1016 - e / 2,
          s1: FORMAT_1016 + e / 2,
          y0: a,
          y1: Math.min(a + i, LUMINANCE_FORMAT + c - 0.22),
          lit: x < 0.5,
          r: w,
          back: r !== `front`,
        };
      } else if (e === 0 && _)
        T = { t: `shop`, s0: h * m + 0.24, s1: (h + 1) * m - 0.24, y0: LUMINANCE_FORMAT + 0.55, y1: LUMINANCE_FORMAT + 2.5, lit: !0, r: w };
      else if (e === 1 && h === C && E > 0.6)
        T = {
          t: `french`,
          s0: FORMAT_1016 - E / 2,
          s1: FORMAT_1016 + E / 2,
          y0: u + 0.04,
          y1: u + 2.3,
          lit: x < a.lit + 0.2,
          r: w,
          shut: n.shutters,
        };
      else if (E > 0.5 && b < (r === `front` ? 0.95 : r === `street` ? (e === 0 ? 0.72 : 0.92) : 0.74)) {
        let e = u + v.sill + v.h;
        e > y - 0.42 && (e = y - 0.42),
          (T = {
            t: `win`,
            s0: FORMAT_1016 - E / 2,
            s1: FORMAT_1016 + E / 2,
            y0: u + v.sill,
            y1: e,
            lit: x < a.lit,
            r: w,
            shut: n.shutters && r !== `yard`,
            plain: r === `yard`,
          }),
          T.y1 - T.y0 < 0.5 && (T = null);
      }
      d.push(T);
    }
    w.push(d);
  }
  let T = [[n.y0, LUMINANCE_FORMAT + 0.5, 0, n.plinthCol, 0]];
  T.push([LUMINANCE_FORMAT + 0.5, h === 1 ? y : LUMINANCE_FORMAT + c, 0, n.groundCol, 0]);
  for (let e = 1; e < h; e++) T.push([LUMINANCE_FORMAT + e * c, e === h - 1 ? y : LUMINANCE_FORMAT + (e + 1) * c, e, n.upperCol, FORMAT_1001.jet]);
  for (let [r, a, o, s, c] of T) {
    for (let t = 0; t < FORMAT_1013; t++) {
      let n = w[o][t],
        i = t * m,
        l = i + m,
        u = n && n.lit ? 0.16 : 0;
      if ((e.color(s).data(blockKinds.WALL, FORMAT_1011, 0, u), !n || n.y1 <= r + 0.01 || n.y0 >= a - 0.01)) {
        x(i, r, l, a, c);
        continue;
      }
      let f = Math.max(n.y0, r),
        p = Math.min(n.y1, a);
      x(i, r, l, f, c),
        x(i, p, l, a, c),
        x(i, Math.max(r, f - 0.012), n.s0, Math.min(a, p + 0.012), c),
        x(n.s1, Math.max(r, f - 0.012), l, Math.min(a, p + 0.012), c);
    }
    if (o >= 1) {
      e.color(s).data(blockKinds.WALL, FORMAT_1011, 0, 0);
      for (let [s, d, p, m] of [
        [-FORMAT_1001.extA, 0, FORMAT_1001.extA, !0],
        [f, f + FORMAT_1001.extB, FORMAT_1001.extB, !1],
      ]) {
        if (p <= 0) continue;
        let f = i && o === h - 1 ? u : a,
          g = i && o === h - 1 ? u - n.pitch * p : a;
        e.quad(
          FORMAT_1001.p(s, r, c),
          FORMAT_1001.p(d, r, c),
          FORMAT_1001.p(d, m ? f : g, c),
          FORMAT_1001.p(s, m ? g : f, c),
          s / 2.7,
          (r - LUMINANCE_FORMAT) / 3,
          d / 2.7,
          (a - LUMINANCE_FORMAT) / 3,
        );
      }
    }
  }
  if (s === `town` || s === `stucco`) {
    e.color(n.plinthCol, 0.92).data(blockKinds.STONE, FORMAT_1011, 0, 0);
    for (let r = 0; r < FORMAT_1013; r++) {
      let i = w[0][r],
        a = r * m,
        o = a + m,
        s =
          i && i.y0 < LUMINANCE_FORMAT + 0.45
            ? [
                [a, i.s0 - 0.02],
                [i.s1 + 0.02, o],
              ]
            : [[a, o]];
      for (let [r, i] of s) i - r > 0.05 && drawWall(e, FORMAT_1001, r, i, n.y0, LUMINANCE_FORMAT + 0.46, 0, 0.05, !1, !1, !0);
    }
  }
  if (FORMAT_1001.jet > 0 && h > 1) {
    let n = LUMINANCE_FORMAT + c;
    for (let r = 0; r < FORMAT_1013; r++)
      e.color(fasciaColor).data(blockKinds.PLAIN, FORMAT_1011, 1.4, 0),
        drawWall(e, FORMAT_1001, r * m, (r + 1) * m, n - 0.2, n + 0.02, 0, FORMAT_1001.jet + 0.03, r === 0 || r === FORMAT_1013 - 1, !0, !1);
  }
  for (let r = 0; r < h; r++) {
    let i = r === 0 ? 0 : FORMAT_1001.jet;
    for (let a = 0; a < FORMAT_1013; a++) {
      let FORMAT_1006 = w[r][a];
      if (!FORMAT_1006) continue;
      let u = FORMAT_1006.lit ? 0.6 : 0;
      if (FORMAT_1006.t === `win` || FORMAT_1006.t === `french`) {
        let a = FORMAT_1006.plain ? 0.13 : 0.18;
        e.color(n.revealCol).data(blockKinds.WALL, FORMAT_1011, 0, u), drawWindowRecess(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i, a);
        let f = FORMAT_1006.shut && FORMAT_1006.r > 0.86 && !FORMAT_1006.lit;
        if (
          (drawSash(
            e,
            FORMAT_1001,
            FORMAT_1006.s0,
            FORMAT_1006.y0,
            FORMAT_1006.s1,
            FORMAT_1006.y1,
            i - a,
            FORMAT_1006.t === `french` ? 2 : FORMAT_1006.plain && FORMAT_1006.s1 - FORMAT_1006.s0 < 0.75 ? 4 : 0,
            FORMAT_1006.lit,
            FORMAT_1006.r,
            n.sashCol,
            FORMAT_1011,
          ),
          FORMAT_1006.t === `win` &&
            (e.color(n.sillCol).data(blockKinds.STONE, FORMAT_1011, 0, 0),
            drawWall(
              e,
              FORMAT_1001,
              FORMAT_1006.s0 - 0.08,
              FORMAT_1006.s1 + 0.08,
              FORMAT_1006.y0 - 0.1,
              FORMAT_1006.y0,
              i,
              i + (FORMAT_1006.plain ? 0.07 : 0.12),
              !FORMAT_1006.plain,
              !0,
              !0,
            )),
          n.casing &&
            !FORMAT_1006.plain &&
            (e.color(n.trimCol).data(blockKinds.STONE, FORMAT_1011 + 0.2, 0, 0),
            drawCasing(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i + 0.03, 0.13),
            s === `town` &&
              drawWall(e, FORMAT_1001, FORMAT_1006.s0 - 0.2, FORMAT_1006.s1 + 0.2, FORMAT_1006.y1 + 0.15, FORMAT_1006.y1 + 0.24, i, i + 0.1, !0, !0, !0)),
          n.lintel &&
            !FORMAT_1006.plain &&
            (e.color(fasciaColor).data(blockKinds.PLAIN, FORMAT_1011, 1.3, 0),
            drawFaceQuad(e, FORMAT_1001, FORMAT_1006.s0 - 0.16, FORMAT_1006.y1, FORMAT_1006.s1 + 0.16, FORMAT_1006.y1 + 0.17, i + 0.03)),
          FORMAT_1006.shut)
        ) {
          let r = () => 2.9 + FORMAT_1006.r * 0.18,
            a = (e) => (e < 0.12 ? 1.6 + e * 6 : r());
          drawShutters(
            e,
            FORMAT_1001,
            FORMAT_1006.s0,
            FORMAT_1006.y0,
            FORMAT_1006.s1,
            FORMAT_1006.y1,
            i,
            n.shutterType,
            n.shutterCol,
            FORMAT_1011 + FORMAT_1006.r,
            f ? 0.04 : a(FORMAT_1006.r),
            f ? 0.04 : a((FORMAT_1006.r * 7.3) % 1),
          );
        }
        FORMAT_1006.t === `french`
          ? drawBalcony(e, FORMAT_1001, n, FORMAT_1006.s0 - 0.62, FORMAT_1006.s1 + 0.62, LUMINANCE_FORMAT + r * c, i)
          : n.boxes &&
            r > 0 == h > 1 &&
            !FORMAT_1006.plain &&
            (FORMAT_1006.r * 13.7) % 1 < n.boxes &&
            drawFlowerBox(e, FORMAT_1001, n, FORMAT_1006, i, $o(flowerBoxColors, Math.floor(FORMAT_1006.r * 97)));
      } else if (FORMAT_1006.t === `portal`)
        FORMAT_1006.deep &&
          (e.color(n.trimCol).data(blockKinds.WALL, FORMAT_1011, 0, 0.35),
          drawWindowRecess(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i, FORMAT_1006.deep),
          e.color(n.trimCol).data(blockKinds.STONE, FORMAT_1011 + 0.2, 0, 0),
          drawCasing(e, FORMAT_1001, FORMAT_1006.s0, LUMINANCE_FORMAT, FORMAT_1006.s1, FORMAT_1006.y1, i + 0.05, 0.3),
          drawWall(e, FORMAT_1001, FORMAT_1006.s0 - 0.5, FORMAT_1006.s1 + 0.5, FORMAT_1006.y1 + 0.3, FORMAT_1006.y1 + 0.48, i, i + 0.3, !0, !0, !0));
      else if (FORMAT_1006.t === `lancet`)
        e.color(n.trimCol).data(blockKinds.WALL, FORMAT_1011, 0, 0.5),
          drawWindowRecess(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i, 0.3),
          drawSash(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i - 0.3, 3, !0, FORMAT_1006.r, n.trimCol, FORMAT_1011),
          e.color(n.trimCol).data(blockKinds.STONE, FORMAT_1011, 0, 0),
          drawWall(e, FORMAT_1001, FORMAT_1006.s0 - 0.1, FORMAT_1006.s1 + 0.1, FORMAT_1006.y0 - 0.16, FORMAT_1006.y0, i, i + 0.14, !0, !0, !0);
      else if (FORMAT_1006.t === `door`) {
        let r = 0.26;
        e.color(n.revealCol).data(blockKinds.WALL, FORMAT_1011, 0, 0), drawWindowRecess(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i, r);
        let a = n.fanlight && !FORMAT_1006.back ? 0.42 : 0;
        if (
          (drawDoor(
            e,
            FORMAT_1001.p(FORMAT_1006.s0, FORMAT_1006.y0, i - r),
            FORMAT_1001.p(FORMAT_1006.s1, FORMAT_1006.y0, i - r),
            FORMAT_1001.p(FORMAT_1006.s1, FORMAT_1006.y1 - a, i - r),
            FORMAT_1001.p(FORMAT_1006.s0, FORMAT_1006.y1 - a, i - r),
            FORMAT_1006.back ? 2 : n.doorType,
            n.doorCol,
            FORMAT_1011 + FORMAT_1006.r,
          ),
          a && drawSash(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y1 - a, FORMAT_1006.s1, FORMAT_1006.y1, i - r, 5, FORMAT_1006.lit, FORMAT_1006.r, n.sashCol, FORMAT_1011),
          e.color(n.sillCol, 0.9).data(blockKinds.STONE, FORMAT_1011 + 0.4, 0, 0),
          drawWall(e, FORMAT_1001, FORMAT_1006.s0 - 0.22, FORMAT_1006.s1 + 0.22, n.y0, FORMAT_1006.y0 + 0.01, -0.26, FORMAT_1006.back ? 0.3 : 0.44, !0, !1, !0),
          !FORMAT_1006.back &&
            (n.casing || s === `stucco`
              ? (e.color(n.trimCol).data(blockKinds.STONE, FORMAT_1011 + 0.2, 0, 0),
                drawCasing(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i + 0.035, 0.17),
                s === `town` &&
                  drawWall(e, FORMAT_1001, FORMAT_1006.s0 - 0.34, FORMAT_1006.s1 + 0.34, FORMAT_1006.y1 + 0.2, FORMAT_1006.y1 + 0.33, i, i + 0.24, !0, !0, !0))
              : (e.color(fasciaColor).data(blockKinds.PLAIN, FORMAT_1011, 1.3, 0),
                drawFaceQuad(e, FORMAT_1001, FORMAT_1006.s0 - 0.18, FORMAT_1006.y1, FORMAT_1006.s1 + 0.18, FORMAT_1006.y1 + 0.19, i + 0.03)),
            n.pots > FORMAT_1006.r))
        ) {
          let r = FORMAT_1006.s0 - 0.45 > 0.3 ? FORMAT_1006.s0 - 0.45 : FORMAT_1006.s1 + 0.45;
          drawPottedPlant(e, FORMAT_1001, n, r, FORMAT_1001.ground(r, 0.25), scaleColorVec(potColor, 0.8 + FORMAT_1006.r * 0.6));
        }
      } else
        FORMAT_1006.t === `shop`
          ? (e.color(n.signCol).data(blockKinds.PLAIN, FORMAT_1011, 1.4, 0),
            drawWindowRecess(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i, 0.16),
            drawSash(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i - 0.16, 1, !0, FORMAT_1006.r, n.signCol, FORMAT_1011),
            e.color(n.sillCol).data(blockKinds.STONE, FORMAT_1011, 0, 0),
            drawWall(e, FORMAT_1001, FORMAT_1006.s0 - 0.06, FORMAT_1006.s1 + 0.06, FORMAT_1006.y0 - 0.08, FORMAT_1006.y0, i, i + 0.1, !0, !0, !0))
          : FORMAT_1006.t === `shopdoor` &&
            (e.color(n.signCol).data(blockKinds.PLAIN, FORMAT_1011, 1.4, 0),
            drawWindowRecess(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i, 0.6),
            drawSash(e, FORMAT_1001, FORMAT_1006.s0, FORMAT_1006.y0, FORMAT_1006.s1, FORMAT_1006.y1, i - 0.6, 2, !0, FORMAT_1006.r, n.signCol, FORMAT_1011),
            e.color(n.sillCol, 0.9).data(blockKinds.STONE, FORMAT_1011 + 0.4, 0, 0),
            drawWall(e, FORMAT_1001, FORMAT_1006.s0 - 0.1, FORMAT_1006.s1 + 0.1, n.y0, FORMAT_1006.y0 + 0.01, -0.6, 0.3, !0, !1, !0));
    }
  }
  if (s === `town` && (r === `front` || r === `street`)) {
    e.color(n.trimCol).data(blockKinds.STONE, FORMAT_1011 + 0.1, 0, 0);
    for (let r = 0; r < FORMAT_1013; r++) {
      let i = r * m,
        a = i + m;
      for (let n = 1; n < h; n++)
        (w[n][r] && w[n][r].t === `french`) ||
          drawWall(e, FORMAT_1001, i, a, LUMINANCE_FORMAT + n * c - 0.1, LUMINANCE_FORMAT + n * c + 0.06, 0, 0.08, !1, !0, !0);
      drawWall(e, FORMAT_1001, i, a, n.ySoffit - 0.3, n.ySoffit, 0, 0.13, !1, !0, !1);
    }
    for (let [r, i] of [
      [0, 0.42],
      [f - 0.42, f],
    ])
      drawWall(e, FORMAT_1001, r, i, LUMINANCE_FORMAT + 0.46, n.ySoffit - 0.3, 0, 0.05, !0, !1, !1);
  }
  if (s === `timber` && h > 1 && r !== `party`) {
    let n = FORMAT_1001.jet + 0.035,
      r = LUMINANCE_FORMAT + c + 0.02;
    e.color(fasciaColor).data(blockKinds.PLAIN, FORMAT_1011 + 0.5, 1.5, 0);
    for (let i = 0; i <= FORMAT_1013; i++) {
      let a = clamp(i * m, 0.09, f - 0.09);
      drawFaceQuad(e, FORMAT_1001, a - 0.09, r, a + 0.09, y, n);
    }
    for (let r = 1; r < h; r++) {
      let i = LUMINANCE_FORMAT + r * c;
      for (let a = 0; a < FORMAT_1013; a++) {
        let o = a * m,
          s = o + m,
          l = w[r][a];
        if (
          (drawFaceQuad(e, FORMAT_1001, o, i + 0.02, s, i + 0.2, n),
          r === h - 1 && drawFaceQuad(e, FORMAT_1001, o, y - 0.17, s, y, n),
          l && l.t === `win`)
        )
          drawFaceQuad(e, FORMAT_1001, o, l.y0 - 0.15, s, l.y0, n),
            drawFaceQuad(e, FORMAT_1001, l.s0 - 0.11, l.y0, l.s0, l.y1 + 0.1, n),
            drawFaceQuad(e, FORMAT_1001, l.s1, l.y0, l.s1 + 0.11, l.y1 + 0.1, n),
            drawFaceQuad(e, FORMAT_1001, l.s0 - 0.11, l.y1, l.s1 + 0.11, l.y1 + 0.11, n);
        else if (!l) {
          let r = a % 2 == 0,
            l = i + 0.2,
            u = Math.min(i + c, y) - 0.17;
          e.quad(
            FORMAT_1001.p(r ? o + 0.09 : s - 0.09, l, n),
            FORMAT_1001.p(r ? o + 0.27 : s - 0.27, l, n),
            FORMAT_1001.p(r ? s - 0.09 : o + 0.09, u, n),
            FORMAT_1001.p(r ? s - 0.27 : o + 0.27, u, n),
            0,
            0,
            0.18,
            u - l,
          );
        }
      }
    }
  }
  if ((_ && drawSign(e, FORMAT_1001, n, FORMAT_1013, m, w[0], S), s === `church` && !i)) {
    e.color(n.trimCol).data(blockKinds.STONE, FORMAT_1011 + 0.3, 0, 0);
    for (let r = 0; r <= FORMAT_1013; r++) {
      let i = clamp(r * m, 0.3, f - 0.3);
      drawWall(e, FORMAT_1001, i - 0.3, i + 0.3, n.y0, LUMINANCE_FORMAT + 3.4, 0, 0.75, !0, !1, !1),
        e.quad(
          FORMAT_1001.p(i - 0.3, LUMINANCE_FORMAT + 3.4, 0.75),
          FORMAT_1001.p(i + 0.3, LUMINANCE_FORMAT + 3.4, 0.75),
          FORMAT_1001.p(i + 0.3, LUMINANCE_FORMAT + 4.3, 0.4),
          FORMAT_1001.p(i - 0.3, LUMINANCE_FORMAT + 4.3, 0.4),
          0,
          0,
          0.6,
          1,
        ),
        drawWall(e, FORMAT_1001, i - 0.3, i + 0.3, LUMINANCE_FORMAT + 3.4, LUMINANCE_FORMAT + 5.3, 0, 0.4, !0, !1, !1),
        e.quad(
          FORMAT_1001.p(i - 0.3, LUMINANCE_FORMAT + 5.3, 0.4),
          FORMAT_1001.p(i + 0.3, LUMINANCE_FORMAT + 5.3, 0.4),
          FORMAT_1001.p(i + 0.3, LUMINANCE_FORMAT + 6, 0),
          FORMAT_1001.p(i - 0.3, LUMINANCE_FORMAT + 6, 0),
          0,
          0,
          0.6,
          0.8,
        );
    }
  }
  if (i) {
    let i = h > 1 ? FORMAT_1001.jet : 0,
      c = u + n.rise,
      g = (e) => c - n.pitch * Math.abs(e - f / 2),
      _ = [];
    for (let e = 0; e <= FORMAT_1013; e++) _.push(e * m);
    FORMAT_1013 % 2 && _.push(f / 2), _.sort((e, t) => e - t), e.color(n.upperCol).data(blockKinds.WALL, FORMAT_1011, 0, 0);
    for (let n = 0; n < _.length - 1; n++) {
      let r = _[n],
        a = _[n + 1],
        o = FORMAT_1001.p(r, u, i),
        s = FORMAT_1001.p(a, u, i),
        c = FORMAT_1001.p(a, g(a), i),
        d = FORMAT_1001.p(r, g(r), i),
        f = (e) => (e - LUMINANCE_FORMAT) / 3;
      g(a) - u > 0.01 && e.tri(o, s, c, r / 2.7, f(u), a / 2.7, f(u), a / 2.7, f(g(a)), 1, 1, 1.08),
        g(r) - u > 0.01 && e.tri(o, c, d, r / 2.7, f(u), a / 2.7, f(g(a)), r / 2.7, f(g(r)), 1, 1.08, 1.08);
    }
    if (r !== `party` && n.rise > 2.3 && f > 5 && s !== `church` && s !== `shed`) {
      let r = u + n.rise * 0.36,
        c = o() < a.lit * 0.6,
        l = o();
      e.color(n.casing ? n.trimCol : n.sillCol).data(blockKinds.STONE, FORMAT_1011, 0, 0),
        drawFaceQuad(e, FORMAT_1001, f / 2 - 0.42, r - 0.5, f / 2 + 0.42, r + 0.5, i + 0.03),
        drawSash(
          e,
          FORMAT_1001,
          f / 2 - 0.32,
          r - 0.4,
          f / 2 + 0.32,
          r + 0.4,
          i + 0.05,
          s === `town` ? 6 : 4,
          c,
          l,
          n.sashCol,
          FORMAT_1011,
        );
    }
    if (
      (s === `church` &&
        r !== `party` &&
        (e.color(n.trimCol).data(blockKinds.STONE, FORMAT_1011, 0, 0),
        drawFaceQuad(e, FORMAT_1001, f / 2 - 1.25, u - 1.9, f / 2 + 1.25, u + 0.6, 0.05),
        drawSash(e, FORMAT_1001, f / 2 - 1.1, u - 1.75, f / 2 + 1.1, u + 0.45, 0.08, 6, !0, 0.37, n.trimCol, FORMAT_1011)),
      s === `timber` && r !== `party`)
    ) {
      e.color(fasciaColor).data(blockKinds.PLAIN, FORMAT_1011 + 0.5, 1.5, 0);
      let r = i + 0.035;
      drawFaceQuad(e, FORMAT_1001, f / 2 - 0.09, u, f / 2 + 0.09, c - 0.25, r);
      for (let n of [-1, 1]) {
        let i = f / 2 + n * (f / 2 - 0.02),
          a = f / 2 + n * 0.1;
        e.quad(
          FORMAT_1001.p(i, g(i) - 0.02, r),
          FORMAT_1001.p(i, g(i) - 0.24, r),
          FORMAT_1001.p(a, g(a) - 0.24, r),
          FORMAT_1001.p(a, g(a) - 0.02, r),
          0,
          0,
          0.2,
          f / 2,
        );
      }
      let a = u + n.rise * 0.52,
        o = (c - a) / n.pitch;
      drawFaceQuad(e, FORMAT_1001, f / 2 - o, a - 0.09, f / 2 + o, a + 0.09, r);
    }
  }
  return FORMAT_1013;
}

function drawSign(e, t, n, r, i, a, o) {
  let { h: s, yb: c, seed: l } = n,
    u = t.len;
  e.color(n.signCol).data(blockKinds.PLAIN, l, 1.4, 0);
  for (let n = 0; n < r; n++)
    drawWall(e, t, n * i, (n + 1) * i, c + 2.62, c + 3.05, 0, 0.1, n === 0 || n === r - 1, !0, !0);
  let d = 5 + Math.floor(n.rnd() * 5),
    f = 0.17,
    p = d * f + (d - 1) * 0.07;
  e.rgb(1, 0.78, 0.36).data(blockKinds.GLOW, 0, 1.15, 0);
  for (let n = 0; n < d; n++) {
    let r = u / 2 - p / 2 + n * 0.24000000000000002,
      i = 0.2 + ((n * 7 + d) % 3) * 0.02;
    e.quad(
      t.p(r, c + 2.74, 0.105),
      t.p(r + f * (0.6 + ((n * 5) % 4) * 0.12), c + 2.74, 0.105),
      t.p(r + f * (0.6 + ((n * 5) % 4) * 0.12), c + 2.74 + i, 0.105),
      t.p(r, c + 2.74 + i, 0.105),
      0,
      0,
      1,
      1,
    );
  }
  e.color(n.signCol, 1.25).data(blockKinds.PLAIN, l + 0.2, 1.4, 0);
  for (let a = 0; a <= r; a++) {
    let r = clamp(a * i, 0.12, u - 0.12);
    drawWall(e, t, r - 0.12, r + 0.12, n.y0, c + 2.62, 0, 0.06, !0, !1, !1);
  }
  if (n.awning) {
    let n = $o(Zo, s.wall + s.roof),
      a = c + 2.6,
      o = c + 2.16,
      d = 1.4;
    e.color(n).data(blockKinds.CLOTH, l, 0, 0);
    for (let n = 0; n < r; n++) {
      let r = Math.max(0.15, n * i),
        s = Math.min(u - 0.15, (n + 1) * i);
      e.quad(t.p(r, o, d), t.p(s, o, d), t.p(s, a, 0.11), t.p(r, a, 0.11), r, 0, s, 1.5),
        e.quad(
          t.p(r, o - 0.24, d),
          t.p(s, o - 0.24, d),
          t.p(s, o, d),
          t.p(r, o, d),
          r,
          0,
          s,
          0.24,
          0.8,
          0.8,
          0.95,
          0.95,
        );
    }
    for (let n of [0.15, u - 0.15])
      e.tri(t.p(n, o, d), t.p(n, a, 0.11), t.p(n, o, 0.11), 0, 0, 0, 1.5, 1.2, 0, 0.8, 0.9, 0.8);
  }
  {
    let i = o < r / 2 ? u - 0.5 : 0.5,
      a = c + n.sh + 1.25;
    e.color(worldColors.iron).data(blockKinds.PLAIN, 0.3, 1, 0),
      drawRailX(e, t, i, 0, 0.95, a, 0.045),
      e.color($o(signColors, s.roof + 1), 1.6).data(blockKinds.PLAIN, l + 0.7, 1.2, 0),
      e.quad(
        t.p(i, a - 0.72, 0.24),
        t.p(i, a - 0.72, 0.9),
        t.p(i, a - 0.1, 0.9),
        t.p(i, a - 0.1, 0.24),
        0,
        0,
        0.66,
        0.62,
      ),
      e.rgb(1, 0.8, 0.4).data(blockKinds.GLOW, 0, 0.75, 0);
    for (let n of [-0.012, 0.012])
      e.quad(
        t.p(i + n, a - 0.52, 0.42),
        t.p(i + n, a - 0.52, 0.72),
        t.p(i + n, a - 0.3, 0.72),
        t.p(i + n, a - 0.3, 0.42),
        0,
        0,
        1,
        1,
      );
  }
}

function buildHouseMesh(e, t, n) {
  // 水墨房屋已在基线通道一次画完；跳过原作近景立面，否则红瓦/烟囱/雨篷会叠上来。
  if (buildManagedNearHouse(t)) return;
  let r = n.home,
    i = t.style,
    a = createRng(hashInt3(Math.floor(t.seed * 1e6), t.roof, 9001)),
    o = t.church ? worldColors.stone : $o(r ? qo : Yo, t.wall),
    s = t.church ? worldColors.churchRoof : $o(r ? Jo : Xo, t.roof),
    { x0: c, x1: l, z0: u, z1: d } = t,
    f = t.baseY,
    p = f + t.eave,
    m = Math.min(heightAt(c, u), heightAt(l, u), heightAt(c, d), heightAt(l, d), f) - 0.6,
    h = (t.ridge === `x` ? d - u : l - c) / 2,
    g = t.rise / h,
    _ = t.roofType === `hip`,
    v = t.shed ? 0.2 : 0.38,
    y = a(),
    b = a(),
    x = a(),
    S = a(),
    C = lerpColor(o, casingColor, 0.72),
    RGBA_FORMAT = {
      h: t,
      blk: n,
      rnd: a,
      style: i,
      seed: t.seed,
      yb: f,
      ye: p,
      y0: m,
      half: h,
      pitch: g,
      ov: v,
      rise: t.rise,
      sh: t.eave / t.stories,
      roofCol: s,
      hipRun: 0,
      ySoffit: p - g * v - 0.17,
      groundCol: o,
      upperCol: o,
      plinthCol: lerpColor(scaleColorVec(o, 0.62), casingColor, 0.3),
      revealCol: scaleColorVec(o, 0.82),
      trimCol: C,
      sillCol: lerpColor(o, casingColor, 0.6),
      fasciaCol: y < 0.5 ? fasciaColor : lerpColor(fasciaColor, o, 0.35),
      sashCol: $o(sashColors, Math.floor(b * 60)),
      shutterCol: $o(shutterColors, Math.floor(x * 90) + (r ? 0 : 3)),
      doorCol: $o(doorColors, Math.floor(S * 70)),
      signCol: $o(signColors, t.wall),
      shutters: !1,
      shutterType: 0,
      casing: !1,
      lintel: !1,
      fanlight: !1,
      balcony: !1,
      boxes: 0,
      pots: 0,
      awning: y < 0.78,
      doorW: 1.05,
      doorH: 2.15,
      doorType: 1,
      win: { w: 0.95, h: 1.4, sill: 0.9 },
    };
  if (_) {
    let e = Math.min(l - c, d - u) / 2 + v;
    RGBA_FORMAT.hipRun = Math.min(t.rise / g + v, e);
  }
  i === `cottage`
    ? ((RGBA_FORMAT.win = { w: 0.82, h: 1.05, sill: 1 }),
      (RGBA_FORMAT.shutters = b < 0.6),
      (RGBA_FORMAT.shutterType = 2),
      (RGBA_FORMAT.lintel = x < 0.6),
      (RGBA_FORMAT.doorType = 2),
      (RGBA_FORMAT.doorW = 0.98),
      (RGBA_FORMAT.doorH = 2.02),
      (RGBA_FORMAT.boxes = S < 0.4 ? 0.5 : 0),
      (RGBA_FORMAT.pots = 0.45),
      (RGBA_FORMAT.sashCol = $o(sashColors, 2 + Math.floor(b * 3))))
    : i === `stucco`
      ? ((RGBA_FORMAT.win = { w: 0.95, h: 1.42, sill: 0.9 }),
        (RGBA_FORMAT.shutters = b < 0.88),
        (RGBA_FORMAT.casing = x < 0.4),
        (RGBA_FORMAT.trimCol = S < 0.5 ? lerpColor(o, trimColor, 0.7) : C),
        (RGBA_FORMAT.boxes = S < 0.3 ? 0.45 : 0),
        (RGBA_FORMAT.pots = 0.4),
        (RGBA_FORMAT.balcony = y > 0.85))
      : i === `town`
        ? ((RGBA_FORMAT.win = { w: 1.05, h: 1.72, sill: 0.72 }),
          (RGBA_FORMAT.shutters = b < 0.5),
          (RGBA_FORMAT.casing = !0),
          (RGBA_FORMAT.fanlight = !0),
          (RGBA_FORMAT.doorW = 1.15),
          (RGBA_FORMAT.doorH = 2.62),
          (RGBA_FORMAT.balcony = x < 0.55),
          (RGBA_FORMAT.groundCol = lerpColor(o, casingColor, 0.45)),
          (RGBA_FORMAT.pots = 0.25),
          (RGBA_FORMAT.fasciaCol = C))
        : i === `timber`
          ? ((RGBA_FORMAT.win = { w: 0.9, h: 1.12, sill: 0.98 }),
            (RGBA_FORMAT.groundCol = lerpColor(scaleColorVec(o, 0.8), casingColor, 0.55)),
            (RGBA_FORMAT.upperCol = lerpColor(o, trimColor, 0.62)),
            (RGBA_FORMAT.revealCol = fasciaColor),
            (RGBA_FORMAT.doorType = 2),
            (RGBA_FORMAT.shutters = b < 0.25),
            (RGBA_FORMAT.shutterType = 2),
            (RGBA_FORMAT.fasciaCol = fasciaColor),
            (RGBA_FORMAT.boxes = S < 0.5 ? 0.5 : 0),
            (RGBA_FORMAT.pots = 0.3))
          : i === `shed`
            ? ((RGBA_FORMAT.win = { w: 0.6, h: 0.6, sill: 1.2 }),
              (RGBA_FORMAT.doorType = 2),
              (RGBA_FORMAT.doorH = 1.95),
              (RGBA_FORMAT.fasciaCol = fasciaColor))
            : i === `church` &&
              ((RGBA_FORMAT.trimCol = scaleColorVec(worldColors.stone, 1.12)),
              (RGBA_FORMAT.fasciaCol = scaleColorVec(worldColors.stone, 0.8)),
              (RGBA_FORMAT.plinthCol = scaleColorVec(worldColors.stone, 0.7)));
  let T = (n.kind !== `town` && n.kind !== `plaza`) || i === `shed` || i === `church`,
    E = {
      S: Math.abs(d - n.z1) < 0.6,
      N: Math.abs(u - n.z0) < 0.6,
      E: Math.abs(l - n.x1) < 0.6,
      W: Math.abs(c - n.x0) < 0.6,
    },
    D = {};
  for (let n of faceOrder) D[n] = faceFrame(e, ...faceEdges(t, n));
  let O = (e) => !_ && (t.ridge === `x` ? e === `E` || e === `W` : e === `N` || e === `S`);
  if (i === `timber` && t.stories > 1) {
    let e = faceOrder.indexOf(t.face);
    (D[t.face].jet = 0.27), (D[faceOrder[(e + 3) % 4]].extB = 0.27), (D[faceOrder[(e + 1) % 4]].extA = 0.27);
  }
  let k = {};
  for (let n of faceOrder) {
    let r =
      n === t.face
        ? `front`
        : i === `church`
          ? n === `W`
            ? `party`
            : `yard`
          : E[n]
            ? `street`
            : n === oppositeFace[t.face] || T
              ? `yard`
              : `party`;
    k[n] = drawFacade(e, D[n], RGBA_FORMAT, r, O(n));
  }
  let A = e.p((c + l) / 2, p + t.rise, (u + d) / 2);
  e.lampFor(e.px(A), p + 1, e.pz(A));
  let j = _ ? faceOrder : t.ridge === `x` ? [`S`, `N`] : [`E`, `W`];
  for (let t of j) drawRoof(e, D[t], RGBA_FORMAT, k[t], _);
  if ((_ || drawFascia(e, D[j[0]], RGBA_FORMAT, k[j[0]]), i === `church`)) {
    let n = (u + d) / 2,
      r = p - 0.25,
      i = p + t.rise - 0.35,
      a = e.p((c + l) / 2, p, n);
    e.lampFor(e.px(a), f + 4, e.pz(a)), e.color(hexToLinearRGB2(1715306)).data(blockKinds.STONE, 2.4, 0, 0);
    let o = Math.max(2, Math.round((l - c) / 3));
    for (let t = 0; t < o; t++) {
      let a = c + ((l - c) * t) / o,
        s = c + ((l - c) * (t + 1)) / o;
      e.quad(e.p(a, r, d - 0.1), e.p(s, r, d - 0.1), e.p(s, i, n), e.p(a, i, n), a, 0, s, 6),
        e.quad(e.p(s, r, u + 0.1), e.p(a, r, u + 0.1), e.p(a, i, n), e.p(s, i, n), a, 0, s, 6);
    }
  }
  if (!t.shed && !t.church && t.rise > 2.6)
    for (let n of j) {
      if (!(n === t.face || E[n]) && a() > 0.3) continue;
      let r = i === `town` ? 0.75 : i === `cottage` ? 0.25 : 0.45;
      if (a() > r) continue;
      let o = D[n],
        s = o.len > 9.5 ? 2 : 1,
        c = _ ? RGBA_FORMAT.hipRun : 1.2;
      for (let n = 0; n < s; n++) {
        let r = o.len * ((n + 0.5) / s);
        r < c + 0.6 || r > o.len - c - 0.6 || drawDormer(e, o, RGBA_FORMAT, r, a() < t.lit, a());
      }
    }
  if (t.chimney) {
    let n = chimneyPosition(t);
    e.color(i === `town` ? RGBA_FORMAT.trimCol : worldColors.chimney).data(blockKinds.STONE, t.seed, 0, 0),
      e.box(n.x - 0.36, n.x + 0.36, n.z - 0.36, n.z + 0.36, n.base, n.top - 0.16, !1),
      e.color(worldColors.chimney, 1.25),
      e.box(n.x - 0.46, n.x + 0.46, n.z - 0.46, n.z + 0.46, n.top - 0.16, n.top),
      e.color(leafColor).data(blockKinds.PLAIN, t.seed, 1.1, 0);
    for (let t of x < 0.4 ? [0] : [-0.17, 0.17])
      e.box(n.x + t - 0.1, n.x + t + 0.1, n.z - 0.1, n.z + 0.1, n.top, n.top + 0.36);
  }
}

function buildChurch(e, t) {
  let n = t.church;
  if (!n) return;
  let r = n.tower,
    i = n.baseY,
    a = i - 0.8,
    o = i + n.towerH,
    s = o + n.spireH,
    c = 0.613,
    l = worldColors.stone,
    u = scaleColorVec(worldColors.stone, 1.14),
    d = { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1 },
    f = (r.x0 + r.x1) / 2,
    p = (r.z0 + r.z1) / 2,
    m = o - 3.3,
    h = o - 0.9;
  for (let t of faceOrder) {
    let s = faceFrame(e, ...faceEdges(d, t)),
      f = s.len,
      p = s.p(f / 2, i + 3, 0.5);
    e.lampFor(e.px(p), i + 3, e.pz(p));
    let g = (e) => 0.74 + 0.26 * clamp((e - i) / n.towerH, 0, 1),
      _ = (t, n, r, a) =>
        e.quad(
          s.p(t, n, 0),
          s.p(r, n, 0),
          s.p(r, a, 0),
          s.p(t, a, 0),
          t / 2.7,
          (n - i) / 3,
          r / 2.7,
          (a - i) / 3,
          g(n),
          g(n),
          g(a),
          g(a),
        ),
      v = f / 2 - 0.55,
      y = f / 2 + 0.55,
      b = f / 2 - 0.22,
      x = f / 2 + 0.22,
      S = i + n.towerH * 0.36,
      C = S + 1.5,
      w = t === `E` || t === `W`,
      T = i + churchDoorMetrics.archH,
      E = f / 2 - churchDoorMetrics.arch,
      D = f / 2 + churchDoorMetrics.arch;
    e.color(l).data(blockKinds.WALL, c, 0, 0),
      w ? (_(0, a, E, S), _(D, a, f, S), _(E, T, D, S)) : _(0, a, f, S),
      _(0, S, b, C),
      _(x, S, f, C),
      _(0, C, f, m),
      _(0, m, v, h),
      _(y, m, f, h),
      _(0, h, f, o),
      e.color(scaleColorVec(l, 0.8)).data(blockKinds.WALL, c, 0, 0.5),
      drawWindowRecess(e, s, v, m, y, h, 0, 0.45),
      drawSash(e, s, v, m, y, h, -0.45, 3, !0, 0.21 + faceOrder.indexOf(t) * 0.17, u, c),
      e.color(scaleColorVec(l, 0.8)).data(blockKinds.WALL, c, 0, 0),
      drawWindowRecess(e, s, b, S, x, C, 0, 0.4),
      drawSash(e, s, b, S, x, C, -0.4, 4, t === `S`, 0.5, scaleColorVec(l, 0.5), c),
      e.color(u).data(blockKinds.STONE, 0.813, 0, 0);
    for (let t of w ? [m - 0.35] : [i + n.towerH * 0.3, m - 0.35])
      drawWall(e, s, 0, f, t - 0.1, t + 0.1, 0, 0.12, !1, !0, !0);
    if (w && (drawWall(e, s, E - 0.2, D + 0.2, T, T + 0.22, 0, 0.14, !0, !0, !0), t === `E`)) {
      let t = r.x1 - r.x0;
      e.color(scaleColorVec(l, 0.9)).data(blockKinds.WALL, c, 0, 0.5),
        e.quad(s.p(E, a, 0), s.p(E, a, -t), s.p(E, T, -t), s.p(E, T, 0), 0, 0, t / 2.7, 1.2),
        e.quad(s.p(D, a, -t), s.p(D, a, 0), s.p(D, T, 0), s.p(D, T, -t), 0, 0, t / 2.7, 1.2),
        e.quad(s.p(E, T, 0), s.p(E, T, -t), s.p(D, T, -t), s.p(D, T, 0), 0, 0, 1, t / 3, 0.7, 0.7, 0.7, 0.7);
    }
    drawWall(e, s, -0.16, f + 0.16, o - 0.28, o + 0.02, 0, 0.2, !1, !0, !0),
      drawWall(e, s, v - 0.14, y + 0.14, m - 0.14, m, 0, 0.16, !0, !0, !0);
    for (let [t, r] of [
      [-0.02, 0.5],
      [f - 0.5, f + 0.02],
    ])
      drawWall(e, s, t, r, a, i + n.towerH * 0.3, 0, 0.42, !0, !1, !1),
        e.quad(
          s.p(t, i + n.towerH * 0.3, 0.42),
          s.p(r, i + n.towerH * 0.3, 0.42),
          s.p(r, i + n.towerH * 0.3 + 0.8, 0.2),
          s.p(t, i + n.towerH * 0.3 + 0.8, 0.2),
          0,
          0,
          0.5,
          0.8,
        ),
        drawWall(e, s, t, r, i + n.towerH * 0.3, m - 0.35, 0, 0.2, !0, !1, !1);
    t === `S` &&
      (e.color(u).data(blockKinds.STONE, c, 0, 0),
      drawFaceQuad(e, s, f / 2 - 0.8, m - 2.5, f / 2 + 0.8, m - 0.9, 0.05),
      drawSash(e, s, f / 2 - 0.68, m - 2.38, f / 2 + 0.68, m - 1.02, 0.08, 6, !0, 0.99, [0.9, 0.85, 0.7], c));
  }
  let g = 0.3,
    _ = (r.x1 - r.x0) / 2 + g,
    v = Math.hypot(n.spireH, _),
    y = e.p(f, s, p);
  e.color(worldColors.spire).data(blockKinds.ROOF, 0.2, v, 0).noLamp();
  let b = [];
  for (let e = 0; e < 8; e++) {
    let t = (e + 0.5) * (Math.PI / 4),
      n = Math.cos(t),
      r = Math.sin(t),
      i = 1 / Math.max(Math.abs(n), Math.abs(r));
    b.push([f + n * _ * i, p + r * _ * i]);
  }
  for (let t = 0; t < 8; t++) {
    let [n, r] = b[t],
      [i, a] = b[(t + 1) % 8];
    e.tri(e.p(i, o, a), e.p(n, o, r), y, 0, v, 2, v, 1, 0);
  }
  if (
    (e.quad(
      e.p(r.x0 - g, o, r.z1 + g),
      e.p(r.x1 + g, o, r.z1 + g),
      e.p(r.x1 + g, o, r.z0 - g),
      e.p(r.x0 - g, o, r.z0 - g),
      0,
      0,
      4.8,
      4.8,
    ),
    t.i !== 0 || t.j !== -1)
  ) {
    e.color(scaleColorVec(worldColors.spire, 1.3));
    for (let [t, n] of [
      [r.x0, r.z0],
      [r.x1, r.z0],
      [r.x0, r.z1],
      [r.x1, r.z1],
    ]) {
      let r = e.p(t - 0.3, o, n + 0.3),
        i = e.p(t + 0.3, o, n + 0.3),
        a = e.p(t + 0.3, o, n - 0.3),
        s = e.p(t - 0.3, o, n - 0.3),
        c = e.p(t, o + 2.1, n);
      e.tri(r, i, c, 0, 2, 0.6, 2, 0.3, 0),
        e.tri(i, a, c, 0, 2, 0.6, 2, 0.3, 0),
        e.tri(a, s, c, 0, 2, 0.6, 2, 0.3, 0),
        e.tri(s, r, c, 0, 2, 0.6, 2, 0.3, 0);
    }
    e.color(worldColors.iron).data(blockKinds.PLAIN, 0.3, 1, 0),
      e.box(f - 0.05, f + 0.05, p - 0.05, p + 0.05, s - 0.3, s + 1.3),
      e.box(f - 0.38, f + 0.38, p - 0.05, p + 0.05, s + 0.72, s + 0.84);
  }
}

var shaderDec = `vec3 dec(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }`;

var shaderSeenAt = `
uniform vec3 uEye;        // where it was painted from
uniform vec2 uCS;         // the cosine and sine of how far that view is tipped
uniform vec2 uTan;        // tan of half the canvas's width, and of half its height, from there
vec3 seenAt(vec3 P) {
  vec3 d = P - uEye;
  float f = max(d.y * uCS.y - d.z * uCS.x, 0.05);
  return vec3(0.5 + d.x / f / (2.0 * uTan.x), 0.5 + (d.y * uCS.x + d.z * uCS.y) / f / (2.0 * uTan.y), f);
}
`;

var shaderUnpost = `
uniform float uExposure;
uniform float uSaturation;
uniform float uContrast;
uniform float uHdrPeak;
vec3 acesC(vec3 x) { return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); }
vec3 acesD(vec3 x) { vec3 n = x * (2.51 * x + 0.03), d = x * (2.43 * x + 0.59) + 0.14; return ((5.02 * x + 0.03) * d - n * (4.86 * x + 0.59)) / (d * d); }
float acesInv(float y) {
  float a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y, c = -0.14 * y;
  return (-b + sqrt(max(b * b - 4.0 * a * c, 0.0))) / (2.0 * a);
}
vec3 unpost(vec3 y) {
  y = clamp(y, 0.0, 1.0);
  // the contrast (a curve on each of red, green and blue)
  float kc = uContrast * step(uHdrPeak, 1.0);
  vec3 x = y;
  for (int i = 0; i < 3; i++) {
    vec3 g = x + kc * (x * x * (3.0 - 2.0 * x) - x);
    x = clamp(x - (g - y) / (1.0 + kc * (6.0 * x * (1.0 - x) - 1.0)), 0.0, 1.0);
  }
  // the lift in colour (which leaves how light it is alone)
  float l = dot(x, vec3(0.2126, 0.7152, 0.0722));
  vec3 tm = max(vec3(0.0), vec3(l) + (x - l) / uSaturation);
  // the filmic curve: its strongest channel goes through the curve alone, and the others partly with it
  float mt = min(max(tm.r, max(tm.g, tm.b)), 1.02);
  float m = acesInv(mt);
  float s = mt / max(m, 1e-5);
  // (each of the others lies somewhere between nothing and the strongest: Newton's way, kept inside what is known)
  vec3 lo = vec3(0.0), hi = vec3(m), c = min(tm / max(s, 1e-4), vec3(m));
  for (int i = 0; i < 7; i++) {
    vec3 h = 0.45 * s * c + 0.55 * acesC(c);
    vec3 over = step(tm, h);
    hi = mix(hi, c, over); lo = mix(c, lo, over);
    vec3 cn = c - (h - tm) / (0.45 * s + 0.55 * acesD(c));
    c = mix(0.5 * (lo + hi), cn, step(lo, cn) * step(cn, hi));
  }
  return c / max(uExposure, 1e-4);
}
`;

function scanPaintUniforms(e, t, n) {
  let r = Math.tan(e.vfov / 2);
  return {
    uEye: { value: new Vector3(...e.pos) },
    uCS: { value: new Vector2(Math.cos(e.pitch), Math.sin(e.pitch)) },
    uTan: { value: new Vector2(r * t, r) },
    uExposure: n.uExposure,
    uSaturation: n.uSaturation,
    uContrast: n.uContrast,
    uHdrPeak: n.uHdrPeak,
  };
}

var scanPaintShader = `
uniform sampler2D tScan;      // the whole canvas
uniform sampler2D tPlate;     // its ground, with nothing standing on it, from its foot up to uVTop of its height
uniform float uVTop;
uniform vec4 uPick[8];        // stretches of the canvas to take colours from by lot: left, foot, how far across, how far up
uniform float uScanPx;        // how many of the scan's pixels the canvas is across
uniform vec4 uLoad;           // x: how much of the town's light falls on what is loaded (0: it is the canvas's colour, whatever the light); y: how much its strokes differ among themselves, beside the town's; z: how much longer a stroke on the ground is laid, the further off it lies (see gSlant); w: how bright
uniform vec4 uLoad2;          // x: how nearly the ground between strokes is the strokes' own colour; y: how much finer than a dab the canvas is read; z, w: a stroke's size, across and along, beside the town's
uniform vec4 uLoad3;          // x: up to what height of the canvas a dab is loaded from the place it lies (above that he saw the place too small, or it is not ground at all: by lot); y: how much of the lamps' light it takes all the same (street lamps, lit windows, the bicycle's own: so that light pools on it, as in the town); z: how much of the moon's light along its edges (which is a pale veil over anything dark); w: how broad a place, in metres, the colour of the ground between its strokes is taken from (a field: metres; a boat's rail: a hand's breadth)
uniform vec4 uLoad4;          // x: 1 — the colour of all that is round about, for a surface loaded by lot, is read no more broadly than its stretch of the canvas is across (tight: a narrow stretch, a pilaster or a table top, read as broadly as a field took in whatever stood beside it); y: how much of the town's gloss what is loaded keeps (sheen — 1: all of it, as the town's paint has it; less: a lit wall is to be its colour on the canvas, not the moon's on wet paint)
#ifdef RIVER
// A river with lamps reflected in it, some of which are ridden (the Rhône: rhone.js). Water that asks for it —
// green 3 — is loaded as the ground's plate is, until the round has a say: then, along each ridden reflection from
// where it may be ridden, a dab is gold where that reflection is alight (picked by lot off the canvas's own gold)
// and dark water where it is not (the plate with the reflections taken off).
uniform sampler2D tDark;      // the ground's plate without the lamps' reflections
uniform sampler2D tLit;       // along it how far out, down it which reflection: how much of that one is alight there
uniform vec4 uLane[RIVER];    // each ridden reflection: its bearing; how much wider it gets with every metre out; from how far out it is the round's; which stretch its gold is picked from
uniform vec4 uRiver;          // where they all run toward (x, z); half a ridden streak's breadth; how far out the strip of tLit reaches
uniform float uGame;          // 0: the river as he painted it; 1: as the round has it
uniform vec4 uFar;            // the heights of the canvas between which the water goes thin and far (x…y), and the heights of the deep water that stands in for it (z…w)
uniform float uSheen;         // how much of the moon's sheen a dab of it keeps (wet cobbles keep all of it; his river none to speak of)
#endif
#if defined(RIVER_POSE) || defined(POSE_LAY)
// The ground as he painted it, struck again in his own strokes: see poseLay.
uniform vec4 uDash;           // one of his strokes there (on a river, one of his gold dashes): how long and how deep its place is, in heights of the canvas; how many times longer a stroke of the lay under it (of the water, on a river); how much of a ridge the paint stands in
uniform vec4 uLie;            // how his strokes lie across the canvas: their slope at its left; their slope at its right; and between which two places across it (in heights of the canvas) the one turns into the other
uniform float uPose;          // how much of that is laid over the place's own paint (POSE_LAY; a river goes by uGame)
#endif
#ifdef FARLOAD
// What is built a long way off — a town across a river — and is ridden up to in the end. From the painter's spot,
// and from far off, every dab of it is loaded from the canvas at the place it lies, whatever it is a dab of (no
// window is alight that he did not light); close to, it is the town's own paint, lit as the town is lit; between,
// the dabs go over one at a time.
uniform vec4 uFarLoad;        // x: 1 while the view is the painter's own (all of it as he saw it); y, z: nearer than y it is the town's own, further than z it is as he saw it; w: which stretch a dab he could not see is loaded from
#endif
${shaderDec}
${shaderSeenAt}
${shaderUnpost}
// The colour a dab is loaded with. info: what its surface asks for (see above); P: where its middle is; wide: how
// broad it is, in metres; r: three numbers by lot, the dab's own; whole: 1 for the colour of all that is round
// about (the ground the strokes are laid on) rather than of one stroke.
vec3 loadedAt(vec3 info, vec3 P, float wide, vec3 r, float whole) {
  vec3 s = seenAt(P);
  vec2 uv = s.xy;
  bool plate = info.y > 0.5 && info.y < 1.5;
  int k = int(info.z + 0.5);
#ifdef RIVER
  bool dark = false;
  float wg = 0.0;
  int kg = 0;
  if (info.y > 2.5) {
    plate = true;
    vec2 q = P.xz - uRiver.xy;
    float th = atan(q.x, -q.y), rho = length(q);
    int best = 0;
    float bd = 9.0;
    for (int i = 0; i < RIVER; i++) { float d = abs(th - uLane[i].x); if (d < bd) { bd = d; best = i; } }
    vec4 L = uLane[best];
    float off = rho * sin(th - L.x), hw = clamp(L.y * rho, 1.05, uRiver.z);
    kg = int(L.w + 0.5);
    // (the round's say comes over the river a dab at a time, as the place comes alive)
    bool on = uGame > 0.02 + 0.96 * fract(r.z * 5.3 + r.y * 3.1);
    // (Far over, he painted the water thin and pale — it is a long way off. Ridden, it is under the wheels: there
    // a dab is loaded from the deep water of the same part of the river, nearer him.)
    if (on && smoothstep(uFar.x, uFar.y, uv.y) > fract(r.x * 3.7 + r.z * 1.3)) { uv.y = mix(uFar.z, uFar.w, fract(r.y * 5.1 + r.x * 2.3)); dark = true; }
    if (on && rho > L.z + (r.y - 0.5) * 1.6 && abs(off) < max(L.y * rho * 1.7, uRiver.z) + 0.6) {
      dark = true;
      float alight = textureLod(tLit, vec2(rho / uRiver.w, (float(best) + 0.5) / float(RIVER)), 0.0).r;
      float thr = 0.2 + 0.6 * fract(r.z * 7.7 + r.x * 1.9);
      wg = (1.0 - smoothstep(hw - 0.2, hw + 0.25, abs(off))) * smoothstep(thr - 0.07, thr + 0.07, alight);
    }
  }
  bool byLot = info.y > 1.5 && info.y < 2.5;
#else
  bool byLot = info.y > 1.5;
#endif
  float top = min(plate ? uVTop - 0.004 : 0.998, uLoad3.x);
  float inside = min(min(uv.x, 1.0 - uv.x), min(uv.y, top - uv.y));
  bool lot = byLot || inside < 0.004 + 0.035 * r.z;
  if (lot) uv = uPick[k].xy + uPick[k].zw * mix(r.xy, vec2(0.5), whole);
  float px = wide * uScanPx / (2.0 * uTan.x * s.z);      // (how many of the scan's pixels a dab is broad, where it lies)
  float lodAll = uLoad4.x > 0.5 ? min(6.5, log2(max(min(uPick[k].z, uPick[k].w) * uScanPx, 4.0)) - 1.0) : 6.5;
  float lod = lot ? mix(min(1.5, lodAll), lodAll, whole) : clamp(log2(max(px, 1.0)) - uLoad2.y, 0.0, 6.0);
  vec3 c = plate && !lot ? textureLod(tPlate, vec2(uv.x, uv.y / uVTop), lod).rgb : textureLod(tScan, uv, lod).rgb;
#ifdef RIVER
  if (info.y > 2.5 && !lot) {
    vec3 cd = textureLod(tDark, vec2(uv.x, uv.y / uVTop), max(lod - 1.0, 0.0)).rgb;
    if (dark) c = cd;
    else {
      // (as he painted it: where his gold lies, a dab is gold or it is dark water — as many of the one as there is
      // gold there — and never the two stirred together into green)
      float yel = smoothstep(0.03, 0.15, min(c.r, c.g) - c.b * 0.92);
      wg = max(wg, step(0.13 + 0.42 * fract(r.z * 3.3 + r.y * 6.1), yel));
      c = mix(c, cd, smoothstep(0.0, 0.1, yel));
    }
  }
  if (wg > 0.001) {
    // (his gold, and a little more of it: lamplight on water is the brightest thing in the place)
    vec3 cg = textureLod(tScan, uPick[kg].xy + uPick[kg].zw * mix(r.xy, vec2(0.5), whole), mix(1.5, 6.5, whole)).rgb;
    cg = clamp(mix(vec3(dot(cg, vec3(0.3, 0.6, 0.1))), cg, 1.3) * 1.08, 0.0, 1.0);
    c = mix(c, cg, wg);
  }
#endif
  return unpost(dec(c)) * (-info.x) * uLoad.w;
}
#if defined(RIVER_POSE) || defined(POSE_LAY)
// Ground as he painted it, struck again: strokes laid on the canvas itself — so that from his spot they are all of
// a size, as his are, and lie the way his lie (uLie) — each the colour of the canvas at its middle. On a river
// (river) his gold comes first: short level dashes stacked close up the canvas under every lamp, and only
// where his gold is; under those the water: long thin strokes of its own blues, two lays of them, over the dark
// of it — nearly of a colour, as his water is, so that it is the gold that is seen (and never the two stirred
// together into green). On a bank there is no gold: two lays of its strokes, the second longer and deeper.
// → the colour, and how much of it is there: none past the canvas's edges, where he painted nothing.
float lieOf(float x) {      // how far up the canvas a row of his strokes has climbed, x across it
  float w = max(uLie.w - uLie.z, 1e-4), t = clamp((x - uLie.z) / w, 0.0, 1.0);
  return uLie.x * x + (uLie.y - uLie.x) * (w * (t * t * t - 0.5 * t * t * t * t) + max(x - uLie.w, 0.0));
}
vec4 poseLay(vec3 P, bool river) {
  vec3 s = seenAt(P);
  float top = uVTop - 0.004;
  // (not to the scan's very edge: its last hundredth is the edge of the canvas itself — bare, pale, and nothing he painted)
  float inside = min(min(s.x, 1.0 - s.x) - 0.012, min(s.y - 0.008, top - s.y));
  // (it is reckoned everywhere, and is simply nothing where he painted nothing — never given up on, nor chosen
  // between, by whether a place is on the canvas: on some machines a branch taken on that left a pixel here and
  // there along the canvas's edge whatever colour it liked)
  s.xy = clamp(s.xy, vec2(0.0), vec2(1.0, top));
  vec2 k = vec2(uTan.x / uTan.y, 1.0), q = s.xy * k;
  q.y -= lieOf(q.x);
  vec2 pf = vec2(s.x, s.y / uVTop);
  vec3 calm = textureLod(tPlate, pf, 3.0).rgb;      // (what is round about, all but smooth)
#ifdef RIVER
  if (river) calm = textureLod(tDark, pf, 2.5).rgb;
#endif
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  for (int i = 0; i < 4; i++) {
    if (!river && i < 2) continue;
    float fi = float(i), fw = fi - 2.0;
    // (two lays of gold, the second in the gaps of the first; then two of the ground's own strokes, the second longer and deeper)
    vec2 sz = i < 2 ? uDash.xy : uDash.xy * vec2(uDash.z * (1.0 + 0.5 * fw), 1.0 + 0.3 * fw);
    vec2 off = sz * vec2(0.47, 0.5) * fi;
    Dab d = dab(q + off, sz, 0.31 + fi * 0.37);
    if (d.mask < 0.004) continue;
    vec2 mid = d.center - off;
    vec2 uvc = clamp(vec2(mid.x, mid.y + lieOf(mid.x)) / k, vec2(0.013, 0.009), vec2(0.987, top));
    vec2 pv = vec2(uvc.x, uvc.y / uVTop);
    vec3 c;
    float w = d.mask;
    if (i < 2) {
      // (read twice: finely — one stroke of his — and more broadly: a dash whose middle falls between two of his
      // gold ones is gold all the same, and one beside his column is not)
      vec3 cs = textureLod(tPlate, pv, 1.0).rgb, cb = textureLod(tPlate, pv, 2.4).rgb;
      float yel = smoothstep(0.03, 0.15, min(cs.r, cs.g) - cs.b * 0.92), yb = smoothstep(0.03, 0.15, min(cb.r, cb.g) - cb.b * 0.92);
      if (max(yb * 1.2, yel * 0.7) < 0.11 + 0.12 * (d.id - 0.5)) continue;
      c = mix(cb, cs, step(yb * 0.8, yel));
      c = clamp(mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 1.4) * 1.05, 0.0, 0.97);
    } else {
      c = min(textureLod(tPlate, pv, 1.0).rgb * 1.06, vec3(0.97));
#ifdef RIVER
      if (river) c = mix(calm, textureLod(tDark, pv, 0.0).rgb, 0.94);
#endif
      w *= 0.92;
    }
    float bristle = vnoise(vec2(d.along * 3.0 + d.id * 17.0, d.across * 3.2 + d.id * 5.0));
    // (paint standing in a ridge: darker along its lower edge, and the light catching its upper one)
    vec3 a = dec(c) * (1.0 + (d.id2 - 0.5) * 0.16) * (0.86 + 0.22 * bristle) * (1.0 + uDash.w * d.across + 2.5 * uDash.w * smoothstep(0.45, 0.95, d.across) * (0.4 + 0.6 * bristle));
    // cel variant: snap each stroke's colour into a few flat tones and drop the
    // bristle/ridge grain. The stroke SHAPE and direction (d, q, uDash) stay as
    // the painter laid them — only the oil-paint colour scatter becomes a clean
    // cel fill. uCel=0 leaves the original brush exactly as it was.
    if (uCel > 0.001) {
      vec3 src = dec(c);
      float cy = dot(src, vec3(0.299, 0.587, 0.114));
      float qc = floor(clamp(cy, 0.0, 1.0) * 3.0 + 0.5) / 3.0;
      qc = max(qc, 0.12);
      vec3 celCol = src * (qc / max(cy, 1e-4));   // flat band, hue preserved
      a = mix(a, celCol, uCel);
    }
    // 三水墨：这条链画的是屋顶/墙/画布采样的主体笔触，也必须按画法上色，
    // 否则只有 lo 变了、屋顶还是油画碎纹（斑马纹）。变量 uInk/uInkMode/uInk* 来自宿主 lo 的声明。
    if (uInk > 0.001) {
      vec3 src = dec(c);                          // 画布采样的原色（线性）
      float sl = dot(src, vec3(0.2126, 0.7152, 0.0722));
      vec3 wash;
      if (uInkMode == 1) wash = mix(src, uInkPaper, 0.24);                       // 彩墨：原色为主+暖纸调
      else if (uInkMode == 2) wash = mix(vec3(0.24), uInkPaper, sl * 0.82);      // 卷轴：暖墨阶去色
      else wash = mix(src, sl < 0.45 ? mix(uInkSkyCool, uInkStone, sl / 0.45)
                      : mix(uInkStone, uInkFoliage, (sl - 0.45) / 0.55), 0.68); // 青绿山水
      a = mix(a, wash * (0.90 + 0.16 * bristle), uInk);
    }
    col += (1.0 - alpha) * w * a;
    alpha += (1.0 - alpha) * w;
  }
  // 水墨：画布采样的露底也按画法上色，和笔触连成片，避免白底黑斑。
  if (uInk > 0.001) {
    vec3 calmSrc = dec(calm);
    float cl = dot(calmSrc, vec3(0.2126, 0.7152, 0.0722));
    vec3 calmWash = uInkMode == 1 ? mix(calmSrc, uInkPaper, 0.24)
                  : uInkMode == 2 ? mix(vec3(0.26), uInkPaper, cl * 0.8)
                  : mix(calmSrc, mix(uInkStone, uInkFoliage, 0.5), 0.55);
    col += (1.0 - alpha) * calmWash * 0.88;
  } else {
    col += (1.0 - alpha) * dec(calm) * (river ? 0.9 : 0.72);
  }
  // (the lays are put together as they are to be seen, and only then made into what comes out of the last pass so)
  return vec4(unpost(col), smoothstep(0.0, 0.02, inside));
}
#endif
`;

function buildScanPaint(
  e,
  {
    pose: t,
    aspect: n,
    tone: r,
    scan: i,
    plate: a = null,
    vtop: o = 1,
    picks: s = [],
    lit: c = 0,
    vary: l = 0.5,
    slant: u = 0,
    gain: d = 1,
    soft: f = 0.25,
    fine: p = 1,
    size: m = [1, 1],
    upto: h = 1,
    lamps: g = 0,
    rim: _ = 1,
    around: v = 2.5,
    tight: y = !1,
    sheen: b = 1,
    river: x = null,
    far: S = null,
    lay: C = null,
    cast: w = !1,
  },
) {
  let T = e.fragmentShader,
    E = (e, t) => {
      if (!T.includes(e)) throw Error(`scan paint: the town's paint has changed (${e.slice(0, 48)})`);
      T = T.replace(e, t);
    };
  E(`void main() {`, scanPaintShader + `void main() {`),
    E(
      `vec3 base = vColor;`,
      `vec3 base = vColor;
  vec3 gInfo = vColor;
  bool gLoad = vColor.r < -0.001;
  if (gLoad) base = loadedAt(gInfo, vWorld, uLoad3.w, vec3(0.5, 0.5, 1.0), 1.0);
#ifdef FARLOAD
  float gFarK = gLoad ? 0.0 : max(uFarLoad.x, smoothstep(uFarLoad.y, uFarLoad.z, vDist));
  vec3 gFarInfo = vec3(-1.0, 0.0, uFarLoad.w);
#endif`,
    ),
    E(
      `gl_FragColor = vec4(base * vData.z * mix(0.3, 1.0, uAlive) * uGlow, 1.0);`,
      `#ifdef FARLOAD
    base *= 1.0 - 0.9 * gFarK;
#endif
    gl_FragColor = vec4(base * vData.z * mix(0.3, 1.0, uAlive) * uGlow, 1.0);`,
    ),
    E(
      `  // ───────────── lay the dabs`,
      `  vec2 gSlant = vec2(0.0);
  if (gLoad) {
    if (kind == 19.0) gSlant = vec2(0.0, 1.0); else if (kind == 20.0 || kind == 4.0) gSlant = vec2(1.0, 0.0); else if (kind == 5.0 || kind == 6.0 || kind == 13.0) gSlant = vec2(1.0, 0.0); else if (kind == 3.0 || kind == 7.0) gSlant = vec2(0.6);
    valVar *= uLoad.y; hueVar *= uLoad.y; accent = 0.0;
    size *= uLoad2.zw;
    rim *= uLoad3.z;
  }
#ifdef FARLOAD
  emis *= 1.0 - gFarK; halo *= 1.0 - gFarK; rim *= 1.0 - gFarK;
#endif
  bool gPoseOnly = false;
  vec2 gSeen = seenAt(vWorld).xy;
  bool gOnCanvas = min(min(gSeen.x, 1.0 - gSeen.x), min(gSeen.y, uVTop - gSeen.y)) > 0.03;
#ifdef RIVER_POSE
  gPoseOnly = gLoad && gInfo.y > 2.5 && uGame <= 0.0 && uPose >= 1.0 && gOnCanvas;
#endif
#ifdef POSE_LAY
  gPoseOnly = gLoad && gInfo.y > 0.5 && gInfo.y < 1.5 && uPose >= 1.0 && gOnCanvas;
#endif
  // ───────────── lay the dabs`,
    ),
    E(
      `vec3 under = mix(hueShift(base, -0.25) * 0.60, base * 0.94, soft) * dPix;`,
      `vec3 under = mix(hueShift(base, -0.25) * 0.60, base * 0.94, gLoad ? max(soft, uLoad2.x) : soft) * (gLoad ? mix(vec3(1.0), dPix, uLoad.x) : dPix);
#ifdef FARLOAD
  if (gFarK > 0.0) under = mix(under, loadedAt(gFarInfo, vWorld, 2.5, vec3(0.5, 0.5, 1.0), 1.0) * 0.62, gFarK);
#endif`,
    ),
    E(
      `vec2 pk = R * p + size * sc * 0.37 * mod(lev, 2.0);
    Dab d = dab(pk, size * sc, seed + lev * 0.37);`,
      `vec2 szk = size * sc * mix(vec2(1.0), max(vec2(1.0), vec2(sc * uLoad.z)), gSlant);
    vec2 pk = R * p + szk * 0.37 * mod(lev, 2.0);
    Dab d = dab(pk, szk, seed + lev * 0.37);`,
    ),
    E(`float lim = size.x * sc * 1.5;`, `float lim = max(szk.x, szk.y) * 1.5;`),
    E(
      `float lev = l0 + float(k);`,
      `if (gLoad && k == 2) continue;
    float lev = l0 + float(k);`,
    ),
    E(`for (int k = 2; k >= 0; k--) {`, `for (int k = gPoseOnly ? -1 : 2; k >= 0; k--) {`),
    E(`k == 1 ? cov1 : cov2);`, `k == 1 ? (gLoad ? lf * 1.05 : cov1) : cov2);`),
    E(
      `vec3 L = mix(dPix, dDab, own);`,
      `vec3 L = mix(dPix, dDab, own);
    if (gLoad) {
      vec3 Nq = normalize(mix(N, Nb, 0.5));
      vec3 night = mix(uAmbGround, uAmbSky, Nq.y * 0.5 + 0.5) + uMoonCol * max(dot(Nq, uMoonDir), 0.0);
      L = mix(clamp(dDab / max(dPix, vec3(0.02)), 0.62, 1.55), L, uLoad.x) + max(dDab - night, vec3(0.0)) * uLoad3.y;
    }`,
    ),
    E(
      `vec3 a = base * (1.0 + (d.id - 0.5) * valVar);`,
      `float gWide = min(szk.x, szk.y);
#ifdef RIVER
    if (gLoad && frame) {
      vec3 q0 = seenAt(vWorld + dP);
      vec2 qk = vec2(1.0, uTan.y / uTan.x);
      vec2 qa = (seenAt(vWorld + dP + normalize(Tu * R[0][0] + Tv * R[1][0]) * szk.x * 0.5).xy - q0.xy) * qk, qb = (seenAt(vWorld + dP + normalize(Tu * R[0][1] + Tv * R[1][1]) * szk.y * 0.5).xy - q0.xy) * qk;
      gWide = min(gWide, min(length(qa), length(qb)) * 4.0 * uTan.x * q0.z);
      sDab *= uSheen;      // (and it is not as wet as cobbles: a sheen of moon on every dab greys the blues)
    }
#endif
    vec3 a = (gLoad ? loadedAt(gInfo, vWorld + dP, gWide, vec3(d.id, d.id2, fract(d.id * 7.31 + d.id2 * 3.17)), 0.0) : base) * (1.0 + (d.id - 0.5) * valVar);`,
    ),
    E(
      `float warmth = clamp(dot(L, vec3(0.5, 0.2, -0.6)), 0.0, 1.0);`,
      `float warmth = gLoad ? 0.0 : clamp(dot(L, vec3(0.5, 0.2, -0.6)), 0.0, 1.0);`,
    ),
    E(
      `vec3 c = a * L * (0.88 + 0.22 * bristle) + sDab * gloss * (0.35 + 0.9 * d.id) * (0.35 + a * 2.2);`,
      `vec3 c = a * L * (0.88 + 0.22 * bristle) + sDab * gloss * (0.35 + 0.9 * d.id) * (0.35 + a * 2.2);
#ifdef FARLOAD
    if (gFarK > fract(d.id * 5.37 + d.id2 * 3.11 + 0.17)) c = loadedAt(gFarInfo, vWorld + dP, gWide * 0.4, vec3(d.id, d.id2, fract(d.id * 7.31 + d.id2 * 3.17)), 0.0) * (1.0 + (d.id - 0.5) * 0.3) * clamp(dDab / max(dPix, vec3(0.02)), 0.8, 1.25) * (0.88 + 0.22 * bristle);
#endif`,
    ),
    E(
      `+ sDab * gloss * (0.35 + 0.9 * d.id)`,
      `+ sDab * (gLoad ? gloss * uLoad4.y : gloss) * (0.35 + 0.9 * d.id)`,
    ),
    E(
      `col += (1.0 - alpha) * under;`,
      `col += (1.0 - alpha) * under;
#ifdef RIVER_POSE
  if (gLoad && gInfo.y > 2.5 && uGame < 0.999 && uPose > 0.001) {
    vec4 pw = poseLay(vWorld, true);
    col = mix(col, pw.rgb, gPoseOnly ? 1.0 : pw.a * uPose * (1.0 - smoothstep(0.0, 0.9, uGame)));
  }
#endif
#ifdef POSE_LAY
  if (gLoad && gInfo.y > 0.5 && gInfo.y < 1.5 && uPose > 0.001) {
    vec4 pl = poseLay(vWorld, false);
    col = mix(col, pl.rgb, gPoseOnly ? 1.0 : pl.a * uPose);
  }
#endif`,
    ),
    w &&
      (E(`void main() {`, `void paintMain() {`),
      (T += `
uniform float uCast;
void main() {
  paintMain();
  if (uCast > 0.001) {
    vec3 s = seenAt(vWorld);
    // (to its very edge while the view is his; as the camera leaves, it thins away toward its edges — a canvas with corners, lying on a river, is a picture again)
    float inside = smoothstep(0.0, mix(0.2, 0.012, smoothstep(0.965, 1.0, uCast)), min(min(s.x, 1.0 - s.x), min(s.y, 1.0 - s.y)));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, unpost(dec(texture2D(tScan, s.xy).rgb)), uCast * inside);
  }
}
`));
  let D = [];
  for (let e = 0; e < 8; e++) {
    let t = s[e] || s[0] || [0, 0, 1, 1];
    D.push(new Vector4(t[0], t[1], t[2] - t[0], t[3] - t[1]));
  }
  return new ShaderMaterial({
    vertexShader: e.vertexShader,
    fragmentShader: T,
    uniforms: {
      ...e.uniforms,
      ...scanPaintUniforms(t, n, r),
      tScan: { value: i },
      tPlate: { value: a || i },
      // 风格管理器：从宿主材质(uo)的 uniforms 取共享引用，避免自建脱钩副本。
      // 那个 || {value:0} 回退是老坑——一旦 e 缺字段就静默退化成原作，新风格在此穿帮。
      uStyle: e.uniforms?.uStyle || { value: 0 }, uStyleMix: e.uniforms?.uStyleMix || { value: 0 },
      uCel: e.uniforms?.uCel || { value: 0 }, uInk: e.uniforms?.uInk || { value: 0 },
      uInkMode: e.uniforms?.uInkMode || { value: 0 },
      uInkPaper: e.uniforms?.uInkPaper || { value: 0 }, uInkCinnabar: e.uniforms?.uInkCinnabar || { value: 0 },
      uInkSkyWarm: e.uniforms?.uInkSkyWarm || { value: 0 }, uInkSkyCool: e.uniforms?.uInkSkyCool || { value: 0 },
      uInkStone: e.uniforms?.uInkStone || { value: 0 }, uInkFoliage: e.uniforms?.uInkFoliage || { value: 0 },
      uInkGold: e.uniforms?.uInkGold || { value: 0 }, uInkGlow: e.uniforms?.uInkGlow || { value: 0 },
      uInkLevels: e.uniforms?.uInkLevels || { value: 5 }, uInkGrain: e.uniforms?.uInkGrain || { value: 0 },
      uInkBleed: e.uniforms?.uInkBleed || { value: 0 },
      uVTop: { value: a ? o : 1 },
      uPick: { value: D },
      uScanPx: { value: i.image ? i.image.width : 2048 },
      uLoad: { value: new Vector4(c, l, u, d) },
      uLoad2: { value: new Vector4(f, p, m[0], m[1]) },
      uLoad3: { value: new Vector4(h, g, _, v) },
      uLoad4: { value: new Vector4(+!!y, b, 0, 0) },
      uCast: { value: 0 },
      ...(x
        ? {
            tDark: { value: x.dark },
            tLit: { value: x.lit },
            uLane: { value: x.lanes.map((e) => new Vector4(...e)) },
            uRiver: { value: new Vector4(x.centre[0], x.centre[1], x.streak, x.rhoMax) },
            uGame: { value: 0 },
            uFar: { value: new Vector4(...(x.far || [2, 3, 0, 0])) },
            uSheen: { value: x.sheen ?? 0.3 },
            ...(x.dash
              ? {
                  uDash: { value: new Vector4(x.dash[0], x.dash[1], x.dash[2] ?? 3.4, x.dash[3] ?? 0.1) },
                  uLie: { value: new Vector4(0, 0, 0, 1) },
                  uPose: { value: 1 },
                }
              : {}),
          }
        : {}),
      ...(C
        ? {
            uDash: { value: new Vector4(C.dash[0], C.dash[1], C.dash[2] ?? 1, C.dash[3] ?? 0.1) },
            uLie: { value: new Vector4(...(C.lie || [0, 0, 0, 1])) },
            uPose: { value: 1 },
          }
        : {}),
      ...(S ? { uFarLoad: { value: new Vector4(1, S.near ?? 60, S.away ?? 170, S.pick ?? 0) } } : {}),
    },
    defines: {
      ...e.defines,
      ...(x ? { RIVER: x.lanes.length } : {}),
      ...(x && x.dash ? { RIVER_POSE: 1 } : {}),
      ...(S ? { FARLOAD: 1 } : {}),
      ...(C ? { POSE_LAY: 1 } : {}),
    },
    side: e.side,
  });
}

var vertexShaderLocal = `
varying vec3 vWorld;
uniform float uLocal;      // (1: a copy of the piece, stood somewhere else — it is painted as the piece is, where the piece stands)
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = mix(w.xyz, position, uLocal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

var cutFragmentShader = `
precision highp float;
uniform sampler2D tCut;
uniform vec4 uAt;
uniform vec3 uTip;
uniform float uMatte;
uniform float uGain;
varying vec3 vWorld;
${shaderDec}
${shaderSeenAt}
${shaderUnpost}
void main() {
  vec2 uv = seenAt(vWorld).xy, span = uAt.zw - uAt.xy;
  vec2 q0 = (uv - uAt.xy) / span, gx = dFdx(q0), gy = dFdy(q0);
  if (uTip.x > 0.0 && uv.y > uAt.w) {
    float f = (uv.y - uAt.w) / uTip.x;
    if (f >= 1.0) discard;
    uv = vec2(uTip.y + (uv.x - uTip.y) / pow(1.0 - f, uTip.z), 2.0 * uAt.w - uv.y);
  }
  vec2 q = (uv - uAt.xy) / span;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) discard;
  vec4 t = textureGrad(tCut, q, gx, gy);
  if (t.a < uMatte) discard;
  gl_FragColor = vec4(unpost(dec(t.rgb)) * uGain, 1.0);
}
`;

function buildCutMesh({
  pose: e,
  aspect: t,
  tone: n,
  cut: r,
  at: i,
  place: a,
  span: o,
  deep: s = (e) => 0.75 * e ** 0.8,
  tip: c = null,
  matte: l = 0.75,
  gain: u = 1,
  across: d = 160,
  cell: f = 2,
}) {
  let p = r.image,
    FORMAT_1014 = d,
    h = Math.max(2, Math.round((FORMAT_1014 * p.height) / p.width)),
    g = document.createElement(`canvas`);
  (g.width = FORMAT_1014), (g.height = h);
  let _ = g.getContext(`2d`, { willReadFrequently: !0 });
  _.drawImage(p, 0, 0, FORMAT_1014, h);
  let v = _.getImageData(0, 0, FORMAT_1014, h).data,
    y = (e, t) => e >= 0 && e < FORMAT_1014 && t >= 0 && t < h && v[(t * FORMAT_1014 + e) * 4 + 3] >= l * 255,
    b = i[3] - i[1],
    x = c ? Math.ceil((c.rise / b) * h) : 0,
    S = h + x,
    C = c ? ((c.mid - i[0]) / (i[2] - i[0])) * FORMAT_1014 : 0,
    w = (e, t) => {
      let n = t - x;
      if (n >= 0) return y(e, n);
      let r = (((-n - 0.5) / h) * b) / c.rise;
      return r < 1 && y(Math.floor(C + (e + 0.5 - C) / (1 - r) ** (c.blunt ?? 0.8)), -n - 1);
    },
    T = new Float32Array(FORMAT_1014 * S);
  for (let e = 0; e < S; e++) for (let t = 0; t < FORMAT_1014; t++) T[e * FORMAT_1014 + t] = w(t, e) ? 1e6 : 0;
  for (let e = 0; e < S; e++)
    for (let t = 0; t < FORMAT_1014; t++) {
      let n = e * FORMAT_1014 + t,
        r = T[n];
      (r = t > 0 ? Math.min(r, T[n - 1] + 1) : Math.min(r, 1)),
        e > 0
          ? ((r = Math.min(r, T[n - FORMAT_1014] + 1)),
            t > 0 && (r = Math.min(r, T[n - FORMAT_1014 - 1] + 1.414)),
            t + 1 < FORMAT_1014 && (r = Math.min(r, T[n - FORMAT_1014 + 1] + 1.414)))
          : (r = Math.min(r, 1)),
        (T[n] = r);
    }
  for (let e = S - 1; e >= 0; e--)
    for (let t = FORMAT_1014 - 1; t >= 0; t--) {
      let n = e * FORMAT_1014 + t,
        r = T[n];
      (r = t + 1 < FORMAT_1014 ? Math.min(r, T[n + 1] + 1) : Math.min(r, 1)),
        e + 1 < S &&
          ((r = Math.min(r, T[n + FORMAT_1014] + 1)),
          t + 1 < FORMAT_1014 && (r = Math.min(r, T[n + FORMAT_1014 + 1] + 1.414)),
          t > 0 && (r = Math.min(r, T[n + FORMAT_1014 - 1] + 1.414))),
        (T[n] = r);
    }
  let E = ((i[2] - i[0]) / FORMAT_1014) * o,
    D = Math.ceil(FORMAT_1014 / f),
    O = Math.ceil(S / f),
    FORMAT_1030 = (D + 1) * (O + 1),
    A = new Float32Array(FORMAT_1030 * 2 * 3);
  for (let e = 0; e <= O; e++)
    for (let t = 0; t <= D; t++) {
      let n = Math.min(t * f, FORMAT_1014),
        r = Math.min(e * f, S),
        o = T[Math.min(S - 1, r) * FORMAT_1014 + Math.min(FORMAT_1014 - 1, n)] * E,
        c = o > 0 ? s(o) : 0,
        l = i[0] + (n / FORMAT_1014) * (i[2] - i[0]),
        u = i[3] + (x / h) * b - (r / h) * b,
        d = e * (D + 1) + t;
      A.set(a(l, u, -c), d * 3), A.set(a(l, u, c * 1.15), (FORMAT_1030 + d) * 3);
    }
  let j = [];
  for (let e = 0; e < O; e++)
    for (let t = 0; t < D; t++) {
      let n = !1;
      for (let r = e * f - 1; r <= (e + 1) * f + 1 && !n; r++)
        for (let e = t * f - 1; e <= (t + 1) * f + 1; e++)
          if (r >= 0 && r < S && w(e, r)) {
            n = !0;
            break;
          }
      if (!n) continue;
      let r = e * (D + 1) + t,
        i = r + 1,
        a = r + D + 1,
        o = a + 1;
      j.push(r, a, i, i, a, o, FORMAT_1030 + r, FORMAT_1030 + i, FORMAT_1030 + a, FORMAT_1030 + i, FORMAT_1030 + o, FORMAT_1030 + a);
    }
  let M = new BufferGeometry();
  M.setAttribute(`position`, new BufferAttribute(A, 3)), M.setIndex(j), M.computeBoundingSphere();
  let N = new Mesh(
    M,
    new ShaderMaterial({
      vertexShader: vertexShaderLocal,
      fragmentShader: cutFragmentShader,
      uniforms: {
        ...scanPaintUniforms(e, t, n),
        tCut: { value: r },
        uAt: { value: new Vector4(...i) },
        uTip: { value: new Vector3(c ? c.rise : 0, c ? c.mid : 0.5, c ? (c.blunt ?? 0.8) : 1) },
        uMatte: { value: l },
        uGain: { value: u },
        uLocal: { value: 0 },
      },
      side: 2,
    }),
  );
  return (N.frustumCulled = !1), N;
}

var srgbDecode4 = (e) => (e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4);

var hexToLinearRGB3 = (e) => [srgbDecode4(((e >> 16) & 255) / 255), srgbDecode4(((e >> 8) & 255) / 255), srgbDecode4((e & 255) / 255)];

var StreetBuilder = class extends MeshBuilder {
    p(e, t, n) {
      return this.pl(e - this.ox, t, n - this.oz);
    }
  };

function buildMesh(e, t) {
  let n = new Mesh(e.build(), t);
  return (n.frustumCulled = !1), n;
}

var skyVertexShader = `
uniform mat3 uPose;
varying vec3 vDir;
void main() {
  vDir = uPose * position;
  gl_Position = projectionMatrix * (viewMatrix * vec4(position + cameraPosition, 1.0));
}
`;

var skyFragmentShader = `
precision highp float;
uniform sampler2D tMap;
uniform vec2 uTan;        // tan of half the picture's width, and of half its height, from the viewpoint
uniform vec4 uWin;        // the part of the picture that is shown (u0, v0, u1, v1; v from the bottom)
uniform vec2 uFeather;    // …and how softly it gives way to the haze past that, sideways and up-and-down
uniform vec3 uHaze;
uniform vec3 uHazeLow;    // the haze below the picture (the ground's colour, far off)
uniform vec4 uFill;       // a patch of the picture's own sky (u0, v0, u1, v1) to carry on with, where it is not shown
uniform float uFillOn;
uniform vec4 uFillLow;     // …and a patch of its ground, for below (uFillLowOn)
uniform float uFillLowOn;
uniform vec2 uHorizon;     // where the one gives way to the other (how high, as the y of a direction), and how softly
uniform vec2 uFlowGate;    // strokes creep only where they are of one mind: not at all below .x, fully above .y
uniform float uGain;
uniform vec3 uFloor;      // no darker than this (a scan's cracks and scratches, which are black, and come round and round in a sky made of pieces of it)
uniform float uTime;
uniform float uLive;      // 0 the scan exactly, 1 its paint creeping
uniform vec2 uShift;      // the picture slid along (in picture widths and heights)
uniform vec2 uInset;      // how far inside the scan's edge it is folded over (sideways, and at top and bottom)
uniform sampler2D tFlow;  // which way the strokes run at each place on it (double angle), and how much of one mind they are
uniform float uFlowOn;
uniform float uFlowAmp;   // how far a stroke creeps, as a fraction of the picture's width
uniform float uFlowRate;
uniform vec2 uWind;       // which way along its strokes the paint is carried
uniform float uPainted;   // 1: within the frame it is the scan exactly, to the pixel and to the colour (see cast.js)
uniform sampler2D tMirror; // across the picture: a height on it — below which, as uMirror goes to 1, the picture is not shown,
uniform float uMirrorOn;   // but what is above that height turned over and laid below it (the sky carried on down, over
uniform float uMirror;     // whatever stood against it: for a place where that is stood up nearer by — rhone.js)
uniform sampler2D tRound;  // his own sky carried on round: a strip that comes round to its own beginning (tools/cypress.py)
uniform vec2 uRound;       // …from what height of the picture up it is, and how many of it go round
uniform float uStrokes;    // 1: the sky is painted again, all the way round, in the hand of the town's sky (strokeSky, below)…
uniform float uScan;       // …and this much of the scan itself is shown over that, in the middle of the canvas
uniform vec3 uRamp[5];     // his sky's own colours by brightness: its darkest twelfth, next fifth, third, quarter and palest sixth
uniform vec3 uRampMean;    // …and all of it taken together
uniform vec4 uStroke;      // how tall a row of strokes is and how long a stroke (radians); how far the sky's brightness wanders, far from the canvas; how bright it is there (0 his darkest … 1 his palest)
uniform float uSkyFlow;    // how fast the rows slide along
uniform vec2 uSkyFoot;     // no stroke takes the canvas's colour from lower on it than x (below it the canvas is not sky), nor from higher than y (above it is the shadow of its frame)
#define NF 44
uniform float uSky2;       // 1: …with his own stars and whorls in it, and more of them all the way round (strokeSky2)
uniform int uFeatN;
uniform vec4 uFeatA[NF];   // each star or whorl: where it is (a direction, as the painter faced), and how far its rings reach (radians)
uniform vec4 uFeatB[NF];   // which of the canvas's own it is struck from; a number of its own; which way and how fast it turns; 1 if it is one of the canvas's own
uniform float uFeatC[NF];  // (the cosine of three times its reach: past that it is nothing to the sky)
uniform vec4 uProto[6];    // the canvas's own stars and whorls: its middle (u, v), how far its rings reach (canvas widths), 1 if its heart is warm (a star: the rest of his sky is not)
uniform vec2 uProtoFan[6]; // …and between which bearings from its middle its rings are whole, and sky (radians, on the canvas: 0 to the right, turning toward the top)
uniform vec2 uMargin;      // how deep the margin of the canvas is in which the scan thins away into the strokes (canvas widths: at the least, and how much more at the most)
uniform vec2 uLot;         // between which u of the canvas a stroke far from it is loaded, by lot, from the canvas's sky at the height the stroke lies at
varying vec3 vDir;
${shaderUnpost}
vec3 dec(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y);
}
// The scan at T. Once the place is alive its paint creeps along its own strokes, as the sky of the Starry Night
// does (sky.js): two copies of the picture, each sliding a little way along the stroke and starting again, one
// coming up as the other goes — so every stroke is always on the move and the picture never leaves its place.
vec3 paint(vec2 T, vec2 at) {
  if (uFlowOn < 0.5 || uLive < 0.003) return dec(texture2D(tMap, T).rgb);
  vec3 f = texture2D(tFlow, T).rgb;
  float th = 0.5 * atan(f.g * 2.0 - 1.0, f.r * 2.0 - 1.0);
  vec2 t = vec2(cos(th), sin(th));
  t *= sign(dot(t, uWind) + 1e-4);
  vec2 fl = t * vec2(1.0, uTan.x / uTan.y) * (uFlowAmp * uLive) * (uFlowGate.y > 0.0 ? smoothstep(uFlowGate.x, uFlowGate.y, f.b) : 0.45 + 0.75 * f.b);
  float ph = uTime * uFlowRate + vn(at * vec2(9.0, 7.0));
  float p0 = fract(ph), p1 = fract(ph + 0.5);
  vec3 c0 = texture2D(tMap, clamp(T - fl * (p0 - 0.5), 0.002, 0.998)).rgb;
  vec3 c1 = texture2D(tMap, clamp(T - fl * (p1 - 0.5), 0.002, 0.998)).rgb;
  return dec(mix(c1, c0, 1.0 - abs(2.0 * p0 - 1.0)));
}
float past(float t, float edge) {
  // a tangent that stops steepening at the edge of the frame, and carries on at the slope it had there
  float a = atan(edge);
  float x = abs(t);
  return x <= a ? tan(t) : sign(t) * (edge + (x - a) * (1.0 + edge * edge));
}
// More of the picture, of his own painting, with no pattern to it: it is cut into three-cornered pieces, and each
// corner is given a piece of the patch F of its own, chosen by lot — every piece melting into its neighbours —
// so the same swirl never comes round twice in a row. (The pieces are small beside the patch, and taken from
// well inside it: none runs off its edge, so none has to be turned over there to meet itself.)
vec3 scatter(vec4 F, vec2 uv) {
  vec2 span = F.zw - F.xy;
  vec2 fq = (uv - F.xy) / span * 2.4;
  vec2 sk = vec2(fq.x - fq.y * 0.57735027, fq.y * 1.15470054);
  vec2 ci = floor(sk), cf = fract(sk);
  vec2 v1, v2, v3; vec3 wt;
  if (cf.x + cf.y < 1.0) { v1 = ci; v2 = ci + vec2(1.0, 0.0); v3 = ci + vec2(0.0, 1.0); wt = vec3(1.0 - cf.x - cf.y, cf.x, cf.y); }
  else { v1 = ci + vec2(1.0, 1.0); v2 = ci + vec2(0.0, 1.0); v3 = ci + vec2(1.0, 0.0); wt = vec3(cf.x + cf.y - 1.0, 1.0 - cf.x, 1.0 - cf.y); }
  wt = wt * wt * wt;
  wt /= wt.x + wt.y + wt.z;
  vec2 q1 = vec2(0.3) + 0.4 * vec2(hsh(v1), hsh(v1 + 17.3)) + (fq - vec2(v1.x + 0.5 * v1.y, v1.y * 0.8660254)) / 2.4;
  vec2 q2 = vec2(0.3) + 0.4 * vec2(hsh(v2), hsh(v2 + 17.3)) + (fq - vec2(v2.x + 0.5 * v2.y, v2.y * 0.8660254)) / 2.4;
  vec2 q3 = vec2(0.3) + 0.4 * vec2(hsh(v3), hsh(v3 + 17.3)) + (fq - vec2(v3.x + 0.5 * v3.y, v3.y * 0.8660254)) / 2.4;
  vec3 o = paint(F.xy + span * mix(vec2(0.015), vec2(0.985), abs(mod(q1 + 1.0, 2.0) - 1.0)), uv) * wt.x
        + paint(F.xy + span * mix(vec2(0.015), vec2(0.985), abs(mod(q2 + 1.0, 2.0) - 1.0)), uv) * wt.y
        + paint(F.xy + span * mix(vec2(0.015), vec2(0.985), abs(mod(q3 + 1.0, 2.0) - 1.0)), uv) * wt.z;
  return max(o, uFloor) * uGain;
}
// ── the sky painted again. Past a canvas's sides there is no more of it, and whatever was made of its own paint to
// go there — its mirror image, pieces of it by lot, a strip of it quilted to go round — was a picture let into
// another, and showed where it began. So the whole sky is painted the way the town's is (sky.js): rows of
// strokes along the wind, two layers of them, every stroke one colour. On the canvas a stroke is the colour of
// the canvas under its middle; beside the canvas, of the canvas's edge at that height, carried outward and
// toned as his strokes are; far round, of his sky's own range of colours. Over that the scan itself is shown
// in the middle of the canvas, thinning to nothing well inside its edges: so there is his own paint to look at,
// and no place where it stops.
vec3 rampAt(float v) {
  v = clamp(v, 0.0, 1.0) * 4.0;
  if (v < 1.0) return mix(uRamp[0], uRamp[1], v);
  if (v < 2.0) return mix(uRamp[1], uRamp[2], v - 1.0);
  if (v < 3.0) return mix(uRamp[2], uRamp[3], v - 2.0);
  return mix(uRamp[3], uRamp[4], v - 3.0);
}
// (how one of his strokes stands to the colour round it: 0 his darkest … 1 his palest, as so many times the mean)
vec3 toneAt(float t) {
  vec3 d0 = uRamp[0] / uRampMean, d1 = uRamp[1] / uRampMean, m0 = uRamp[2] / uRampMean, l1 = uRamp[3] / uRampMean, l2 = uRamp[4] / uRampMean;
  if (t < 0.04) return d0;
  if (t < 0.19) return mix(d0, d1, (t - 0.04) / 0.15);
  if (t < 0.45) return mix(d1, m0, (t - 0.19) / 0.26);
  if (t < 0.725) return mix(m0, l1, (t - 0.45) / 0.275);
  return mix(l1, l2, min((t - 0.725) / 0.2, 1.0));
}
// One layer of them at a place in the sky (psi: which row; az: how far round; cuv: where on the canvas, gIn: how
// much the canvas's own colour is taken, far: how far outside it, in canvas widths) → the stroke's colour as
// laid, and how much of it is there; plain: its colour before the brush is drawn through it.
vec4 skyStroke(float psi, float az, vec2 cuv, float gIn, float far, float lumBase, float layer, out vec3 plain) {
  float W = uStroke.x * mix(1.0, 1.28, layer), L = uStroke.y * mix(1.0, 0.78, layer);
  float rowf = psi / W + layer * 0.37, row = floor(rowf), fy = rowf - row;
  float elRow = clamp((row + 0.5) * W, -1.3, 1.45);
  float nDash = max(6.0, floor(6.2831853 * cos(elRow) / L));
  float rh = hsh(vec2(row * 3.71 + 11.0, layer * 57.0));
  float xx = (az / 6.2831853 + 0.5) * nDash + rh * 37.0 - uTime * uSkyFlow * (0.4 + 0.9 * hsh(vec2(row + 5.5, layer * 13.0)));
  float colI = floor(xx), fx = xx - colI, idx = mod(colI, nDash);
  float id = hsh(vec2(idx, row + layer * 211.0)), id2 = hsh(vec2(idx + 17.0, row * 1.3 + 3.0 + layer * 97.0));
  float streak = hsh(vec2(row * 0.731 + 2.0, layer * 5.0));
  vec3 c = rampAt(lumBase + 0.22 * (streak - 0.5) + 0.26 * (id - 0.5));
  if (gIn > 0.0) {
    vec3 tone = toneAt(clamp(id + 0.3 * (streak - 0.5), 0.0, 1.0));
    vec2 mid = cuv - vec2((fx - 0.5) * 6.2831853 / nDash * cos(elRow) / (2.0 * uTan.x), (fy - 0.5) * W / (2.0 * uTan.y)) * (1.0 + pow((clamp(cuv, 0.0, 1.0) * 2.0 - 1.0) * uTan, vec2(2.0)));
    vec3 own = max(dec(textureLod(tMap, clamp(mid, vec2(0.012, uSkyFoot.x), vec2(0.988, uSkyFoot.y)), 3.0 + 4.0 * smoothstep(0.0, 0.16, far)).rgb), uFloor) * uGain;
    c = mix(c, own * mix(vec3(1.0), tone, mix(0.25, 1.0, smoothstep(0.0, 0.04, far))), gIn);
  }
  plain = c;
  float lenv = mix(0.66, 1.0, id2);
  float ax = abs(fx - 0.5) * 2.0 / lenv, ay = abs(fy - 0.5) * 2.0;
  float taper = 1.0 - 0.38 * smoothstep(0.25, 1.0, ax);
  float mask = smoothstep(1.0, 0.86, ax) * smoothstep(taper, taper - 0.20, ay);
  float bristle = vn(vec2(fx * 2.2 + id * 31.0, fy * 7.0 + id * 17.0));
  c *= (0.84 + 0.30 * bristle) * (1.0 + 0.22 * (fy - 0.5) * 2.0);
  return vec4(c, mask * (layer > 0.5 ? step(0.46, id) : 1.0));
}
// ── …and painted again with what is IN his sky. A sky of level rows is the town's; over the cypress road it is all
// rings — round the star, round the moon, great whorls of pale paint — in short thick strokes, a dark one beside a
// pale one. So (uSky2): the canvas's own stars and whorls are told (where, how far their rings reach), and are
// drawn — rings of strokes about each, each stroke the colour of the canvas under its middle, and where a ring runs
// off the canvas, the colour that ring has where it is whole. More of the same are struck round the rest of the
// sky, each from one of his: its rings loaded, by lot, from his rings at the same distance out. Between them the
// wind is painted in rows that part round each, and every stroke of it is loaded by lot from his sky at the height
// it lies at. Nothing in the sky is a colour he did not put in his.
vec2 canvasOf(vec3 d) { return vec2(0.5 + d.x / -d.z / (2.0 * uTan.x), 0.5 + d.y / -d.z / (2.0 * uTan.y)); }
vec3 skyAt(vec2 uv, float lod) { return max(dec(textureLod(tMap, clamp(uv, vec2(0.012, uSkyFoot.x), vec2(0.988, uSkyFoot.y)), lod).rgb), uFloor) * uGain; }
// (his sky has no orange in it but the moon's horn and no yellow but a star's heart: a stroke loaded by lot from
// where those are keeps how light it is, and is the sky's colour)
vec3 cool(vec3 c, float keep) {
  float w = smoothstep(0.0, 0.05, c.r - c.b) * (1.0 - keep);
  return mix(c, uRampMean * (dot(c, vec3(0.3, 0.6, 0.1)) / max(dot(uRampMean, vec3(0.3, 0.6, 0.1)), 1e-4)), w);
}
// a stroke as the brush leaves it (fx: along it, fy: across; id: its own number; lenv: how much of its length it
// fills): a little bowed, ragged down its sides, ridged, lit along its upper side
vec4 laid(vec3 c, float fx, float fy, float id, float lenv) {
  float bow = (hsh(vec2(id * 91.7, 3.1)) - 0.5) * 1.1;
  // (it fills its row, all but: a hair to one side of it or the other)
  float y = (fy - 0.5) * 1.04 - (hsh(vec2(id * 37.3, 9.7)) - 0.5) * 0.10 - bow * ((fx - 0.5) * (fx - 0.5) - 0.08);
  float ax = abs(fx - 0.5) * 2.0 / lenv, ay = abs(y) * 2.0;
  float rag = vn(vec2(fx * 7.0 + id * 57.0, id * 13.0));
  float taper = 1.0 - 0.40 * smoothstep(0.35, 1.0, ax) - 0.14 * rag;
  float mask = smoothstep(1.0, 0.84, ax) * smoothstep(taper, taper - 0.18, ay);
  float bristle = vn(vec2(fx * 2.2 + id * 31.0, y * 9.0 + id * 17.0));
  // (thick paint: ridged where the bristles went, lit along its upper side and in shadow under its lower)
  c *= (0.76 + 0.40 * bristle) * (1.0 + 0.30 * y * 2.0) + 0.12 * smoothstep(0.6, 0.9, bristle);
  return vec4(c, mask);
}
vec4 wind2(float psi, float az, vec2 cuv, float gIn, float far, float layer, out vec3 plain) {
  float W = uStroke.x * mix(1.0, 1.22, layer), L = uStroke.y * mix(1.0, 0.8, layer);
  float rowf = psi / W + layer * 0.37, row = floor(rowf), fy = rowf - row;
  float elRow = clamp((row + 0.5) * W, -1.3, 1.45);
  float nDash = max(6.0, floor(6.2831853 * cos(elRow) / L));
  float rh = hsh(vec2(row * 3.71 + 11.0, layer * 57.0));
  float xx = (az / 6.2831853 + 0.5) * nDash + rh * 37.0 - uTime * uSkyFlow * (0.4 + 0.9 * hsh(vec2(row + 5.5, layer * 13.0)));
  float colI = floor(xx), fx = xx - colI, idx = mod(colI, nDash);
  float id = hsh(vec2(idx, row + layer * 211.0)), id2 = hsh(vec2(idx + 17.0, row * 1.3 + 3.0 + layer * 97.0));
  // (by lot from his sky at this height: neighbours from near one another on it, so that his runs of a colour are runs here)
  float lu = clamp((vn(vec2(idx * 0.6 + rh * 91.0, row * 0.45 + layer * 7.3)) - 0.5) * 2.4 + 0.5, 0.0, 1.0);
  vec2 lot = vec2(mix(uLot.x, uLot.y, lu), 0.5 + tan(clamp(elRow, -1.2, 1.2)) / (2.0 * uTan.y) + (id2 - 0.5) * 0.07);
  vec3 c = cool(skyAt(lot, 2.5), 0.0) * mix(0.70, 1.34, id);
  if (gIn > 0.0) {
    vec2 mid = cuv - vec2((fx - 0.5) * 6.2831853 / nDash * cos(elRow) / (2.0 * uTan.x), (fy - 0.5) * W / (2.0 * uTan.y)) * (1.0 + pow((clamp(cuv, 0.0, 1.0) * 2.0 - 1.0) * uTan, vec2(2.0)));
    c = mix(c, skyAt(mid, 2.5 + 3.0 * smoothstep(0.0, 0.10, far)), gIn);
  }
  plain = c;
  vec4 l = laid(c, fx, fy, id, mix(0.72, 1.0, id2));
  return vec4(l.rgb, l.a * (layer > 0.5 ? step(0.3, id) : 1.0));
}
// the stroke of a star's or a whorl's rings at a place (i: which of them; xy: where, from its middle; layer: they
// are laid twice, the second half a ring out from the first) → whether one is there; lf: it, as laid; plain: its colour
bool ring2(int i, vec2 xy, float layer, out vec4 lf, out vec3 plain) {
  vec4 A = uFeatA[i], B = uFeatB[i];
  float R = A.w, seed = B.y + layer * 3.7, th = atan(xy.y, xy.x);
  // (his rings are not drawn with compasses: each system is a little out of round, its own way)
  float wob = 1.0 + 0.07 * sin(3.0 * th + B.y * 5.0) + 0.045 * sin(5.0 * th - B.y * 8.0) + 0.03 * sin(2.0 * th + B.y);
  float r = length(xy) * wob;
  float Wr = uStroke.x * mix(1.0, 1.2, layer), rr = r / Wr + layer * 0.5, k = floor(rr), rk = (k + 0.5 - layer * 0.5) * Wr;
  if (rk <= 0.0) return false;
  float nk = max(5.0, floor(6.2831853 * rk / (uStroke.y * mix(0.9, 0.74, layer)) + 0.5));
  float off = hsh(vec2(k * 7.0, seed * 13.0)) * 9.0 + B.z * uTime * 0.030 * nk / (1.0 + k * 0.7);
  float sx = (th / 6.2831853 + 0.5) * nk + off, sc = floor(sx), six = mod(sc, nk);
  float fid = hsh(vec2(six, k * 3.0) + seed * 5.0), fid2 = hsh(vec2(six + 5.0, k * 9.0) + seed * 7.0);
  if (rk > R * (0.74 + 0.34 * fid) || (layer > 0.5 && fid < 0.3)) return false;
  int p = int(B.x + 0.5);
  vec4 P = uProto[p];
  vec2 fan = uProtoFan[p];
  float ph = mix(fan.x, fan.y, fid2);
  // (…from his ring at about this distance out — a little nearer in or further — so that no ring here is all one colour)
  float qr = clamp(rk / R + (fid - 0.5) * 0.16 * smoothstep(0.0, 0.3, rk / R), 0.0, 1.1);
  vec3 c = cool(skyAt(P.xy + qr * P.z * vec2(cos(ph), sin(ph) * uTan.x / uTan.y), 2.5), P.w) * mix(0.70, 1.34, fid);
  if (B.w > 0.5) {
    // (one of the canvas's own: where its rings lie on the canvas, a stroke is the colour of the canvas under its middle)
    float thm = ((sc + 0.5 - off) / nk - 0.5) * 6.2831853;
    float wm = 1.0 + 0.07 * sin(3.0 * thm + B.y * 5.0) + 0.045 * sin(5.0 * thm - B.y * 8.0) + 0.03 * sin(2.0 * thm + B.y);
    vec3 e = normalize(cross(A.xyz, vec3(0.0, 1.0, 0.0))), n = cross(e, A.xyz);
    vec3 dm = normalize(A.xyz + (e * cos(thm) + n * sin(thm)) * (rk / wm));
    if (-dm.z > 0.05) {
      vec2 cm = canvasOf(dm);
      vec2 o = max(max(vec2(0.012, uSkyFoot.x) - cm, cm - vec2(0.988, uSkyFoot.y)), 0.0);
      float w = 1.0 - smoothstep(0.0, 0.03, max(o.x, o.y));
      if (w > 0.0) c = mix(c, skyAt(cm, 2.5), w);
    }
  }
  plain = c;
  lf = laid(c, sx - sc, rr - k, fid, mix(0.72, 1.0, fid2));
  return true;
}
vec3 strokeSky2(vec3 d) {
  float az = atan(d.x, -d.z), el = asin(clamp(d.y, -1.0, 1.0));
  float psi = el + 0.045 * sin(az * 4.0 + el * 5.0 + 0.7) + 0.024 * sin(az * 9.0 - el * 9.0 + 2.1) + 0.011 * sin(az * 17.0 + el * 13.0 + uTime * 0.05);
  int best = -1;
  float bestK = 1.2;
  vec2 bxy = vec2(0.0);
  for (int i = 0; i < NF; i++) {
    if (i >= uFeatN) break;
    vec4 A = uFeatA[i];
    if (dot(d, A.xyz) < uFeatC[i]) continue;
    vec3 e = normalize(cross(A.xyz, vec3(0.0, 1.0, 0.0))), n = cross(e, A.xyz);
    vec2 xy = vec2(dot(d, e), dot(d, n));
    float r = length(xy), R = A.w, a = R * 0.80;
    // (the wind parts round every one of them like water round a stone)
    psi -= xy.y * a * a / max(r * r, a * a * 0.45) * (1.0 - smoothstep(R * 1.9, R * 3.0, r));
    float k = r / R;
    if (k < bestK) { bestK = k; best = i; bxy = xy; }
  }
  vec2 cuv = vec2(0.5);
  float far = 9.0, gIn = 0.0;
  if (-d.z > 0.05) {
    cuv = canvasOf(d);
    vec2 o = max(max(vec2(0.008) - cuv, cuv - vec2(0.992)), 0.0) * vec2(1.0, uTan.y / uTan.x);
    far = length(o);
    gIn = 1.0 - smoothstep(0.0, 0.10, far);
  }
  vec3 fa, fb;
  vec4 la = wind2(psi, az, cuv, gIn, far, 0.0, fa);
  vec4 lb = wind2(psi, az, cuv, gIn, far, 1.0, fb);
  // (what shows between strokes: his sky at that height, read broadly — on the canvas, the canvas there — and a
  // little darker: paint under paint. It has no edges of its own: given each stroke's colour, every stroke stood
  // in a box of it.)
  float vEl = 0.5 + tan(clamp(el, -1.2, 1.2)) / (2.0 * uTan.y);
  vec3 ground = cool(skyAt(vec2(mix(uLot.x, uLot.y, 0.5 + 0.4 * sin(az * 3.0 + 1.3)), vEl), 6.0), 0.0);
  if (gIn > 0.0) ground = mix(ground, skyAt(cuv, 4.5), gIn);
  vec3 col = mix(uRamp[0], ground, 0.56);
  col = mix(col, la.rgb, la.a);
  col = mix(col, lb.rgb, lb.a);
  if (best >= 0) {
    vec4 lf, lg;
    vec3 fc, gc;
    // (under a star's or a whorl's rings: his rings at that distance out, read broadly — giving way to the sky's own
    // ground toward the rings' end, which is ragged)
    vec4 Fa = uFeatA[best], Fb = uFeatB[best];
    int fp = int(Fb.x + 0.5);
    vec4 P = uProto[fp];
    float q = length(bxy) / Fa.w, fm = 0.5 * (uProtoFan[fp].x + uProtoFan[fp].y);
    vec3 gr = cool(skyAt(P.xy + min(q, 1.1) * P.z * vec2(cos(fm), sin(fm) * uTan.x / uTan.y), 5.0), P.w);
    if (Fb.w > 0.5 && gIn > 0.0) gr = mix(gr, skyAt(cuv, 4.5), gIn);
    col = mix(col, mix(uRamp[0], gr, 0.56), 1.0 - smoothstep(0.62, 1.0, q));
    if (ring2(best, bxy, 0.0, lf, fc)) col = mix(col, lf.rgb, lf.a);
    if (ring2(best, bxy, 1.0, lg, gc)) col = mix(col, lg.rgb, lg.a);
  }
  return col;
}
vec3 strokeSky(vec3 d) {
  if (uSky2 > 0.5) return strokeSky2(d);
  float az = atan(d.x, -d.z), el = asin(clamp(d.y, -1.0, 1.0));
  // (the lines the wind is painted along: never level)
  float psi = el + 0.045 * sin(az * 4.0 + el * 5.0 + 0.7) + 0.024 * sin(az * 9.0 - el * 9.0 + 2.1) + 0.011 * sin(az * 17.0 + el * 13.0 + uTime * 0.05);
  vec2 cuv = vec2(0.5);
  float far = 9.0, gIn = 0.0;
  if (-d.z > 0.05) {
    cuv = vec2(0.5 + d.x / -d.z / (2.0 * uTan.x), 0.5 + d.y / -d.z / (2.0 * uTan.y));
    vec2 o = max(max(vec2(0.008) - cuv, cuv - vec2(0.992)), 0.0) * vec2(1.0, uTan.y / uTan.x);
    far = length(o);
    gIn = 1.0 - smoothstep(0.02, 0.34, far);
  }
  float big = vn(d.xz * 1.9 + d.y * 1.3 + 4.0);
  float lumBase = uStroke.w - 0.08 * smoothstep(0.15, 1.2, el) + uStroke.z * (big - 0.5);
  vec3 fa, fb;
  vec4 la = skyStroke(psi, az, cuv, gIn, far, lumBase, 0.0, fa);
  vec4 lb = skyStroke(psi, az, cuv, gIn, far, lumBase, 1.0, fb);
  // (what shows between strokes: dark, out in the plain sky; on the canvas and beside it nearly the strokes' own colour)
  vec3 col = mix(mix(uRamp[0] * 0.7, fa * 0.55, 0.6), fa * 0.90, gIn);
  col = mix(col, la.rgb, la.a);
  col = mix(col, lb.rgb, lb.a);
  return col;
}
void main() {
  vec3 d = normalize(vDir);
  float aH = atan(uTan.x);
  float a = atan(d.x, -d.z);
  float ca = cos(clamp(a, -aH, aH));
  float e = atan(d.y, max(length(d.xz), 1e-4) * ca);
  vec2 uv = vec2(0.5 + past(a, uTan.x) / (2.0 * uTan.x), 0.5 + past(e, uTan.y) / (2.0 * uTan.y)) + uShift;
  // (past its edge the picture is turned over and laid down again, and again: folded here, a hair inside the
  // scan's own edge, where the canvas is still canvas and not the shadow of its frame)
  vec2 fold = abs(mod(uv + 1.0, 2.0) - 1.0);
  vec2 T = mix(uInset, vec2(1.0) - uInset, fold);
  if (uPainted > 0.5 && uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) T = uv;
  vec3 c = max(paint(T, uv), uFloor) * uGain;
  if (uMirrorOn > 0.5) {
    float m = texture2D(tMirror, vec2(fold.x, 0.5)).r;
    vec3 cm = max(paint(vec2(T.x, min(2.0 * m - T.y, 0.996)), uv), uFloor) * uGain;
    c = mix(c, cm, uMirror * (1.0 - smoothstep(m - 0.004, m, T.y)));
  }
  vec2 lo = (uWin.xy - uv) / max(uFeather, vec2(1e-4)), hi = (uv - uWin.zw) / max(uFeather, vec2(1e-4));
  float out1 = clamp(max(max(lo.x, hi.x), max(lo.y, hi.y)), 0.0, 1.0);
  out1 = out1 * out1 * (3.0 - 2.0 * out1);
  vec3 over = uHaze;
  if (uFillOn > 3.5) {
    // (more of his sky, as he painted it, all the way round to the picture's other side: a strip quilted from the
    // picture's own sky, each piece from the height it lies at — how far round a place is, from the picture's right
    // edge, says where along the strip it is; its height on the picture, how far up it)
    float ar = atan(d.x, -d.z), round2 = 6.2831853 - 2.0 * aH;
    float an = (ar < -aH ? ar + 6.2831853 : ar) - aH;
    vec3 ddx = dFdx(d), ddy = dFdy(d);
    float r2 = max(dot(d.xz, d.xz), 1e-6), k = uRound.y / round2;
    vec2 da = vec2(-d.z * ddx.x + d.x * ddx.z, -d.z * ddy.x + d.x * ddy.z) / r2 * k;
    float tv = uv.y > 1.0 ? 2.0 - uv.y : uv.y, sv = (tv - uRound.x) / (1.0 - uRound.x);
    vec2 dv = vec2(dFdx(uv.y), dFdy(uv.y)) / (1.0 - uRound.x);
    over = max(dec(textureGrad(tRound, vec2(an * k, clamp(sv, 0.003, 0.997)), vec2(da.x, dv.x), vec2(da.y, dv.y)).rgb), uFloor) * uGain;
    // (and the picture gives way to it a patch at a time, never one seen through the other — and of the picture
    // turned over past its sides no more is shown than a ragged hem: beyond that it is all the strip)
    float th = 0.15 + 0.7 * vn(uv * vec2(31.0, 23.0));
    out1 = smoothstep(th - 0.08, th + 0.08, max(out1, max(-uv.x, uv.x - 1.0) / 0.03));
  } else if (uFillOn > 2.5) {
    over = scatter(uFill, uv);
  } else if (uFillOn > 0.5) {
    // (more sky, of his own painting: the patch laid edge to edge at the picture's own scale — and, wherever one
    // lay has an edge, another laid half a patch along and across shows instead, so no edge is seen)
    vec2 span = uFill.zw - uFill.xy;
    vec2 fq = (uv - uFill.xy) / span;
    if (uFillOn > 1.5) {
      // (…or turned over at each edge to meet itself: a sky of stars does not show that it is its own mirror)
      over = paint(uFill.xy + span * mix(vec2(0.01), vec2(0.99), abs(mod(fq + 1.0, 2.0) - 1.0)), uv) * uGain;
    } else {
      vec2 fa = fract(fq), fb = fract(fq + 0.5);
      vec2 fe = abs(fa - 0.5) * 2.0;
      vec3 ca = paint(uFill.xy + span * mix(vec2(0.02), vec2(0.98), fa), uv);
      vec3 cb = paint(uFill.xy + span * mix(vec2(0.02), vec2(0.98), fb), uv);
      over = mix(ca, cb, smoothstep(0.5, 0.92, max(fe.x, fe.y))) * uGain;
    }
  }
  // (below the line where the picture's sky meets its ground: the haze — or more of the ground, likewise in pieces)
  vec3 low = uFillLowOn > 0.5 ? scatter(uFillLow, uv) : uHazeLow;
  vec3 haze = mix(low, over, smoothstep(uHorizon.x - uHorizon.y, uHorizon.x + uHorizon.y, d.y));
  vec3 seen = mix(c, haze, out1);
  if (uStrokes > 0.5) {
    bool inC = uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0;
    float edge = inC ? min(min(uv.x - 0.008, 0.992 - uv.x), (0.992 - uv.y) * uTan.y / uTan.x) : -1.0;
    float wScan = inC ? uScan * smoothstep(0.0, uMargin.x + uMargin.y * vn(d.xy * 6.0 + 2.0), edge) * (1.0 - out1) : 0.0;
    seen = mix(strokeSky(d), c, wScan);
    seen = mix(low, seen, smoothstep(uHorizon.x - uHorizon.y, uHorizon.x + uHorizon.y, d.y));
  }
  gl_FragColor = vec4(uPainted > 0.5 ? unpost(seen) : seen, 1.0);
}
`;

var maxFeatures = 44;

var defaultSkyArrays = {
    A: Array.from({ length: maxFeatures }, () => new Vector4(0, -1, 0, 0.01)),
    C: Array(maxFeatures).fill(2),
    P: Array.from({ length: 6 }, () => new Vector4(0.5, 0.5, 0.1, 0)),
    F: Array.from({ length: 6 }, () => new Vector2(0, 1)),
  };

function parseSkyFeatures(e, t, n) {
  let r = (e, r) => new Vector3((e - 0.5) * 2 * t, (r - 0.5) * 2 * n, -1).normalize(),
    i = createRng(e.seed ?? 1890),
    a = [],
    o = [],
    s = [];
  e.own.forEach((e, t) => {
    let n = r(e.at[0], e.at[1]);
    o.push(new Vector4(e.at[0], e.at[1], e.reach, +!!e.warm)),
      s.push(new Vector2((e.fan[0] * Math.PI) / 180, (e.fan[1] * Math.PI) / 180)),
      a.push({
        dir: n,
        R: n.angleTo(r(e.at[0] + e.reach, e.at[1])),
        proto: t,
        own: 1,
        spin: e.spin ?? (t % 2 ? 0.8 : -0.8),
      });
  });
  let c = Math.atan(t),
    l = Math.atan(n),
    u = Math.PI / 180;
  for (let [t, n, r, o, s, d] of e.more || [])
    for (let e = 0; e < o && a.length < maxFeatures; e++)
      for (let e = 0; e < 400; e++) {
        let e = (i() * 2 - 1) * Math.PI,
          o = Math.asin(Math.sin(s * u) + (Math.sin(d * u) - Math.sin(s * u)) * i()),
          f = n + (r - n) * i();
        if (Math.abs(e) < c + f * 0.9 && o < l + f * 0.6) continue;
        let p = new Vector3(Math.sin(e) * Math.cos(o), Math.sin(o), -Math.cos(e) * Math.cos(o));
        if (!a.some((e) => e.dir.angleTo(p) < (e.R + f) * 0.84)) {
          a.push({ dir: p, R: f, proto: t, own: 0, spin: (i() < 0.5 ? -1 : 1) * (0.5 + 0.7 * i()) });
          break;
        }
      }
  for (; o.length < 6; ) o.push(new Vector4(0.5, 0.5, 0.1, 0)), s.push(new Vector2(0, 1));
  let d = [],
    f = [],
    p = [];
  for (let e = 0; e < maxFeatures; e++) {
    let t = a[e];
    d.push(t ? new Vector4(t.dir.x, t.dir.y, t.dir.z, t.R) : new Vector4(0, -1, 0, 0.01)),
      f.push(t ? new Vector4(t.proto, i() * 10, t.spin, t.own) : new Vector4(0, 0, 0, 0)),
      p.push(t ? Math.cos(Math.min(t.R * 3.05, Math.PI)) : 2);
  }
  return { n: a.length, A: d, B: f, C: p, protos: o, fans: s, list: a };
}

function buildSky(
  e,
  {
    yaw: t = 0,
    pitch: n = 0,
    vfov: r,
    aspect: i,
    win: a = [-1e3, -1e3, 1e3, 1e3],
    feather: o = [0.25, 0.25],
    haze: s = [0.02, 0.03, 0.09],
    hazeLow: c = null,
    fill: l = null,
    fillFold: u = !1,
    fillScatter: d = !1,
    gain: f = 1,
    floor: p = [0, 0, 0],
    fillLow: m = null,
    horizon: h = [-0.04, 0.06],
    flowGate: g = [0, 0],
    inset: _ = [0.006, 0.006],
    flow: v = null,
    flowAmp: y = 0.009,
    flowRate: b = 0.17,
    wind: x = [1, 0.2],
    round: S = null,
    tone: C = null,
    mirror: w = null,
    strokes: T = null,
  },
) {
  let E = Math.tan(r / 2),
    D = new Matrix4().makeRotationFromEuler(new Euler(n, -t, 0, `YXZ`)),
    FORMAT_1029 = T && T.feats ? parseSkyFeatures(T.feats, E * i, E) : null,
    k = new ShaderMaterial({
      vertexShader: skyVertexShader,
      fragmentShader: skyFragmentShader,
      uniforms: {
        tMap: { value: e },
        uPose: { value: new Matrix3().setFromMatrix4(D).transpose() },
        uTan: { value: new Vector2(E * i, E) },
        uWin: { value: new Vector4(...a) },
        uFeather: { value: new Vector2(...o) },
        uHaze: { value: new Color(...s) },
        uHazeLow: { value: new Color(...(c || s)) },
        uFill: { value: new Vector4(...(l || [0, 0, 1, 1])) },
        uFillOn: { value: S ? 4 : l ? (d ? 3 : u ? 2 : 1) : 0 },
        tRound: { value: S ? S.map : null },
        uRound: { value: new Vector2(S ? S.from : 0, S ? S.turns : 1) },
        uGain: { value: f },
        uFillLow: { value: new Vector4(...(m || [0, 0, 1, 1])) },
        uFillLowOn: { value: +!!m },
        uHorizon: { value: new Vector2(...h) },
        uFlowGate: { value: new Vector2(...g) },
        uFloor: { value: new Color(...p) },
        uTime: { value: 0 },
        uLive: { value: 0 },
        uShift: { value: new Vector2(0, 0) },
        tFlow: { value: v },
        uFlowOn: { value: +!!v },
        uFlowAmp: { value: y },
        uFlowRate: { value: b },
        uWind: { value: new Vector2(...x) },
        uInset: { value: new Vector2(..._) },
        uPainted: { value: +!!C },
        tMirror: { value: w },
        uMirrorOn: { value: +!!w },
        uMirror: { value: 0 },
        uStrokes: { value: +!!T },
        uScan: { value: T ? (T.scan ?? 0.8) : 1 },
        uRamp: {
          value: (T
            ? T.ramp
            : [
                [0, 0, 0],
                [0, 0, 0],
                [0, 0, 0],
                [0, 0, 0],
                [0, 0, 0],
              ]
          ).map((e) => new Vector3(...e)),
        },
        uRampMean: { value: new Vector3(...(T ? T.mean : [1, 1, 1])) },
        uStroke: { value: new Vector4(T?.row ?? 0.0062, T?.long ?? 0.056, T?.wander ?? 0.46, T?.level ?? 0.46) },
        uSkyFlow: { value: T?.flow ?? 0.012 },
        uSkyFoot: { value: new Vector2(T?.foot ?? 0.012, T?.top ?? 0.988) },
        uMargin: { value: new Vector2(...(T?.margin ?? [0.05, 0.11])) },
        uLot: { value: new Vector2(...(T?.lot ?? [0.03, 0.97])) },
        uSky2: { value: +!!FORMAT_1029 },
        uFeatN: { value: FORMAT_1029 ? FORMAT_1029.n : 0 },
        uFeatA: { value: FORMAT_1029 ? FORMAT_1029.A : defaultSkyArrays.A },
        uFeatB: { value: FORMAT_1029 ? FORMAT_1029.B : defaultSkyArrays.A },
        uFeatC: { value: FORMAT_1029 ? FORMAT_1029.C : defaultSkyArrays.C },
        uProto: { value: FORMAT_1029 ? FORMAT_1029.protos : defaultSkyArrays.P },
        uProtoFan: { value: FORMAT_1029 ? FORMAT_1029.fans : defaultSkyArrays.F },
        uExposure: C ? C.uExposure : { value: 1 },
        uSaturation: C ? C.uSaturation : { value: 1 },
        uContrast: C ? C.uContrast : { value: 0 },
        uHdrPeak: C ? C.uHdrPeak : { value: 1 },
      },
      side: 1,
      depthWrite: !0,
      depthTest: !0,
    }),
    A = new Mesh(new SphereGeometry(380, 48, 24), k);
  return (A.frustumCulled = !1), (A.renderOrder = 50), { mesh: A, uniforms: k.uniforms, tanV: E, aspect: i };
}

function buildGlowMesh(e, t = 256) {
  let n = new Float32Array(t * 12),
    r = new Float32Array(t * 8),
    i = new Float32Array(t * 16),
    a = new Float32Array(t * 12),
    o = new Uint16Array(t * 6);
  for (let e = 0; e < t; e++) {
    for (let t = 0; t < 4; t++)
      (r[(e * 4 + t) * 2] = t === 0 || t === 3 ? -1 : 1), (r[(e * 4 + t) * 2 + 1] = t < 2 ? -1 : 1);
    let t = e * 4,
      n = e * 6;
    (o[n] = t),
      (o[n + 1] = t + 1),
      (o[n + 2] = t + 2),
      (o[n + 3] = t),
      (o[n + 4] = t + 2),
      (o[n + 5] = t + 3);
  }
  let s = new BufferGeometry(),
    c = new BufferAttribute(n, 3),
    l = new BufferAttribute(i, 4),
    u = new BufferAttribute(a, 3);
  c.setUsage(StaticDrawUsage),
    l.setUsage(StaticDrawUsage),
    u.setUsage(StaticDrawUsage),
    s.setAttribute(`position`, c),
    s.setAttribute(`aCorner`, new BufferAttribute(r, 2)),
    s.setAttribute(`aGlow`, l),
    s.setAttribute(`color`, u),
    s.setIndex(new BufferAttribute(o, 1));
  let d = new Mesh(s, e);
  (d.frustumCulled = !1), (d.renderOrder = 62);
  let f = 0;
  return {
    mesh: d,
    begin() {
      f = 0;
    },
    put(e, r, o, s, c, l = 1, u = 5, d = 0) {
      if (!(f >= t)) {
        for (let t = 0; t < 4; t++) {
          let p = f * 4 + t;
          (n[p * 3] = e),
            (n[p * 3 + 1] = r),
            (n[p * 3 + 2] = o),
            (i[p * 4] = s),
            (i[p * 4 + 1] = d),
            (i[p * 4 + 2] = u),
            (i[p * 4 + 3] = l),
            (a[p * 3] = c[0]),
            (a[p * 3 + 1] = c[1]),
            (a[p * 3 + 2] = c[2]);
        }
        f++;
      }
    },
    end() {
      s.setDrawRange(0, f * 6), (c.needsUpdate = !0), (l.needsUpdate = !0), (u.needsUpdate = !0);
    },
  };
}

var dabVertexShader = `
attribute vec2 aCorner;
attribute vec4 aDab;       // length (m), width (m), angle (radians, in the picture plane), opacity
attribute vec3 color;
attribute float aSeed;
varying vec2 vC;
varying vec3 vColor;
varying vec2 vInfo;
void main() {
  vec4 mv = viewMatrix * vec4(position, 1.0);
  float c = cos(aDab.z), s = sin(aDab.z);
  vec2 o = aCorner * aDab.xy * 0.5;
  mv.xy += vec2(o.x * c - o.y * s, o.x * s + o.y * c);
  vC = aCorner;
  vColor = color;
  vInfo = vec2(aDab.w, aSeed);
  gl_Position = projectionMatrix * mv;
}
`;

var dabFragmentShader = `
precision highp float;
uniform vec3 uLight;       // what the day (or the night) does to a colour laid on it
varying vec2 vC;
varying vec3 vColor;
varying vec2 vInfo;
float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  float seed = vInfo.y;
  // the stroke: a long lozenge, its two ends torn where the brush came down and was lifted
  float rag = 0.10 * sin(vC.y * 9.0 + seed * 40.0) + 0.06 * sin(vC.y * 23.0 + seed * 90.0);
  float ends = 1.0 - smoothstep(0.72 + rag, 0.98 + rag, abs(vC.x));
  float belly = 1.0 - smoothstep(0.55, 1.0, abs(vC.y) / (1.0 - 0.35 * vC.x * vC.x));
  float a = ends * belly * vInfo.x;
  if (a < 0.01) discard;
  // bristle lines along it, and a ridge of thick paint down one side
  float row = floor((vC.y * 0.5 + 0.5) * 7.0);
  float streak = 0.82 + 0.36 * h(row + seed * 17.0);
  float ridge = 1.0 + 0.30 * smoothstep(0.1, 0.8, vC.y) - 0.18 * smoothstep(-0.1, -0.8, vC.y);
  gl_FragColor = vec4(vColor * uLight * streak * ridge, a);
}
`;

function buildDabMesh(e = 256, t = [1, 1, 1]) {
  let n = new Float32Array(e * 12),
    r = new Float32Array(e * 8),
    i = new Float32Array(e * 16),
    a = new Float32Array(e * 12),
    o = new Float32Array(e * 4),
    s = new Uint16Array(e * 6);
  for (let t = 0; t < e; t++) {
    for (let e = 0; e < 4; e++)
      (r[(t * 4 + e) * 2] = e === 0 || e === 3 ? -1 : 1), (r[(t * 4 + e) * 2 + 1] = e < 2 ? -1 : 1);
    let e = t * 4,
      n = t * 6;
    (s[n] = e),
      (s[n + 1] = e + 1),
      (s[n + 2] = e + 2),
      (s[n + 3] = e),
      (s[n + 4] = e + 2),
      (s[n + 5] = e + 3);
  }
  let c = new BufferGeometry(),
    l = new BufferAttribute(n, 3),
    u = new BufferAttribute(i, 4),
    d = new BufferAttribute(a, 3),
    f = new BufferAttribute(o, 1);
  for (let e of [l, u, d, f]) e.setUsage(StaticDrawUsage);
  c.setAttribute(`position`, l),
    c.setAttribute(`aCorner`, new BufferAttribute(r, 2)),
    c.setAttribute(`aDab`, u),
    c.setAttribute(`color`, d),
    c.setAttribute(`aSeed`, f),
    c.setIndex(new BufferAttribute(s, 1));
  let p = new ShaderMaterial({
      vertexShader: dabVertexShader,
      fragmentShader: dabFragmentShader,
      uniforms: { uLight: { value: new Color(...t) } },
      transparent: !0,
      depthWrite: !1,
    }),
    m = new Mesh(c, p);
  (m.frustumCulled = !1), (m.renderOrder = 58);
  let h = 0;
  return {
    mesh: m,
    uniforms: p.uniforms,
    begin() {
      h = 0;
    },
    put(t, r, s, c, l, u, d, f = 1, p = 0) {
      if (!(h >= e)) {
        for (let e = 0; e < 4; e++) {
          let m = h * 4 + e;
          (n[m * 3] = t),
            (n[m * 3 + 1] = r),
            (n[m * 3 + 2] = s),
            (i[m * 4] = c),
            (i[m * 4 + 1] = l),
            (i[m * 4 + 2] = u),
            (i[m * 4 + 3] = f),
            (a[m * 3] = d[0]),
            (a[m * 3 + 1] = d[1]),
            (a[m * 3 + 2] = d[2]),
            (o[m] = p);
        }
        h++;
      }
    },
    end() {
      c.setDrawRange(0, h * 6),
        (l.needsUpdate = !0),
        (u.needsUpdate = !0),
        (d.needsUpdate = !0),
        (f.needsUpdate = !0);
    },
  };
}

function bikeDefaults() {
  return {
    x: 0,
    y: 0,
    z: 0,
    heading: -Math.PI / 2,
    wheel: 0,
    crank: 0,
    steer: 0,
    lean: 0,
    pitch: 0,
    bob: 0,
    air: 0,
    speed: 0,
    wings: !1,
    flying: !1,
    climb: !1,
    flap: 0,
    sprint: !1,
    squash: 0,
    hyper: 0,
    spin: 0,
    flip: 0,
    whip: 0,
    trickPose: 0,
    bail: !1,
    look: 0,
    cheer: !1,
    grab: 0,
    walk: !1,
    stride: 0,
    park: null,
    ground: 0,
  };
}

function updateBikePose(e, t, n, r = null, i = 0) {
  if (
    (e.root.position.set(t.x, t.y, t.z),
    (e.root.rotation.y = -t.heading),
    (t.dt = n),
    e.pose(t),
    (e.shadow.position.y = (t.ground ?? t.y) - t.y + 0.03),
    r)
  ) {
    let e = Math.cos(t.heading),
      n = Math.sin(t.heading);
    r.uHeadPos.value.set(t.x + e * 0.7, t.y + 0.85, t.z + n * 0.7),
      r.uHeadDir.value.set(e, -0.16, n).normalize(),
      (r.uHeadPower.value = i);
  }
}

function walkFigure(e, t, n) {
  let r = 0;
  if (e.mode === 1) {
    let n = Math.max(Math.hypot(e.bx - e.ax, e.bz - e.az), 0.001) / Math.max(e.speed, 0.05),
      i = e.p1,
      a = Math.abs(e.p2),
      o = 2 * n + i + a,
      s = t / o + e.phase,
      c = (s - Math.floor(s)) * o;
    r = c < n ? c / n : c < n + i ? 1 : c < 2 * n + i ? 1 - (c - n - i) / n : 0;
  }
  return (
    (n.x = e.ax + (e.bx - e.ax) * r), (n.y = e.ay + (e.by - e.ay) * r), (n.z = e.az + (e.bz - e.az) * r), n
  );
}

var scratchVector = new Vector3();

function projectToScreen(e, t, n, r, i) {
  return (
    scratchVector.set(t, n, r).project(e),
    scratchVector.z > 1 || scratchVector.z < -1
      ? null
      : ((i.x = (scratchVector.x * 0.5 + 0.5) * window.innerWidth), (i.y = (-scratchVector.y * 0.5 + 0.5) * window.innerHeight), i)
  );
}

var bikeOrigin = { x: -1434, z: 1314 };

function buildTestHouse(e, t, n = {}, r = []) {
  let {
      w: i = 9,
      d: a = 7,
      face: o = `S`,
      stories: s = 2,
      style: c = `stucco`,
      lit: l = 0.6,
      shop: u = !1,
      wall: d = 0,
      roof: f = 0,
      seed: p = 0.37,
      chimney: m = !0,
      home: h = !1,
      hip: g = !1,
      gableFront: _ = !1,
      pitch: v = 0.9,
    } = t,
    y = bikeOrigin.x - i / 2,
    b = bikeOrigin.x + i / 2,
    x = bikeOrigin.z - a / 2,
    S = bikeOrigin.z + a / 2,
    C = (o === `N` || o === `S`) == !_ ? `x` : `z`,
    w = C === `x` ? a : i,
    T = heightAt(o === `W` ? y : o === `E` ? b : bikeOrigin.x, o === `N` ? x : o === `S` ? S : bikeOrigin.z),
    E = {
      x0: y,
      x1: b,
      z0: x,
      z1: S,
      face: o,
      ridge: C,
      stories: s,
      eave: s * 3 + 0.3,
      rise: Math.min((w / 2) * v, 6.5),
      baseY: T,
      seed: p,
      wall: d,
      roof: f,
      lit: l,
      shop: u,
      chimney: m,
      church: !1,
      style: c,
      roofType: g ? `hip` : `gable`,
    },
    D = new StreetBuilder(16384);
  D.reset(bikeOrigin.x, bikeOrigin.z, bikeOrigin.x, bikeOrigin.z),
    D.setLamps(r.map(([e, t, n, r]) => ({ wx: e, wy: t + T, wz: n, power: r }))),
    buildHouseMesh(D, E, { home: h, kind: `field` });
  let O = buildMesh(D, e);
  return O.position.set(n.x || 0, (n.y || 0) - T, n.z || 0), (O.rotation.y = n.yaw || 0), O;
}

function buildTestChurch(e, t, n = {}, r = []) {
  let {
      towerH: i = 11,
      spireH: a = 8,
      nave: o = 13,
      eave: s = 6.6,
      rise: c = 4.6,
      lit: l = 0.9,
      seed: u = 0.613,
    } = t,
    d = bikeOrigin.x,
    f = bikeOrigin.z,
    p = heightAt(d, f),
    m = { x0: d - 2.1, x1: d + 2.1, z0: f - 2.1, z1: f + 2.1 },
    h = {
      x0: m.x1 - 0.4,
      x1: m.x1 - 0.4 + o,
      z0: f - 4.3,
      z1: f + 4.3,
      face: `S`,
      ridge: `x`,
      stories: 1,
      eave: s,
      rise: c,
      baseY: p,
      seed: u,
      wall: 0,
      roof: 0,
      lit: l,
      shop: !1,
      chimney: !1,
      church: !0,
      style: `church`,
      roofType: `gable`,
    },
    g = {
      home: !0,
      kind: `field`,
      i: 0,
      j: -1,
      church: { tx: d, tz: f, baseY: p, towerH: i, spireH: a, tower: m, nave: h },
    },
    _ = new StreetBuilder(16384);
  _.reset(bikeOrigin.x, bikeOrigin.z, bikeOrigin.x, bikeOrigin.z),
    _.setLamps(r.map(([e, t, n, r]) => ({ wx: e, wy: t + p, wz: n, power: r }))),
    buildHouseMesh(_, h, g),
    buildChurch(_, g);
  let v = buildMesh(_, e);
  return v.position.set(n.x || 0, (n.y || 0) - p, n.z || 0), (v.rotation.y = n.yaw || 0), v;
}

function buildBike(e, t = 7) {
  let n = new Group(),
    r = e.dynMat(),
    i = createRng(t),
    a = hexToLinearRGB3(14263584),
    o = hexToLinearRGB3(9069592),
    s = hexToLinearRGB3(15123554),
    c = hexToLinearRGB3(1841692),
    l = hexToLinearRGB3(14077884),
    u = hexToLinearRGB3(10721926),
    d = hexToLinearRGB3(2761760),
    f = hexToLinearRGB3(4860952),
    p = (e, t = n) => {
      let i = new StreetBuilder(2048);
      (i.orient = !0), e(i);
      let a = buildMesh(i, r);
      return t.add(a), a;
    },
    m = (e, t, n = 1) => e.color(t).data(blockKinds.FIGURE, 0.4, n, 0),
    h = (e, t, n = 1.2) => e.color(t).data(blockKinds.PLAIN, 0.5, n, 0),
    g = (e, t, n, r) => ({ c: [0, t, e], u: [n, 0, 0], v: [0, r, 0] }),
    _ = (e, t, n, r, i) => {
      let a = t[1] - e[1],
        o = t[2] - e[2],
        s = Math.hypot(a, o) || 1;
      return { c: [0, e[1] + a * n, e[2] + o * n], u: [r, 0, 0], v: [0, (-o / s) * i, (a / s) * i] };
    },
    v = new Group();
  n.add(v),
    p((e) => {
      m(e, l, 1.5),
        buildLoft(
          e,
          [
            g(-2.2, 1.27, 0.09, 0.16),
            g(-2.04, 1.22, 0.25, 0.36),
            g(-1.7, 1.16, 0.32, 0.45),
            g(-1.15, 1.14, 0.35, 0.44),
            g(-0.66, 1.2, 0.34, 0.4),
            g(-0.32, 1.27, 0.3, 0.34),
            g(-0.1, 1.27, 0.12, 0.16),
          ],
          12,
          !0,
          !0,
        );
      for (let t of [-1, 1])
        buildEllipsoidShape(e, t * 0.2, 1.22, -0.5, 0.2, 0.3, 0.3, 8, 6), buildEllipsoidShape(e, t * 0.2, 1.2, -1.84, 0.16, 0.27, 0.22, 8, 6);
      let t = [0, 1.44, -1.9],
        n = [0, 2, -2.42],
        r = [0, 1.56, -2.86];
      buildLoft(
        e,
        [
          _(t, n, -0.15, 0.22, 0.36),
          _(t, n, 0.3, 0.18, 0.28),
          _(t, n, 0.7, 0.14, 0.2),
          _(t, n, 1.05, 0.11, 0.14),
        ],
        10,
        !0,
        !0,
      ),
        buildLoft(
          e,
          [
            _(n, r, -0.1, 0.1, 0.13),
            _(n, r, 0.35, 0.1, 0.13),
            _(n, r, 0.8, 0.075, 0.09),
            _(n, r, 1.02, 0.06, 0.07),
          ],
          10,
          !0,
          !0,
        );
      for (let t of [-0.065, 0.065]) buildTaperedTube(e, [t, 2.06, -2.4], [t * 1.4, 2.22, -2.45], 0.034, 0.012, 6);
      m(e, d, 1.2),
        buildTaperedTube(e, [0, 2.1, -2.36], [0, 1.66, -1.86], 0.055, 0.07, 6),
        buildTaperedTube(e, [0, 1.97, -2.5], [0, 1.82, -2.62], 0.035, 0.03, 5),
        h(e, f);
      for (let t = 0; t < 12; t++) {
        let n = (t / 12) * 6.2832,
          r = ((t + 1) / 12) * 6.2832;
        buildBox(
          e,
          Math.cos(n) * 0.31,
          1.3 + Math.sin(n) * 0.47,
          -1.96 - Math.sin(n) * 0.13,
          Math.cos(r) * 0.31,
          1.3 + Math.sin(r) * 0.47,
          -1.96 - Math.sin(r) * 0.13,
          0.055,
        );
      }
      for (let t = 0; t < 8; t++) {
        let n = (t / 8) * Math.PI,
          r = ((t + 1) / 8) * Math.PI;
        buildBox(
          e,
          Math.cos(n) * 0.375,
          1.14 + Math.sin(n) * 0.465,
          -1.25,
          Math.cos(r) * 0.375,
          1.14 + Math.sin(r) * 0.465,
          -1.25,
          0.04,
        );
      }
    }, v);
  let y = [];
  for (let [e, t, n] of [
    [-0.17, -1.86, 0],
    [0.17, -1.86, 0],
    [-0.18, -0.48, 1],
    [0.18, -0.48, 1],
  ]) {
    let r = new Group(),
      i = new Group();
    r.position.set(e, 1.06, t),
      i.position.set(0, -0.52, 0),
      v.add(r),
      r.add(i),
      p((e) => {
        m(e, n ? l : u, 1.3), buildTaperedTube(e, [0, 0.08, 0], [0, -0.52, 0], n ? 0.15 : 0.115, 0.06, 7);
      }, r),
      p((e) => {
        m(e, u, 1.1),
          buildTaperedTube(e, [0, 0, 0], [0, -0.46, 0], 0.056, 0.042, 6),
          m(e, d, 1),
          buildEllipsoidShape(e, 0, -0.5, -0.015, 0.058, 0.045, 0.07, 7, 4);
      }, i),
      y.push({ hip: r, knee: i, ph: e < 0 == !!n ? 0 : Math.PI });
  }
  let b = new Group();
  b.position.set(0, 1.36, -0.12),
    v.add(b),
    p((e) => {
      m(e, d, 1.2), buildTaperedTube(e, [0, 0, 0], [0, -0.62, 0.16], 0.065, 0.03, 6);
    }, b),
    p((e) => {
      let t = (t, n, r) => e.p(t, n, r);
      h(e, a, 1.6);
      for (let n of [-1, 1]) {
        let r = t(n * 0.72, 1, 0.92),
          i = t(n * 0.72, 1, 2.96),
          a = t(n * 0.82, 1.52, 2.96),
          o = t(n * 0.82, 1.52, 0.92);
        n > 0 ? e.quad(r, i, a, o, 0, 0, 2.04, 0.55) : e.quad(i, r, o, a, 0, 0, 2.04, 0.55);
      }
      e.quad(t(0.72, 1, 2.96), t(-0.72, 1, 2.96), t(-0.82, 1.52, 2.96), t(0.82, 1.52, 2.96), 0, 0, 1.5, 0.55),
        e.quad(
          t(-0.72, 1, 0.92),
          t(0.72, 1, 0.92),
          t(0.78, 1.34, 0.92),
          t(-0.78, 1.34, 0.92),
          0,
          0,
          1.5,
          0.36,
        ),
        e.quad(t(-0.72, 1, 2.96), t(0.72, 1, 2.96), t(0.72, 1, 0.92), t(-0.72, 1, 0.92), 0, 0, 1.5, 2.04),
        h(e, o, 1.2);
      for (let t of [-1, 1]) buildBox(e, t * 0.82, 1.54, 0.9, t * 0.82, 1.54, 2.98, 0.05);
      buildBox(e, -0.82, 1.54, 2.98, 0.82, 1.54, 2.98, 0.05), e.box(-0.74, 0.74, 1.02, 1.5, 1.5, 1.57);
      let n = (e, t) => [Math.cos(e) * 0.84, 1.52 + Math.sin(e) * 1.08, t];
      h(e, s, 2.2);
      for (let r = 0; r < 10; r++) {
        let i = (r / 10) * Math.PI,
          a = ((r + 1) / 10) * Math.PI,
          o = n(i, 1.42),
          s = n(a, 1.42),
          c = n(i, 3),
          l = n(a, 3);
        e.quad(
          t(...o),
          t(...c),
          t(...l),
          t(...s),
          0,
          r * 0.34,
          1.58,
          r * 0.34 + 0.34,
          1 - 0.12 * Math.cos(i),
          0.9,
          0.9,
          1 - 0.12 * Math.cos(a),
        ),
          e.tri(
            t(0, 1.56, 3),
            t(...c),
            t(...l),
            0.8,
            0.4,
            0.8 + Math.cos(i) * 0.8,
            1,
            0.8 + Math.cos(a) * 0.8,
            1,
            0.8,
            0.8,
            0.8,
          );
      }
      h(e, o, 1);
      for (let t of [1.42, 2.2, 3])
        for (let r = 0; r < 10; r++) {
          let i = n((r / 10) * Math.PI, t),
            a = n(((r + 1) / 10) * Math.PI, t);
          buildBox(e, ...i, ...a, 0.035);
        }
      h(e, o, 1.2);
      for (let t of [-1, 1]) buildBox(e, t * 0.66, 1.1, 0.95, t * 0.52, 1.5, -1.9, 0.045);
      h(e, c, 1), buildBox(e, -0.95, 0.76, 1.95, 0.95, 0.76, 1.95, 0.06);
      for (let t of [-1, 1])
        buildBox(e, t * 0.6, 1, 1.75, t * 0.6, 0.78, 1.95, 0.04), buildBox(e, t * 0.6, 1, 2.15, t * 0.6, 0.78, 1.95, 0.04);
      buildBox(e, 0.84, 1.5, 1, 1, 1.72, 1, 0.03),
        e.rgb(1, 0.8, 0.4).data(blockKinds.GLOW, 0, 2.6, 0),
        e.box(0.93, 1.07, 0.93, 1.07, 1.62, 1.84);
    });
  let x = [];
  for (let e of [-1, 1]) {
    let t = new Group();
    t.position.set(e * 0.97, 0.76, 1.95),
      n.add(t),
      p((e) => {
        h(e, o, 1.2);
        let t = 0.74;
        for (let n = 0; n < 18; n++) {
          let r = (n / 18) * 6.2832,
            i = ((n + 1) / 18) * 6.2832;
          buildBox(e, 0, Math.cos(r) * t, Math.sin(r) * t, 0, Math.cos(i) * t, Math.sin(i) * t, 0.06);
        }
        h(e, a, 1.2);
        for (let t = 0; t < 10; t++) {
          let n = (t / 10) * 6.2832;
          buildBox(e, 0, Math.cos(n) * 0.08, Math.sin(n) * 0.08, 0, Math.cos(n) * 0.72, Math.sin(n) * 0.72, 0.032);
        }
        h(e, c, 1), buildEllipsoidShape(e, 0, 0, 0, 0.08, 0.11, 0.11, 8, 5);
      }, t),
      x.push(t);
  }
  let S = new GlowBuilder(2);
  S.reset(0, 0), S.addLocal(1, 1.73, 1, 1.5, [1, 0.76, 0.34], 0.9, 0, 0.4);
  let C = new Mesh(S.build(), e.glowMat);
  (C.frustumCulled = !1), (C.renderOrder = 60);
  let w = new FigureBuilder(2048);
  w.reset(0, 0, 0, 0),
    w.figure([0, 1.08, 1.26, 0], [0, 1.08, -3, 0.2], [3, 0, 0, 0]),
    buildFigure(w, i, { seated: !0, kind: `worker` });
  let T = new Mesh(w.build(), e.walkerMat);
  (T.frustumCulled = !1), n.add(C, T);
  let E = 0;
  return {
    group: n,
    mat: r,
    front: 3.1,
    back: 3.1,
    side: 1.08,
    update(e, t) {
      E += e * Math.min(11, t * 1.3);
      let n = Math.min(1, t / 2);
      for (let n of x) n.rotation.x -= (t * e) / 0.74;
      for (let e of y) {
        let t = Math.sin(E + e.ph);
        (e.hip.rotation.x = t * 0.42 * n),
          (e.knee.rotation.x = -Math.max(0, Math.sin(E + e.ph + 1.1)) * 0.85 * n);
      }
      (v.position.y = Math.abs(Math.sin(E)) * 0.035 * n),
        (b.rotation.z = Math.sin(E * 0.5) * 0.25 * n),
        (b.rotation.x = 0.1 + 0.08 * n);
    },
    dispose() {
      n.traverse((e) => {
        e.geometry && e.geometry.dispose();
      }),
        r.dispose();
    },
  };
}

export { quantizeToGrid1, hallSignSlots, consoleError, buildEllipsoid, worldConstants, buildLoft, buildTube, BoxGeometry, buildHouse, getStreet, mergeUniforms, awningDepth, textureByteLength, buildLamp, XRController, MeshBuilder, warnOnce, Frustum, roofHeightAt, waitForSync, Float32BufferAttribute, buildProps, cloneUniforms, buildChurchTower, colorManagement, buildStreetGround, buildBox, buildHallInterior, cachedHash, buildStringLights, createCanvas, buildEllipsoidShape, wsUrl, buildDisc, isBlocked, getOutputColorSpace, buildVegetation, previousPowerOfTwo, getBlock, consoleLog, EventDispatcher, blockKinds, GlowBuilder, MultiFrustum, worldLayout, buildHouseMesh, smoothstep, buildGlowMesh, LINEAR_COLORSPACE, cachedCurve1, populateStreet, Uint16BufferAttribute, paintingFov, componentMap, spireWorldOffset, damp, BitField, cachedCurve3, hashInt3, buildChurch, smootherstep, hashFloat3, SRGB_LINEAR_COLORSPACE, quantizeToGrid2, buildArch, worldColors, angleDiff, SRGB_COLORSPACE2, createRng, heightAt, cachedCurve2, SRGB_COLORSPACE, lerp, probeFoot, consoleWarn, $a, buildMesh, churchWorldOffset, StreetBuilder, cachedCurve4, clamp, FigureBuilder, PlaneGeometry, landmarkAnchors, DEG2RAD, Uint32BufferAttribute, multiplayerDisabled, populatePlaza, TextureLoader, RAD2DEG, buildTree, createElementNS, walkFigure, buildScanPaint, updateBikePose, buildCutMesh, buildSky, hexToLinearRGB3, buildTestHouse, buildBike, bikeDefaults, buildFigure, buildBench, projectToScreen, buildTaperedTube, t as FORMAT_1001, l as LUMINANCE_FORMAT, D as FORMAT_1028, buildTestChurch, r as FORMAT_1003, buildDabMesh, h as FORMAT_1015, o as FORMAT_1006, StaticDrawUsage, Vector3, Vector4, Vector2, Matrix3, Matrix4, Group, Mesh, ShaderMaterial, DataTexture, BufferAttribute, BufferGeometry };
