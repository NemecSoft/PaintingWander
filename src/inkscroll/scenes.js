/**
 * inkscroll/scenes —— 四幅中国画各自的「内容」。
 *
 * 底层（inkLine 的骨法笔画 + ink/motifs 的通用母题）是共用的，
 * 但每幅只挑自己该有的东西，构图、配色、人物、建筑、题句都各写各的。
 * 这里没有任何梵高世界的内容：没有旋涡短笔触、教堂、咖啡馆、柏树、
 * 麦田、星星、自行车、英文地名、那四个小游戏。
 *
 * 一层 = 一个视差速度。正交分层 = 散点透视，移步换景，不共用一个灭点。
 */
import { Group } from "../../vendor/three.module.js";
import { createInkMaterial } from "../tangyin/inkLine.js";
import {
  InkLayer, PAPER, INK, AZURE, MALACHITE, OCHRE, GOLD, CINNABAR, PEACH, WARM, CLOUD,
  P, wave, makeBackground, rand, cloud, mountain, stream, peach, rock, pavilion,
  ox, seatedScholar, npc, house, bridge, boat, pine, bamboo, willow,
} from "../ink/motifs.js";

const PERIOD = 27, COPIES = 5, VIEW_H = 18;
const SPECS = [
  { z: -40, parallax: 0.05, order: 10 },
  { z: -30, parallax: 0.16, order: 20 },
  { z: -20, parallax: 0.34, order: 30 },
  { z: -12, parallax: 0.55, order: 40 },
  { z: -6,  parallax: 0.80, order: 50 },
  { z: 0,   parallax: 0.00, order: 60 },
];

/** 中性线描行人白模：另外三幅的玩家还没定，先给一个可再造型的骨架，绝不 borrowed 自行车。 */
function plainWalker(L, cx, cy, s) {
  const ln = (pts, o = {}) => L.stroke(pts, { width: 0.055 * s, color: INK, ink: 0.26, dry: 0.6, seed: 7, ...o });
  L.stroke(P([cx - 0.3 * s, cy + 0.7 * s, cx + 0.3 * s, cy + 0.7 * s]), {
    width: 0.8 * s, color: [0.90, 0.90, 0.86], wash: 0.7, ink: 0.88, dry: 0.1, soft: true, seed: 8,
  });
  ln(P([cx - 0.24 * s, cy + 1.7 * s, cx, cy + 1.94 * s, cx + 0.24 * s, cy + 1.7 * s,
        cx + 0.22 * s, cy + 1.42 * s, cx, cy + 1.30 * s, cx - 0.22 * s, cy + 1.42 * s,
        cx - 0.24 * s, cy + 1.7 * s]), { width: 0.045 * s });
  ln(P([cx - 0.22 * s, cy + 1.32 * s, cx - 0.42 * s, cy + 0.4 * s, cx - 0.34 * s, cy - 0.7 * s]));
  ln(P([cx + 0.22 * s, cy + 1.32 * s, cx + 0.42 * s, cy + 0.4 * s, cx + 0.34 * s, cy - 0.7 * s]));
  ln(P([cx - 0.34 * s, cy - 0.7 * s, cx - 0.10 * s, cy - 1.1 * s, cx + 0.08 * s, cy - 1.1 * s]));
  ln(P([cx + 0.34 * s, cy - 0.7 * s, cx + 0.42 * s, cy - 1.1 * s, cx + 0.60 * s, cy - 1.1 * s]));
}

