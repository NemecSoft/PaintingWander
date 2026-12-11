/**
 * boot —— 「画中漫游 / PaintingWander」的底层入口。
 *
 * 这个框架不是给某一幅画写的：每幅画在 presets.js 里声明自己的 engine，
 * 这里按 engine 装载对应的世界构建器。梵高（starry）只是其中一种构建器，
 * 唐伯虎（tangyin）是另一种，两家引擎不共用几何、笔触、人物、建筑、地名、关卡。
 *
 * 为什么用动态 import：两个引擎都是纯静态 ESM，一次只装一个，
 * 没被选中的那套代码、贴图、shader 一个字节都不会进浏览器。
 */
import { currentPainting } from "./paintings/index.js";

const ENGINES = {
  starry: () => import("./main.js"),
  // 唐伯虎风与另外三幅中国画共用「长卷引擎」，但各自的场景内容完全独立
  inkscroll: () => import("./inkscroll/main.js"),
  tangyin: () => import("./inkscroll/main.js"),
};

// 没写 engine 的预设按 id 分流：只有星月夜用梵高那一套，其余全走独立长卷引擎。
const key = currentPainting.engine
  || (currentPainting.id === "starry-night" ? "starry" : "inkscroll");

try {
  await (ENGINES[key] || ENGINES.starry)();
} catch (e) {
  const fatal = document.getElementById("fatal");
  if (fatal) {
    fatal.textContent = `画卷没能展开：${e && e.message ? e.message : e}`;
    fatal.classList.remove("hidden");
  }
  document.getElementById("loading")?.classList.add("done");
  throw e;
}
