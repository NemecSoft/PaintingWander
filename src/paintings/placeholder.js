/**
 * paintings/placeholder —— 没有真迹贴图时，现场用 canvas 画一张「示例画面」。
 *
 * 存在意义：框架要能切换画作，可《落霞孤鹜图》《千里江山图》《清明上河图》的真迹图片
 * 目前不在项目里。空着会让画框变黑，拿《星月夜》顶上又等于骗人，所以这里按每幅画的
 * 配色和构图特征程序化画一张示意图，明确在画廊里标注「示例画面，非真迹」。
 *
 * 这三张图只是占位，不是美术资产：等把真迹图片放进项目，只要把 presets.js 里对应的
 * canvas.url 填上，下面这些代码就自动不再被调用。
 *
 * 为什么用运行时 canvas 而不是生成图片文件：不用往仓库塞二进制，切换画作零构建步骤，
 * 而且生成出来是 data URL，TextureLoader 可以直接当图片加载。
 */

/** 固定种子的伪随机，保证每次刷新画出来的示例图一模一样。 */
function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** 纸/绢底：渐变 + 细颗粒，避免大面积纯色太像色块。 */
function paper(ctx, w, h, top, bottom, rnd, grain = 0.06) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = grain;
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w, y = rnd() * h, r = 0.5 + rnd() * 1.6;
    ctx.fillStyle = rnd() > 0.5 ? `#ffffff` : `#5a4a30`;
    ctx.fillRect(x, y, r, r);
  }
  ctx.restore();
}

/** 朱砂印章：右下角/左上角那块红，中国画没有它就不像中国画。 */
function seal(ctx, x, y, size) {
  ctx.save();
  ctx.fillStyle = `#a83226`;
  ctx.globalAlpha = 0.86;
  ctx.fillRect(x, y, size, size);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = `#f3e3c8`;
  ctx.lineWidth = Math.max(2, size * 0.055);
  ctx.strokeRect(x + size * 0.1, y + size * 0.1, size * 0.8, size * 0.8);
  ctx.font = `${Math.round(size * 0.3)}px "Songti SC", "SimSun", serif`;
  ctx.fillStyle = `#f3e3c8`;
  ctx.textAlign = `center`;
  ctx.textBaseline = `middle`;
  ctx.fillText(`画`, x + size * 0.34, y + size * 0.33);
  ctx.fillText(`游`, x + size * 0.66, y + size * 0.33);
  ctx.fillText(`漫`, x + size * 0.34, y + size * 0.68);
  ctx.fillText(`中`, x + size * 0.66, y + size * 0.68);
  ctx.restore();
}

/** 竖排题款：右上角一行小字。 */
function caption(ctx, x, y, lines, color = `#3a3126`, size = 26) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${size}px "Songti SC", "SimSun", "STSong", serif`;
  ctx.textAlign = `center`;
  ctx.textBaseline = `top`;
  lines.forEach((line, i) => {
    [...line].forEach((ch, j) => ctx.fillText(ch, x, y + i * (size * 1.15) + j * size * 1.2));
  });
  ctx.restore();
}

/** 一层山：给一组控制点画带渐变的多边形，可选金线勾边。 */
function ridge(ctx, w, points, fillTop, fillBottom, gold = 0) {
  const h = Math.max(...points.map((p) => p[1]));
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, fillTop);
  g.addColorStop(1, fillBottom);
  ctx.beginPath();
  ctx.moveTo(0, points[0][1]);
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.lineTo(w, h + 400);
  ctx.lineTo(0, h + 400);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  if (gold > 0) {
    ctx.save();
    ctx.globalAlpha = gold;
    ctx.strokeStyle = `#e8c063`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();
  }
}

