/**
 * serve.mjs —— 「画中漫游 / PaintingWander」的本地静态服务器。零依赖，只用 Node 内置模块。
 *
 * 为什么要它：这个项目是纯 ES module 的静态站点，双击 index.html 走 file:// 协议
 * 会被浏览器的模块 CORS 策略直接拦死（"Cross origin requests are only supported for
 * protocol schemes: http, data…"）。所以必须有个 http 服务器。
 *
 * 为什么不直接用 `python -m http.server`：那个也行，但它对 .mjs / .webp 的 MIME
 * 类型不一定对，而且不是每台机器都装了 python。Node 一定有（项目本来就靠它跑联机）。
 *
 * 用法：
 *   node serve.mjs           # 8070 端口
 *   node serve.mjs 8092      # 指定端口
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.argv[2] || 8070);

// MIME 表：ES module 必须是 text/javascript，否则浏览器拒绝执行
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const server = http.createServer((req, res) => {
  let rel = decodeURIComponent((req.url || "/").split("?")[0]);
  if (rel.endsWith("/")) rel += "index.html";
  const abs = path.join(ROOT, rel);

  // 防止用 ../ 跳出根目录
  if (!abs.startsWith(ROOT)) {
    res.writeHead(403).end("forbidden");
    return;
  }

  fs.readFile(abs, (err, buf) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("404 " + rel);
      return;
    }
    res.writeHead(200, {
      "content-type": MIME[path.extname(abs).toLowerCase()] || "application/octet-stream",
      // 开发时不要缓存，改一行代码刷新就能看到
      "cache-control": "no-cache",
    });
    res.end(buf);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`画中漫游 PaintingWander  http://127.0.0.1:${PORT}/`);
  console.log("关掉这个窗口就停止服务。");
});