// ── 各幅专属的小母题（只在本文件用，不进公共库） ─────────────────────────
function bird(L, cx, cy, s, seed) {
  L.stroke(P([cx - 0.7 * s, cy, cx - 0.24 * s, cy + 0.18 * s, cx, cy + 0.06 * s,
              cx + 0.24 * s, cy + 0.18 * s, cx + 0.7 * s, cy]), {
    width: 0.055 * s, color: INK, ink: 0.18, dry: 0.6, seed,
  });
  L.stroke(P([cx, cy + 0.06 * s, cx + 0.05 * s, cy - 0.22 * s]), {
    width: 0.04 * s, color: INK, ink: 0.30, seed: seed + 1,
  });
}
function reeds(L, cx, cy, s, seed) {
  const r = rand(seed);
  for (let k = 0; k < 9; k++) {
    const x = cx + (k - 4) * 0.24 * s, h = (0.8 + r() * 0.9) * s, lean = (r() - 0.5) * 0.4 * s;
    L.stroke(P([x, cy, x + lean, cy + h]), {
      width: 0.035 * s, color: OCHRE, wash: 0.8, ink: 0.52, dry: 0.8, seed: seed + k,
    });
    L.stroke(P([x + lean, cy + h, x + lean + 0.16 * s, cy + h + 0.10 * s]), {
      width: 0.06 * s, color: [0.55, 0.40, 0.18], wash: 0.8, ink: 0.55, dry: 0.5, seed: seed + 20 + k,
    });
  }
}
function sail(L, cx, cy, s, seed) {
  L.stroke(P([cx - 0.5 * s, cy, cx + 0.55 * s, cy, cx + 0.36 * s, cy - 0.20 * s, cx - 0.36 * s, cy - 0.20 * s]), {
    width: 0.06 * s, color: INK, ink: 0.24, seed,
  });
  L.stroke(P([cx, cy, cx, cy + 0.85 * s]), { width: 0.04 * s, color: INK, ink: 0.28, seed: seed + 1 });
  L.stroke(P([cx + 0.02 * s, cy + 0.80 * s, cx + 0.46 * s, cy + 0.18 * s, cx + 0.02 * s, cy + 0.18 * s]), {
    width: 0.35 * s, color: [0.96, 0.90, 0.76], wash: 0.9, ink: 0.78, dry: 0.2, soft: true, seed: seed + 2,
  });
}
function archBridge(L, cx, cy, s, seed) {
  const w = 4.2 * s;
  const arc = P([cx - w, cy, cx - w * 0.55, cy + 0.75 * s, cx, cy + 1.05 * s,
                 cx + w * 0.55, cy + 0.75 * s, cx + w, cy]);
  L.stroke(arc, { width: 0.14 * s, color: OCHRE, wash: 0.85, ink: 0.50, dry: 0.3, soft: true, seed });
  L.stroke(arc, { width: 0.05 * s, color: INK, ink: 0.18, seed: seed + 1 });
  L.stroke(arc.map((p) => ({ x: p.x, y: p.y - 0.36 * s })), {
    width: 0.045 * s, color: INK, ink: 0.42, seed: seed + 2,
  });
  for (let k = -6; k <= 6; k++) {
    const t = (k + 6) / 12, x = cx - w + t * 2 * w, y = cy + 1.05 * s * Math.sin(t * Math.PI);
    L.stroke(P([x, y, x, y + 0.5 * s]), { width: 0.035 * s, color: INK, ink: 0.34, flat: true, seed: seed + 10 + k });
  }
  L.stroke(arc.map((p) => ({ x: p.x, y: p.y + 0.48 * s })), {
    width: 0.04 * s, color: CINNABAR, wash: 0.7, ink: 0.45, flat: true, seed: seed + 30,
  });
}
function stall(L, cx, cy, s, seed) {
  L.stroke(P([cx - 0.9 * s, cy, cx + 0.9 * s, cy]), { width: 0.08 * s, color: OCHRE, wash: 0.8, ink: 0.48, flat: true, seed });
  for (const dx of [-0.8, 0.8]) {
    L.stroke(P([cx + dx * s, cy, cx + dx * s, cy + 0.9 * s]), {
      width: 0.05 * s, color: INK, ink: 0.28, flat: true, seed: seed + dx,
    });
  }
  L.stroke(P([cx - 1.0 * s, cy + 0.9 * s, cx, cy + 1.18 * s, cx + 1.0 * s, cy + 0.9 * s]), {
    width: 0.40 * s, color: CINNABAR, wash: 0.85, ink: 0.52, dry: 0.2, soft: true, seed: seed + 2,
  });
}

