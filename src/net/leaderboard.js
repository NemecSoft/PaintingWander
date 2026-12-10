/**
 * net/leaderboard —— 排行榜。
 *
 * 原作走 Vercel 函数（POST /api/leaderboard）读写的。静态站里这个接口不存在，
 * 请求会 404，代码按"连不上"处理：面板显示空列表，不影响游戏。
 * 行为与原作 dump 一致（dump 也是静态的，同样 404）。
 *
 * 要真接自己的后端，改这里的两处端点即可，字段是 { handle, score }。
 *
 * 来源：dump/assets/index-BvCXEYIL.js 第 21252–21436 行（已把 three 的压缩名还原）。
 */


import { note } from "../util/misc.js";

var boardUrl = `/api/leaderboard`,
  byId = (e) => document.getElementById(e),
  postScore = (e) =>
    fetch(boardUrl, {
      method: `POST`,
      headers: { "content-type": `application/json` },
      body: JSON.stringify(e),
      cache: `no-store`,
    }),
  avatarCache = new Map();

function appendAvatar(e) {
  let t = document.createElement(`span`);
  (t.className = `pic`), (t.textContent = (e.handle.replace(/_/g, ``)[0] || `@`).toUpperCase());
  let n = e.handle.toLowerCase(),
    r = avatarCache.get(n);
  if (r === !1) return t;
  let i = r ? [r] : [];
  r ||
    (e.avatar && i.push(e.avatar.replace(/_400x400(\.\w+)$/, `_bigger$1`)),
    i.push(`https://unavatar.io/x/${encodeURIComponent(e.handle)}?fallback=false`));
  let score = new Image();
  return (
    (score.alt = ``),
    (score.decoding = `async`),
    (score.referrerPolicy = `no-referrer`),
    (score.onload = () => {
      avatarCache.set(n, score.src), t.appendChild(score);
    }),
    (score.onerror = () => {
      let e = i.shift();
      e ? (score.src = e) : avatarCache.set(n, !1);
    }),
    (score.src = i.shift()),
    t
  );
}

