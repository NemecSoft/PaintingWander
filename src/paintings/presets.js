/**
 * paintings/presets —— 画作清单，也就是「画中漫游」这个框架的内容层。
 *
 * 加一幅新画要做什么：
 *   1. 在下面数组里加一个对象（字段照抄一份改值）；
 *   2. 准备贴图：有真迹图片就填 canvas.url / canvas.urlSmall；
 *      没有就填 canvas.placeholder，框架会用 canvas 现画一张示例图顶上；
 *   3. 浏览器打开 ?painting=<id> 即可，画廊里也会自动多一个按钮。
 *
 * 字段说明：
 *   id            URL 参数用的标识，只能小写英文/连字符
 *   name          中文画名（画廊按钮、标题）
 *   nameEn        英文画名（分享卡片用）
 *   author/era    作者与年代，显示在首页副标题
 *   tagline       首页副标题；留空则由 name/author/era 拼
 *   style         默认画法：original | cel | ink1 | ink2 | ink3（对应 core.js 的 5 套风格）
 *                 用户在 URL 里显式写 ?style=xxx 时以 URL 为准
 *   styleLabel    画廊里对这套画法的大白话说明
 *   swatch        画廊按钮的小圆点颜色
 *   themeColor    浏览器地址栏/分享卡的主题色
 *   canvas        3D 世界的取景参数 + 贴图来源
 *                 width/height/hfovDeg/pitchDeg 决定相机怎么把画投到世界里
 *                 placeholder 见 placeholder.js，是程序化示例图，不是真迹
 *   world         地面曲率与可视半径（kitlib 的 worldConstants）
 *   anchors       教堂尖顶/柏树等在画里的像素位置（kitlib 的 landmarkAnchors）
 *   ws            联机房间地址；空串 = 不联机（静态站点本来就连不上后端）
 *   palette       覆盖 core.js 对应 mode 的水墨调色板；给 null 就用内置那套
 *   ready         true = 真迹资源齐了；false = 只有示例图 + 主题参数
 *   resourceNote  画廊里如实显示的资源状态，别把示例图说成真迹
 *   brief         开场那句话（中文），首页/开场共用
 *
 * 【当前状态，别自欺欺人】
 * 只有 starry-night 有原作贴图、天空贴图、地形与地标数据，是完整可玩的一幅。
 * 另外三幅是「主题预设」：框架已按它们切换画面、配色、笔触风格、文案和世界参数，
 * 但地形、房屋、教堂、关卡小游戏仍是星月夜那套，没有为每幅画单独建模。
 * 要变成真正独立的画中世界，得给每幅画补专属几何与地标，见 index.js 的扩展点注释。
 */

/** 四幅画共用的 3D 取景基线。换画时若不动地形，先保持这组值，否则教堂/柏树会错位。 */
const BASE_WORLD = { pitch: 68, bend: 3e-4, hillRadius: 440, viewRadius: 470 };
const BASE_ANCHORS = { spireTip: [851, 762], churchFoot: [851, 1040], cypressDepth: 17 };
const BASE_CANVAS = { width: 1500, height: 1188, hfovDeg: 60, pitchDeg: 7.3 };

