// Draws the page's first gallery, the carving marks and the favicon with the page's own code
// and writes them into index.html between their markers, so the first paint needs no script.
//
//   pnpm still

import { readFile, writeFile } from "node:fs/promises";
import { boot, ROOT } from "./node";
import { drawSeal, type Request } from "../src/seal/draw";
import { FIRST_TEXT } from "../src/first";
import { LOOKS } from "../src/styles";
import { describe, TILE_COARSE } from "../src/look";
import { pasteFilter } from "../src/paste";

const { faces, fetcher } = await boot();

async function draw(req: Request) {
  const s = await drawSeal(req, faces, "", fetcher);
  if (s.missing.length) throw new Error(`no medians for ${s.missing.join("")}`);
  return s;
}

const tiles: string[] = [];
for (const [i, look] of LOOKS.entries()) {
  const s = await draw({ ...look, text: FIRST_TEXT, seed: i + 1, coarse: TILE_COARSE });
  tiles.push(
    `<li><button class="tile" type="button" data-i="${i}" aria-label="${FIRST_TEXT}, ${describe(look)}">` +
      `<svg class="print" viewBox="0 0 ${s.W} ${s.H}"><path fill-rule="${s.rule}" filter="url(#paste-${i % 4})" d="${s.d}"/></svg></button></li>`,
  );
}

async function mark(text: string, carve: Request["carve"], label: string) {
  const s = await draw({ text, carve, shape: "square", border: "single", face: "sans", seed: 7, coarse: 4 });
  return `<svg class="mark" viewBox="0 0 ${s.W} ${s.H}" role="img" aria-label="${label}"><path fill-rule="${s.rule}" d="${s.d}"/></svg>`;
}

// the favicon: 印 in seal script carved out of a red square
const icon = await draw({ text: "印", carve: "bai", shape: "square", border: "single", face: "seal", seed: 3, coarse: 3 });
await writeFile(`${ROOT}public/favicon.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.W} ${icon.H}"><path fill="#cc3328" fill-rule="${icon.rule}" d="${icon.d}"/></svg>\n`);

const path = `${ROOT}index.html`;
let html = await readFile(path, "utf8");
const put = (name: string, body: string) => {
  const re = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`);
  if (!re.test(html)) throw new Error(`index.html has no ${name} markers`);
  html = html.replace(re, `$1${body}$2`);
};
put("filters", [0, 1, 2, 3].map((k) => pasteFilter(`paste-${k}`, k + 1)).join("") + pasteFilter("paste-p", 9));
put("gallery", tiles.join(""));
put("bai", await mark("白", "bai", "白文"));
put("zhu", await mark("朱", "zhu", "朱文"));
put("mix", await mark("白朱", "mix", "朱白相間"));
await writeFile(path, html);
console.log(`index.html: ${tiles.length} seals, ${(tiles.join("").length / 1024).toFixed(0)} KB`);