/** 水面横纹：几条长短不一的淡线，模拟水波而不是一整块色。 */
function water(ctx, w, h, y0, color, rnd, count = 90) {
  ctx.save();
  ctx.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    const y = y0 + rnd() * (h - y0);
    const x = rnd() * w;
    const len = 30 + rnd() * 190;
    ctx.globalAlpha = 0.05 + rnd() * 0.22;
    ctx.lineWidth = 1 + rnd() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3 - rnd() * 5, x + len, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLuoxia(ctx, w, h) {
  const rnd = seeded(20261211);
  // 晚霞：由冷紫到暖橙再落到水面的金
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.66);
  sky.addColorStop(0, `#3b4468`);
  sky.addColorStop(0.32, `#a45a52`);
  sky.addColorStop(0.62, `#e79a58`);
  sky.addColorStop(1, `#f6d79a`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.66);
  // 落日与光晕
  const sx = w * 0.72, sy = h * 0.24;
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, w * 0.28);
  halo.addColorStop(0, `#fff3c999`);
  halo.addColorStop(1, `#fff3c900`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h * 0.66);
  ctx.beginPath();
  ctx.arc(sx, sy, w * 0.052, 0, Math.PI * 2);
  ctx.fillStyle = `#ffe9ad`;
  ctx.fill();
  // 霞云：一束束横向的淡笔
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const y = h * (0.08 + rnd() * 0.48), x = rnd() * w;
    const len = 120 + rnd() * 460;
    ctx.globalAlpha = 0.06 + rnd() * 0.16;
    ctx.fillStyle = rnd() > 0.5 ? `#ffd9a0` : `#6a5a76`;
    ctx.beginPath();
    ctx.ellipse(x, y, len / 2, 5 + rnd() * 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // 远山三层，越远越淡
  ridge(ctx, w, [[0, 0.56 * h], [0.16 * w, 0.50 * h], [0.31 * w, 0.55 * h], [0.52 * w, 0.47 * h], [0.72 * w, 0.54 * h], [w, 0.49 * h]], `#6d6a7b66`, `#6d6a7b22`);
  ridge(ctx, w, [[0, 0.61 * h], [0.2 * w, 0.57 * h], [0.4 * w, 0.60 * h], [0.6 * w, 0.55 * h], [0.82 * w, 0.60 * h], [w, 0.57 * h]], `#4d4655aa`, `#4d465533`);
  // 秋水
  const sea = ctx.createLinearGradient(0, h * 0.6, 0, h);
  sea.addColorStop(0, `#a67d6d`);
  sea.addColorStop(0.45, `#8a6a6a`);
  sea.addColorStop(1, `#4b4457`);
  ctx.fillStyle = sea;
  ctx.fillRect(0, h * 0.6, w, h * 0.4);
  water(ctx, w, h, h * 0.61, `#ffe6b8`, rnd, 120);
  // 孤鹜：一笔身体 + 两笔翅膀
  ctx.save();
  ctx.translate(w * 0.44, h * 0.31);
  ctx.strokeStyle = `#332a2c`;
  ctx.lineWidth = 6;
  ctx.lineCap = `round`;
  ctx.beginPath();
  ctx.moveTo(-42, -16);
  ctx.quadraticCurveTo(-14, -34, 0, -6);
  ctx.quadraticCurveTo(16, -34, 44, -14);
  ctx.stroke();
  ctx.fillStyle = `#332a2c`;
  ctx.beginPath();
  ctx.ellipse(2, 2, 15, 6, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // 左下角水阁与树影
  ctx.fillStyle = `#3a3034aa`;
  ctx.fillRect(w * 0.03, h * 0.56, w * 0.16, h * 0.02);
  ctx.fillRect(w * 0.05, h * 0.48, w * 0.12, h * 0.08);
  ctx.beginPath();
  ctx.moveTo(w * 0.02, h * 0.48);
  ctx.lineTo(w * 0.11, h * 0.42);
  ctx.lineTo(w * 0.20, h * 0.48);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const x = w * (0.20 + i * 0.012), y = h * (0.58 + rnd() * 0.02);
    ctx.fillRect(x, y - 40 - rnd() * 70, 3, 50 + rnd() * 70);
  }
  caption(ctx, w * 0.91, h * 0.06, [`落霞与孤鹜齐飞`], `#3b2c24`, 30);
  seal(ctx, w * 0.895, h * 0.30, 54);
  paper(ctx, w, h, `#ffffff00`, `#00000000`, seeded(1), 0.025);
}