function createBoard({ onAgain: e, onResume: t, onTop: n }) {
  let boardEl = byId(`board`),
    i = null,
    a = 0,
    mode = `view`,
    myHandle = ``,
    posting = !1,
    lastFetch = -1e9,
    reqSeq = 0;
  try {
    byId(`board-handle`).value = localStorage.getItem(`nightrider-handle`) || ``;
  } catch {}
  function renderRows(e, t) {
    let r = byId(`board-list`);
    (r.textContent = ``),
      e.slice(0, 25).forEach((e, t) => {
        let n = document.createElement(`li`);
        myHandle && e.handle.toLowerCase() === myHandle.toLowerCase() && (n.className = `me`);
        let token = document.createElement(`a`);
        (token.className = `row-link`),
          (token.href = `https://x.com/${encodeURIComponent(e.handle)}`),
          (token.target = `_blank`),
          (token.rel = `noopener noreferrer`),
          (token.title = `@${e.handle} on X`);
        let a = document.createElement(`span`);
        (a.className = `rank`), (a.textContent = String(t + 1));
        let o = document.createElement(`span`);
        (o.className = `who`), (o.textContent = `@${e.handle}`);
        let c = document.createElement(`span`);
        (c.className = `pts`),
          (c.textContent = Number(e.score).toLocaleString()),
          token.append(a, appendAvatar(e), o, c),
          n.appendChild(token),
          r.appendChild(n);
      }),
      byId(`board-empty`).classList.toggle(`hidden`, e.length > 0),
      (byId(`board-count`).textContent = t > e.length ? `${t.toLocaleString()} riders on the board` : ``),
      e.length && n && n(Number(e[0].score));
  }
  async function refresh() {
    if (performance.now() - lastFetch < 9e4) return !0;
    try {
      let e = await fetch(boardUrl, { cache: `no-store` });
      if (!e.ok) return !1;
      let t = await e.json();
      return renderRows(t.top || [], t.count || 0), !0;
    } catch {
      return !1;
    }
  }
  function say(e, t = !1) {
    let n = byId(`board-msg`);
    (n.textContent = e), n.classList.toggle(`bad`, t);
  }
  async function post() {
    if (posting || mode !== `finish`) return;
    let e = byId(`board-handle`).value.trim().replace(/^@+/, ``);
    if (!/^[A-Za-z0-9_]{1,15}$/.test(e))
      say(`An X handle is 1–15 letters, digits or underscores.`, !0), byId(`board-handle`).focus();
    else {
      (posting = !0), (byId(`board-post`).disabled = !0), say(`Posting…`);
      try {
        i || (await panel.start());
        let t = await postScore({ handle: e, score: a, token: i }),
          n = await t.json().catch(() => ({}));
        if (!t.ok || !n.ok) {
          say(n.message || `The score could not be posted. Try again in a moment.`, !0);
          return;
        }
        (myHandle = n.handle),
          (lastFetch = performance.now()),
          note(`score_posted`, { score: a }),
          (byId(`board-handle`).value = myHandle);
        try {
          localStorage.setItem(`nightrider-handle`, myHandle);
        } catch {}
        renderRows(n.top || [], n.count || 0),
          say(
            n.best > a
              ? `Posted. Your best stays ${n.best.toLocaleString()} — number ${n.rank} on the board.`
              : `Posted — you are number ${n.rank} on the board.`,
          ),
          boardEl.classList.add(`posted`);
      } catch {
        say(`The leaderboard could not be reached. Check your connection and try again.`, !0);
      } finally {
        (posting = !1), (byId(`board-post`).disabled = !1);
      }
    }
  }
  let onBack = () => (mode === `finish` ? t() : panel.close());
  byId(`board-form`).addEventListener(`submit`, (e) => {
    e.preventDefault(), post();
  }),
    byId(`board-again`).addEventListener(`click`, () => {
      panel.close(), e();
    }),
    byId(`board-back`).addEventListener(`click`, onBack),
    boardEl.addEventListener(`click`, (e) => {
      e.target === boardEl && mode === `view` && panel.close();
    }),
    byId(`board-handle`).addEventListener(`keydown`, (e) => {
      e.stopPropagation(), e.key === `Escape` && onBack();
    }),
    byId(`board-handle`).addEventListener(`keyup`, (e) => e.stopPropagation());
  let panel = {
    get open() {
      return !boardEl.classList.contains(`hidden`);
    },
    async start() {
      let e = ++reqSeq;
      i = null;
      for (let t = 0; t < 4 && e === reqSeq; t++) {
        try {
          let t = await postScore({ action: `start` });
          if (t.ok) {
            let n = (await t.json()).token;
            n && e === reqSeq && (i = n);
          }
        } catch {}
        if (i) return;
        await new Promise((e) => setTimeout(e, 4e3));
      }
    },
    refresh: refresh,
    show(e, t = 0) {
      (mode = e),
        (a = Math.max(0, Math.floor(t))),
        boardEl.classList.remove(`hidden`, `posted`),
        boardEl.classList.toggle(`finish`, mode === `finish`),
        (byId(`board-score`).textContent = a.toLocaleString()),
        (byId(`board-title`).textContent = mode === `finish` ? `Ride complete` : `Leaderboard`),
        (byId(`board-back`).textContent = mode === `finish` ? `Continue riding` : `Close`),
        say(``),
        refresh(),
        mode === `finish` && setTimeout(() => byId(`board-handle`).focus(), 60);
    },
    close() {
      boardEl.classList.add(`hidden`);
    },
  };
  return (
    refresh(),
    setInterval(() => {
      document.hidden || refresh();
    }, 12e4),
    panel
  );
}

export { boardUrl, byId, postScore, avatarCache, appendAvatar, createBoard };