// ── 四幅配置 ──────────────────────────────────────────────────────────────
export const SCENE_CONFIG = {
  "tangyin-style": {
    warm: WARM, paper: PAPER,
    title: `唐寅筆意`, stamp: `畫中<br/>漫遊`,
    status: [
      `底子已就位：提按頓挫、墨分六階、枯筆飛白、青綠淡彩、如意祥雲、散點透視。`,
      `玩家騎牛（非自行車）；樵夫、書童、提籃仕女與民居、酒肆、書院已各畫各的；橋、舟、松竹柳補齊。`,
      `題詩與 NPC 對白是本卷自己的尋句玩法，不沿用星月夜那四個小遊戲。`,
    ],
    poems: [
      { x: 8, text: `桃花塢裏桃花庵，桃花庵下桃花仙。` },
      { x: 34, text: `閒來寫就青山賣，不使人間造孽錢。` },
      { x: 62, text: `別人笑我忒風顛，我笑他人看不穿。` },
      { x: 92, text: `但願老死花酒間，不願鞠躬車馬前。` },
    ],
    dialogues: [
      { x: 20, name: `樵夫`, line: `山前路滑，先生慢騎。` },
      { x: 48, name: `書童`, line: `先生，硯裏的墨還未乾呢。` },
      { x: 76, name: `提籃仕女`, line: `籃中新摘的桃，帶一朵走吧。` },
    ],
    draw(L, ox, seed, r) {
      for (let c = 0; c < 2; c++) cloud(L[0], ox - 8 + c * 15 + r() * 3, 6.1 + r() * 1.3, 1.35 + r() * 0.5, seed + c * 7);
      mountain(L[1], ox - 7, 0.6, 13, 4.6 + r(), AZURE, seed + 1);
      mountain(L[1], ox + 7, 0.5, 12, 3.9 + r(), MALACHITE, seed + 2);
      mountain(L[2], ox - 1, -1.0, 15, 5.0, MALACHITE, seed + 3);
      pavilion(L[2], ox + 6.5, -1.4, 1.15 + r() * 0.2, seed + 4);
      pavilion(L[2], ox - 9.5, -1.9, 0.72, seed + 5);
      house(L[2], ox + 1.5, -1.6, 0.82, "dwelling", seed + 13);
      house(L[2], ox - 5.5, -2.0, 0.60, "tavern", seed + 14);
      house(L[2], ox + 10.5, -2.1, 0.62, "academy", seed + 18);
      npc(L[2], ox + 3.4, -1.9, 0.42, "woodcutter", seed + 15);
      npc(L[2], ox - 7.6, -2.1, 0.38, "attendant", seed + 16);
      npc(L[2], ox + 8.6, -2.2, 0.40, "lady", seed + 19);
      stream(L[3], ox - 13, ox + 13, -3.1, 1.0, seed + 6);
      bridge(L[3], ox + 5.0, -3.0, 0.85, seed + 22);
      boat(L[3], ox - 4.0, -3.3, 0.9, seed + 23);
      peach(L[3], ox - 10.5, -1.6, 1.35, seed + 7);
      peach(L[3], ox + 10.5, -2.0, 1.1, seed + 8);
      bamboo(L[3], ox + 1.0, -3.6, 0.9, seed + 24);
      willow(L[3], ox - 8.0, -3.2, 0.9, seed + 25);
      pine(L[4], ox + 3.5, -5.4, 1.05, seed + 26);
      L[4].stroke(wave(ox - 14, ox + 14, -6.1, 0.30, 1.4, seed, 22), {
        width: 0.9, color: OCHRE, wash: 0.9, ink: 0.80, dry: 0.3, soft: true, seed: seed + 9,
      });
      L[4].stroke(wave(ox - 14, ox + 14, -5.72, 0.30, 1.4, seed, 22), {
        width: 0.045, color: INK, ink: 0.55, dry: 0.8, seed: seed + 10,
      });
      rock(L[4], ox - 6, -5.4, 1.2 + r() * 0.5, seed + 11);
      rock(L[4], ox + 9, -5.6, 1.0 + r() * 0.5, seed + 12);
      npc(L[4], ox + 11.2, -5.1, 0.52, "woodcutter", seed + 17);
    },
    figure(L) {
      ox(L, -3.2, -4.55, 1.30);
      seatedScholar(L, -3.2, -3.85, 1.02);
    },
  },

  "luoxia-guwu": {
    warm: [0.98, 0.58, 0.26], paper: [0.98, 0.90, 0.74],
    title: `落霞孤鶩`, stamp: `畫中<br/>漫遊`,
    status: [
      `底子已就位：暖霞渲紙、孤鶩數點、秋水長天、蘆葦遠帆。`,
      `本卷只有霞、水、鳥、帆、長亭，沒有唐伯虎風的騎牛、桃花、朱樓，也沒有梵高世界的任何東西。`,
      `玩家是中性線描行人白模，題詩與對白是本卷自己的尋句玩法。`,
    ],
    poems: [
      { x: 10, text: `落霞與孤鶩齊飛，秋水共長天一色。` },
      { x: 40, text: `漁舟唱晚，響窮彭蠡之濱。` },
      { x: 70, text: `雁陣驚寒，聲斷衡陽之浦。` },
      { x: 100, text: `閣中帝子今何在，檻外長江空自流。` },
    ],
    dialogues: [
      { x: 24, name: `舟子`, line: `風起了，客官可要趁晚潮回去？` },
      { x: 64, name: `亭中客`, line: `你看天邊那一點，是鶩不是雁。` },
    ],
    draw(L, ox, seed, r) {
      for (let c = 0; c < 3; c++) {
        L[0].stroke(wave(ox - 13 + c * 9, ox - 4 + c * 9, 6.3 + c * 0.55, 0.30, 1.2, seed + c, 14), {
          width: 0.55, color: [0.98, 0.68, 0.42], wash: 1, ink: 0.82, dry: 0.2, soft: true, seed: seed + c,
        });
      }
      for (let c = 0; c < 5; c++) bird(L[0], ox - 10 + c * 5 + r() * 2, 4.4 + r() * 1.8, 0.7 + r() * 0.5, seed + 10 + c);
      mountain(L[1], ox - 8, 0.2, 12, 2.6, [0.62, 0.40, 0.32], seed + 1);
      mountain(L[1], ox + 8, 0.2, 11, 2.2, [0.52, 0.36, 0.36], seed + 2);
      pavilion(L[2], ox + 5.5, -1.2, 1.05, seed + 3);
      sail(L[2], ox - 6.5, -1.6, 0.85, seed + 4);
      sail(L[2], ox + 1.5, -1.8, 0.62, seed + 5);
      stream(L[3], ox - 13, ox + 13, -3.4, 1.15, seed + 6, [0.94, 0.62, 0.36]);
      reeds(L[3], ox - 10, -3.2, 1.0, seed + 7);
      reeds(L[3], ox + 9, -3.4, 1.1, seed + 8);
      bird(L[3], ox + 3.0, -2.4, 0.9, seed + 9);
      L[4].stroke(wave(ox - 14, ox + 14, -6.1, 0.24, 1.6, seed, 22), {
        width: 0.8, color: OCHRE, wash: 0.85, ink: 0.82, dry: 0.3, soft: true, seed: seed + 11,
      });
      reeds(L[4], ox + 4.0, -5.3, 1.25, seed + 12);
      rock(L[4], ox - 7.0, -5.5, 1.1, seed + 13);
    },
    figure(L) { plainWalker(L, -3.2, -4.6, 1.25); },
  },

  "qianli-jiangshan": {
    warm: [0.98, 0.82, 0.42], paper: [0.96, 0.92, 0.78],
    title: `千里江山`, stamp: `畫中<br/>漫遊`,
    status: [
      `底子已就位：層疊青綠群峰、江渚、漁舟、松林，長卷式散點透視。`,
      `本卷只有山、江、舟、松，沒有唐伯虎風的桃花朱樓與騎牛，也沒有梵高世界的任何東西。`,
      `玩家是中性線描行人白模，題詩與對白是本卷自己的尋句玩法。`,
    ],
    poems: [
      { x: 12, text: `一江青綠，兩岸千峰。` },
      { x: 42, text: `山從人面起，雲傍馬頭生。` },
      { x: 72, text: `舟行萬轉，峰回又是一重天。` },
      { x: 102, text: `把千里收進一卷，只留幾處空白。` },
    ],
    dialogues: [
      { x: 26, name: `漁父`, line: `前面山夾得緊，水路要轉三轉。` },
      { x: 66, name: `山客`, line: `石綠要等天光足了才好看。` },
    ],
    draw(L, ox, seed, r) {
      for (let c = 0; c < 2; c++) cloud(L[0], ox - 7 + c * 14, 6.4 + r(), 1.15, seed + c * 3);
      mountain(L[1], ox - 9, 0.4, 12, 5.2, AZURE, seed + 1);
      mountain(L[1], ox + 3, 0.4, 13, 4.4, MALACHITE, seed + 2);
      mountain(L[1], ox + 11, 0.3, 10, 3.6, [0.18, 0.52, 0.48], seed + 3);
      mountain(L[2], ox - 4, -1.2, 15, 5.6, MALACHITE, seed + 4);
      mountain(L[2], ox + 9, -1.4, 11, 4.2, AZURE, seed + 5);
      pine(L[2], ox - 10.5, -1.8, 0.85, seed + 6);
      pine(L[2], ox + 2.0, -2.0, 0.72, seed + 7);
      stream(L[3], ox - 13, ox + 13, -3.5, 1.15, seed + 8, [0.22, 0.56, 0.62]);
      boat(L[3], ox - 5.0, -3.6, 1.0, seed + 9);
      boat(L[3], ox + 7.0, -3.5, 0.8, seed + 10);
      bridge(L[3], ox + 1.0, -3.2, 0.62, seed + 11);
      L[4].stroke(wave(ox - 14, ox + 14, -6.1, 0.28, 1.4, seed, 22), {
        width: 0.85, color: OCHRE, wash: 0.85, ink: 0.82, dry: 0.3, soft: true, seed: seed + 12,
      });
      pine(L[4], ox + 6.0, -5.5, 1.15, seed + 13);
      bamboo(L[4], ox - 9.0, -5.4, 0.85, seed + 14);
      rock(L[4], ox - 2.0, -5.6, 1.2, seed + 15);
    },
    figure(L) { plainWalker(L, -3.2, -4.6, 1.25); },
  },

  "qingming-shanghe": {
    warm: [0.96, 0.84, 0.58], paper: [0.94, 0.90, 0.78],
    title: `清明上河`, stamp: `畫中<br/>漫遊`,
    status: [
      `底子已就位：汴河虹橋、市井攤肆、屋舍行人、柳岸舟楫。`,
      `本卷只有橋、河、市井、舟、柳，沒有唐伯虎風的騎牛桃花，也沒有梵高世界的任何東西。`,
      `玩家是中性線描行人白模，題詩與對白是本卷自己的尋句玩法。`,
    ],
    poems: [
      { x: 10, text: `汴河一橋，兩岸人間。` },
      { x: 40, text: `橋上人看船，船中人看橋。` },
      { x: 70, text: `幌子招風，車馬慢慢行。` },
      { x: 100, text: `一條河把整座城捲進畫裏。` },
    ],
    dialogues: [
      { x: 22, name: `攤主`, line: `客官，新蒸的炊餅，趁熱。` },
      { x: 58, name: `船工`, line: `過橋囉，桅杆放低些！` },
    ],
    draw(L, ox, seed, r) {
      for (let c = 0; c < 2; c++) cloud(L[0], ox - 8 + c * 15, 6.5, 1.0, seed + c * 5);
      mountain(L[1], ox - 9, 0.3, 10, 2.4, [0.52, 0.50, 0.38], seed + 1);
      mountain(L[1], ox + 9, 0.3, 10, 2.2, [0.48, 0.48, 0.36], seed + 2);
      archBridge(L[2], ox - 1.0, -1.8, 1.0, seed + 3);
      house(L[2], ox + 7.5, -1.7, 0.85, "dwelling", seed + 4);
      house(L[2], ox - 8.0, -1.9, 0.72, "tavern", seed + 5);
      stall(L[2], ox + 3.5, -2.2, 0.85, seed + 6);
      stall(L[2], ox - 5.0, -2.3, 0.7, seed + 7);
      stream(L[3], ox - 13, ox + 13, -3.6, 1.1, seed + 8, [0.42, 0.60, 0.62]);
      boat(L[3], ox - 4.0, -3.7, 1.05, seed + 9);
      boat(L[3], ox + 6.0, -3.6, 0.85, seed + 10);
      willow(L[3], ox - 10.0, -3.2, 1.0, seed + 11);
      willow(L[3], ox + 10.0, -3.1, 0.9, seed + 12);
      npc(L[3], ox + 2.0, -3.2, 0.42, "plain", seed + 13);
      npc(L[3], ox - 1.5, -3.3, 0.38, "plain", seed + 14);
      L[4].stroke(wave(ox - 14, ox + 14, -6.1, 0.18, 1.2, seed, 22), {
        width: 0.9, color: [0.64, 0.58, 0.42], wash: 0.85, ink: 0.82, dry: 0.3, soft: true, seed: seed + 15,
      });
      stall(L[4], ox + 8.0, -5.2, 0.9, seed + 16);
      npc(L[4], ox - 6.0, -5.1, 0.55, "plain", seed + 17);
      willow(L[4], ox + 1.5, -5.4, 1.0, seed + 18);
    },
    figure(L) { plainWalker(L, -3.2, -4.6, 1.25); },
  },
};

/** 由配置造一整卷：分层、分景、各自视差，最后合成 mesh。 */
export function buildScroll(config) {
  const material = createInkMaterial();
  const root = new Group();
  root.add(makeBackground(config.warm, config.paper));
  const layers = SPECS.map((sp) => {
    const ink = new InkLayer(material, sp.order);
    const group = new Group();
    group.userData.parallax = sp.parallax;
    return { ink, group, sp };
  });
  const L = layers.map((x) => x.ink);
  for (let k = -COPIES; k <= COPIES; k++) {
    const ox = k * PERIOD, seed = 100 + k * 17;
    config.draw(L, ox, seed, rand(seed));
  }
  config.figure(L[5]);
  for (const { ink, group } of layers) group.add(ink.build());
  for (const { group } of layers) root.add(group);
  return {
    root,
    update(worldX, time) {
      for (const { group } of layers) group.position.x = -worldX * group.userData.parallax;
      layers[5].group.position.y = Math.sin(time * 2.2) * 0.055;
    },
    height: VIEW_H,
  };
}

export const getSceneConfig = (id) => SCENE_CONFIG[id] || SCENE_CONFIG["tangyin-style"];
export function buildTangyinScene() { return buildScroll(SCENE_CONFIG["tangyin-style"]); }
