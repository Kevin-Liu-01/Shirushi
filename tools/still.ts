// Draws the page's first seal and its two carving marks with the page's own code, and writes
// them into index.html between the still markers, so the first paint needs no script.
//
//   pnpm still

import { readFile, writeFile } from "node:fs/promises";
import { boot, ROOT } from "./node";
import { drawSeal, type Request } from "../src/seal/draw";
import { FIRST } from "../src/first";

const { faces, fetcher } = await boot();

async function svg(req: Request, cls: string, label: string) {
  const s = await drawSeal(req, faces, "", fetcher);
  if (s.missing.length) throw new Error(`no medians for ${s.missing.join("")}`);
  return `<svg class="${cls}" viewBox="0 0 ${s.W} ${s.H}" role="img" aria-label="${label}"><path fill-rule="${s.rule}" d="${s.d}"/></svg>`;
}

const seal = await svg(FIRST, "print", FIRST.text);
const bai = await svg({ text: "白", carve: "bai", shape: "square", border: "single", face: "sans", seed: 7, coarse: 4 }, "mark", "白文");
const zhu = await svg({ text: "朱", carve: "zhu", shape: "square", border: "single", face: "sans", seed: 7, coarse: 4 }, "mark", "朱文");

// the favicon: 印 carved out of a red square
const icon = await drawSeal({ text: "印", carve: "bai", shape: "square", border: "single", face: "sans", seed: 3, coarse: 3 }, faces, "", fetcher);
await writeFile(`${ROOT}public/favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.W} ${icon.H}"><path fill="#cc3328" fill-rule="${icon.rule}" d="${icon.d}"/></svg>\n`);

const path = `${ROOT}index.html`;
let html = await readFile(path, "utf8");
const put = (name: string, body: string) => {
  const re = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`);
  if (!re.test(html)) throw new Error(`index.html has no ${name} markers`);
  html = html.replace(re, `$1${body}$2`);
};
put("still", seal);
put("bai", bai);
put("zhu", zhu);
await writeFile(path, html);
console.log(`index.html: the first seal ${(seal.length / 1024).toFixed(0)} KB, the marks ${((bai.length + zhu.length) / 1024).toFixed(0)} KB`);
