/**
 * util/misc —— 一串零碎工具 + Vercel 的访问统计 SDK。
 *
 * 统计部分（@vercel/analytics 2.0.1）是原样搬过来的，用于往 /_vercel/insights 上报页面与事件。
 * **重写版里没有启用它**：静态站没有 Vercel 边缘，那个路径永远 404，
 * 只会在控制台刷一行失败日志。注入点 `Jl()` 在 world/sky.js 里已被注释掉，
 * 要启用把那一行改回来即可（统计代码本身是完整的）。
 *
 * 其余是几个字符串/对象处理的小函数。Yl() 是 note(事件名, 属性) 的入口，
 * 关卡的埋点全走它，禁用后自然变成空操作。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 21128–21251 行（已把 three 的压缩名还原）。
 */


var ensureVaQueue = () => {
    window.va ||
      (window.va = function (...e) {
        window.vaq || (window.vaq = []), window.vaq.push(e);
      });
  },
  SDK_NAME = `@vercel/analytics`,
  SDK_VERSION = `2.0.1`;

function isBrowser() {
  return typeof window < `u`;
}

function defaultEnv() {
  return `production`;
}

function setEnvMode(e = `auto`) {
  e === `auto` ? (window.vam = defaultEnv()) : (window.vam = e);
}

function getEnvMode() {
  return (isBrowser() ? window.vam : defaultEnv()) || `production`;
}

function isProduction() {
  return getEnvMode() === `production`;
}

function isDevelopment() {
  return getEnvMode() === `development`;
}

function omitKey(e, { [e]: t, ...n }) {
  return n;
}

function sanitizeEventProps(e, t) {
  if (!e) return;
  let n = e,
    r = [];
  for (let [i, a] of Object.entries(e)) typeof a == `object` && a && (t.strip ? (n = omitKey(i, n)) : r.push(i));
  if (r.length > 0 && !t.strip)
    throw Error(
      `The following properties are not valid: ${r.join(`, `)}. Only strings, numbers, booleans, and null are allowed.`,
    );
  return n;
}

function getScriptSrc(e) {
  return e.scriptSrc
    ? ensureUrlPrefix(e.scriptSrc)
    : isDevelopment()
      ? `https://va.vercel-scripts.com/v1/script.debug.js`
      : e.basePath
        ? ensureUrlPrefix(`${e.basePath}/insights/script.js`)
        : `/_vercel/insights/script.js`;
}

function buildConfig(e, t) {
  let n = e;
  if (t)
    try {
      n = { ...JSON.parse(t)?.analytics, ...e };
    } catch {}
  setEnvMode(n.mode);
  let r = { sdkn: SDK_NAME + (n.framework ? `/${n.framework}` : ``), sdkv: SDK_VERSION };
  return (
    n.disableAutoTrack && (r.disableAutoTrack = `1`),
    n.viewEndpoint && (r.viewEndpoint = ensureUrlPrefix(n.viewEndpoint)),
    n.eventEndpoint && (r.eventEndpoint = ensureUrlPrefix(n.eventEndpoint)),
    n.sessionEndpoint && (r.sessionEndpoint = ensureUrlPrefix(n.sessionEndpoint)),
    isDevelopment() && n.debug === !1 && (r.debug = `false`),
    n.dsn && (r.dsn = n.dsn),
    n.endpoint ? (r.endpoint = n.endpoint) : n.basePath && (r.endpoint = ensureUrlPrefix(`${n.basePath}/insights`)),
    { beforeSend: n.beforeSend, src: getScriptSrc(n), dataset: r }
  );
}

function ensureUrlPrefix(e) {
  return e.startsWith(`http://`) || e.startsWith(`https://`) || e.startsWith(`/`) ? e : `/${e}`;
}

function injectScript(e = { debug: !0 }, t) {
  var n;
  if (!isBrowser()) return;
  let { beforeSend: r, src: i, dataset: a } = buildConfig(e, t);
  if (
    (ensureVaQueue(),
    r && ((n = window.va) == null || n.call(window, `beforeSend`, r)),
    document.head.querySelector(`script[src*="${i}"]`))
  )
    return;
  let o = document.createElement(`script`);
  o.src = i;
  for (let [e, t] of Object.entries(a)) o.dataset[e] = t;
  (o.defer = !0),
    (o.onerror = () => {
      let e = isDevelopment()
        ? `Please check if any ad blockers are enabled and try again.`
        : `Be sure to enable Web Analytics for your project and deploy again. See https://vercel.com/docs/analytics/quickstart for more information.`;
      console.log(`[Vercel Web Analytics] Failed to load script from ${i}. ${e}`);
    }),
    document.head.appendChild(o);
}

function trackEvent(e, t, n) {
  var r, i;
  if (!isBrowser()) {
    let e =
      "[Vercel Web Analytics] Please import `track` from `@vercel/analytics/server` when using this function in a server environment";
    if (isProduction()) console.warn(e);
    else throw Error(e);
  } else if (!t) (r = window.va) == null || r.call(window, `event`, { name: e, options: n });
  else
    try {
      let r = sanitizeEventProps(t, { strip: isProduction() });
      (i = window.va) == null || i.call(window, `event`, { name: e, data: r, options: n });
    } catch (e) {
      e instanceof Error && isDevelopment() && console.error(e);
    }
}

var isInitialized = !1;

function initAnalytics() {
  if (!isInitialized) {
    isInitialized = !0;
    try {
      injectScript();
    } catch {}
  }
}

function note(e, t) {
  if (isInitialized)
    try {
      trackEvent(e, t);
    } catch {}
}

export { ensureVaQueue, SDK_NAME, SDK_VERSION, isBrowser, defaultEnv, setEnvMode, getEnvMode, isProduction, isDevelopment, omitKey, sanitizeEventProps, getScriptSrc, buildConfig, ensureUrlPrefix, injectScript, trackEvent, isInitialized, initAnalytics, note };