function drawQianli(ctx, w, h) {
  const rnd = seeded(1113);
  paper(ctx, w, h, `#efe2bd`, `#e3d0a1`, rnd, 0.05);
  // 天空留白 + 远岫
  ridge(ctx, w, [[0, 0.30 * h], [0.12 * w, 0.25 * h], [0.24 * w, 0.31 * h], [0.38 * w, 0.22 * h], [0.52 * w, 0.30 * h], [0.7 * w, 0.24 * h], [0.86 * w, 0.30 * h], [w, 0.26 * h]], `#7fa9a0aa`, `#7fa9a033`, 0.2);
  // 群峰：三层石青石绿，逐层加深并描金
  ridge(ctx, w, [[0, 0.48 * h], [0.08 * w, 0.34 * h], [0.15 * w, 0.42 * h], [0.23 * w, 0.20 * h], [0.30 * w, 0.38 * h], [0.39 * w, 0.28 * h], [0.47 * w, 0.44 * h], [0.56 * w, 0.24 * h], [0.64 * w, 0.40 * h], [0.74 * w, 0.27 * h], [0.84 * w, 0.42 * h], [0.93 * w, 0.31 * h], [w, 0.45 * h]], `#3f8f86`, `#1d5a60`, 0.55);
  ridge(ctx, w, [[0, 0.62 * h], [0.1 * w, 0.50 * h], [0.2 * w, 0.58 * h], [0.31 * w, 0.40 * h], [0.4 * w, 0.55 * h], [0.52 * w, 0.44 * h], [0.62 * w, 0.57 * h], [0.73 * w, 0.42 * h], [0.83 * w, 0.56 * h], [0.93 * w, 0.46 * h], [w, 0.60 * h]], `#3b7f5c`, `#174a45`, 0.7);
  // 江水：留出蜿蜒的亮带
  const river = ctx.createLinearGradient(0, h * 0.6, 0, h);
  river.addColorStop(0, `#9dc2b4`);
  river.addColorStop(1, `#5f8f8a`);
  ctx.fillStyle = river;
  ctx.fillRect(0, h * 0.66, w, h * 0.34);
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = `#e9d9a8`;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.bezierCurveTo(w * 0.3, h * 0.62, w * 0.62, h * 0.86, w, h * 0.70);
  ctx.lineTo(w, h * 0.79);
  ctx.bezierCurveTo(w * 0.62, h * 0.95, w * 0.3, h * 0.71, 0, h * 0.81);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  water(ctx, w, h, h * 0.67, `#f2e3b4`, rnd, 110);
  // 山脚树丛与亭台
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, y = h * (0.56 + rnd() * 0.12);
    ctx.save();
    ctx.globalAlpha = 0.5 + rnd() * 0.4;
    ctx.fillStyle = rnd() > 0.5 ? `#123f38` : `#2b6a4c`;
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + rnd() * 7, 10 + rnd() * 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = `#8a5a2c`;
  ctx.fillRect(w * 0.66, h * 0.60, w * 0.055, h * 0.035);
  ctx.beginPath();
  ctx.moveTo(w * 0.65, h * 0.60);
  ctx.lineTo(w * 0.687, h * 0.575);
  ctx.lineTo(w * 0.73, h * 0.60);
  ctx.closePath();
  ctx.fillStyle = `#244a40`;
  ctx.fill();
  // 几叶小舟
  for (let i = 0; i < 5; i++) {
    const x = w * (0.12 + rnd() * 0.72), y = h * (0.76 + rnd() * 0.14);
    ctx.fillStyle = `#40352a`;
    ctx.beginPath();
    ctx.ellipse(x, y, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  caption(ctx, w * 0.93, h * 0.05, [`千里江山`], `#2f4438`, 32);
  seal(ctx, w * 0.915, h * 0.24, 52);
}

function drawQingming(ctx, w, h) {
  const rnd = seeded(1120);
  paper(ctx, w, h, `#e9dcb8`, `#d9c99f`, rnd, 0.07);
  // 远山淡淡一笔
  ridge(ctx, w, [[0, 0.22 * h], [0.18 * w, 0.18 * h], [0.34 * w, 0.23 * h], [0.55 * w, 0.17 * h], [0.74 * w, 0.22 * h], [w, 0.19 * h]], `#8b857266`, `#8b857211`);
  // 汴河：斜着穿过去的一条淡青带
  ctx.save();
  ctx.globalAlpha = 0.72;
  const river = ctx.createLinearGradient(0, h * 0.45, 0, h);
  river.addColorStop(0, `#b9c3ba`);
  river.addColorStop(1, `#9aa99c`);
  ctx.fillStyle = river;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.56);
  ctx.bezierCurveTo(w * 0.32, h * 0.44, w * 0.6, h * 0.76, w, h * 0.58);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  water(ctx, w, h, h * 0.55, `#6d7566`, rnd, 130);
  // 两岸屋舍：一排排淡墨瓦顶
  for (let row = 0; row < 3; row++) {
    const baseY = h * (0.38 + row * 0.085);
    for (let i = 0; i < 26; i++) {
      const x = w * (0.01 + i * 0.039 + (row % 2) * 0.012);
      const bw = 26 + rnd() * 30, bh = 22 + rnd() * 26;
      ctx.save();
      ctx.globalAlpha = 0.55 + rnd() * 0.3;
      ctx.fillStyle = `#d8cba8`;
      ctx.fillRect(x, baseY - bh, bw, bh);
      ctx.fillStyle = `#4d4738`;
      ctx.beginPath();
      ctx.moveTo(x - 5, baseY - bh);
      ctx.lineTo(x + bw / 2, baseY - bh - 12 - rnd() * 8);
      ctx.lineTo(x + bw + 5, baseY - bh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `#4d4738`;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x, baseY - bh, bw, bh);
      ctx.restore();
    }
  }
  // 虹桥：一道拱，上面密密麻麻的栏杆
  ctx.save();
  ctx.strokeStyle = `#4a4134`;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.68);
  ctx.quadraticCurveTo(w * 0.57, h * 0.50, w * 0.74, h * 0.68);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 0; i <= 34; i++) {
    const t = i / 34;
    const x = (1 - t) * (1 - t) * w * 0.42 + 2 * (1 - t) * t * w * 0.57 + t * t * w * 0.74;
    const y = (1 - t) * (1 - t) * h * 0.68 + 2 * (1 - t) * t * h * 0.50 + t * t * h * 0.68;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 12);
    ctx.stroke();
  }
  ctx.restore();
  // 柳树与人群：几个墨点就够，多了反而乱
  for (let i = 0; i < 14; i++) {
    const x = rnd() * w, y = h * (0.60 + rnd() * 0.30);
    ctx.strokeStyle = `#4b503c`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4, y - 34 - rnd() * 26);
    ctx.stroke();
    ctx.fillStyle = `#5d6144aa`;
    ctx.beginPath();
    ctx.ellipse(x + 4, y - 40, 16 + rnd() * 12, 10 + rnd() * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 150; i++) {
    const x = rnd() * w, y = h * (0.58 + rnd() * 0.36);
    ctx.fillStyle = `#3c382daa`;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + rnd() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  caption(ctx, w * 0.94, h * 0.05, [`清明上河`], `#3b3527`, 30);
  seal(ctx, w * 0.925, h * 0.24, 50);
}

/** 生成一张示例画的 data URL。kind 对应 presets.js 里的 canvas.placeholder。 */
export function makePlaceholder(kind, width = 1500, height = 1188) {
  const cv = document.createElement(`canvas`);
  cv.width = width;
  cv.height = height;
  const ctx = cv.getContext(`2d`);
  if (kind === `luoxia`) drawLuoxia(ctx, width, height);
  else if (kind === `qianli`) drawQianli(ctx, width, height);
  else drawQingming(ctx, width, height);
  return cv.toDataURL(`image/webp`, 0.9);
}