export const PRESETS = [
  {
    id: `starry-night`,
    name: `星月夜`,
    nameEn: `The Starry Night`,
    author: `Vincent van Gogh`,
    era: `1889`,
    tagline: `after Vincent van Gogh · The Starry Night, 1889`,
    style: `original`,
    styleLabel: `原作 · 油画笔触`,
    swatch: `#2b4ea8`,
    themeColor: `#0b1a5c`,
    canvas: {
      ...BASE_CANVAS,
      url: `painting.webp`,
      urlSmall: `painting-s.webp`,
      placeholder: null,
    },
    world: { ...BASE_WORLD },
    anchors: { ...BASE_ANCHORS },
    ws: `wss://starry-nightrider-riders.starry-nightrider-riders.workers.dev/ws`,
    palette: null,
    ready: true,
    resourceNote: `原作图与天空贴图已就位`,
    brief: `收集光球，把它们送回教堂尖顶。`,
  },

  {
    id: `luoxia-guwu`,
    name: `落霞孤鹜图`,
    nameEn: `Sunset and a Lone Wild Duck`,
    author: `唐寅（唐伯虎）`,
    era: `明代`,
    tagline: `after Tang Yin · 落霞与孤鹜齐飞，秋水共长天一色`,
    style: `ink1`,
    styleLabel: `彩墨写意 · 晚霞暖调`,
    swatch: `#c96a3a`,
    themeColor: `#6b3a2a`,
    canvas: { ...BASE_CANVAS, url: null, urlSmall: null, placeholder: `luoxia` },
    world: { ...BASE_WORLD },
    anchors: { ...BASE_ANCHORS },
    ws: ``,
    palette: {
      mode: 1,
      paper: [0.94, 0.88, 0.74],
      warm: [0.98, 0.52, 0.20],
      cool: [0.32, 0.42, 0.58],
      stone: [0.46, 0.34, 0.28],
      foliage: [0.78, 0.36, 0.24],
      cinnabar: [0.80, 0.16, 0.10],
      gold: 0.55,
      glow: 0.65,
      levels: 5,
      grain: 0.55,
      bleed: 0.45,
    },
    ready: false,
    resourceNote: `示例画面（程序化生成，非真迹）· 待补《落霞孤鹜图》贴图与专属地标`,
    brief: `沿着晚霞下的水岸骑一圈，收光球送回高阁。`,
  },

  {
    id: `qianli-jiangshan`,
    name: `千里江山图`,
    nameEn: `A Thousand Li of Rivers and Mountains`,
    author: `王希孟`,
    era: `北宋`,
    tagline: `after Wang Ximeng · 千里江山图，青绿设色长卷`,
    style: `ink3`,
    styleLabel: `青绿山水 · 石青石绿描金`,
    swatch: `#2f7f68`,
    themeColor: `#1d4f43`,
    canvas: { ...BASE_CANVAS, url: null, urlSmall: null, placeholder: `qianli` },
    world: { ...BASE_WORLD },
    anchors: { ...BASE_ANCHORS },
    ws: ``,
    palette: {
      mode: 3,
      paper: [0.96, 0.90, 0.72],
      warm: [0.98, 0.70, 0.30],
      cool: [0.16, 0.40, 0.68],
      stone: [0.24, 0.48, 0.42],
      foliage: [0.18, 0.54, 0.36],
      cinnabar: [0.78, 0.22, 0.12],
      gold: 1,
      glow: 0.62,
      levels: 5,
      grain: 0.38,
      bleed: 0.28,
    },
    ready: false,
    resourceNote: `示例画面（程序化生成，非真迹）· 待补《千里江山图》贴图与群峰地形`,
    brief: `穿过青绿群峰，把光球送到最高的山巅。`,
  },

  {
    id: `qingming-shanghe`,
    name: `清明上河图`,
    nameEn: `Along the River During the Qingming Festival`,
    author: `张择端`,
    era: `北宋`,
    tagline: `after Zhang Zeduan · 清明上河图，汴京市井长卷`,
    style: `ink2`,
    styleLabel: `卷轴淡墨 · 市井长卷`,
    swatch: `#8a7a55`,
    themeColor: `#4a4130`,
    canvas: { ...BASE_CANVAS, url: null, urlSmall: null, placeholder: `qingming` },
    world: { ...BASE_WORLD },
    anchors: { ...BASE_ANCHORS },
    ws: ``,
    palette: {
      mode: 2,
      paper: [0.91, 0.86, 0.72],
      warm: [0.86, 0.80, 0.66],
      cool: [0.52, 0.54, 0.52],
      stone: [0.32, 0.33, 0.31],
      foliage: [0.30, 0.35, 0.29],
      cinnabar: [0.60, 0.22, 0.16],
      gold: 0,
      glow: 0.04,
      levels: 4,
      grain: 0.72,
      bleed: 0.5,
    },
    ready: false,
    resourceNote: `示例画面（程序化生成，非真迹）· 长卷比例与市井建筑待单独建模`,
    brief: `顺着汴河穿过虹桥，把光球送到城楼。`,
  },
];

export const DEFAULT_PAINTING_ID = `starry-night`;
