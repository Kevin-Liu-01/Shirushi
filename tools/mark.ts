// The mark: 印泥, the site's first name, carved in seal script inside a thin red rim as Han
// seals are cut (滿白文), fully squared and filling the stone, with 泥's 氵 cut as seal script's
// water radical, drawn with the page's own code. Writes the favicon as SVG and as
// a 16 and 32 px favicon.ico, the 180 px touch icon, the share card and the mark in the page's
// header. Link previews such as Slack's read only the ICO and the touch icon.
//
//   pnpm tsx tools/mark.ts
//
// The share card shows the mark on paper beside the opening gallery's text in six styles, all
// with seal paste, rendered by Chromium from the same SVG the page draws.

import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { boot, ROOT } from "./node.js";
import { drawSeal, type Drawn, type Request } from "../src/seal/draw.js";
import { lookup } from "../src/seal/medians.js";
import { makeStroke } from "../src/byeonhwa/stroke.js";
import { FIRST_TEXT } from "../src/first.js";
import { LOOKS } from "../src/styles.js";
import { pasteFilter } from "../src/paste.js";

const RED = "#cc3328", PAPER = "#f3eee4";

const { faces, fetcher } = await boot();
// 泥 with its water radical as seal script cuts it, three uprights with the outer two broken in
// half, in place of Byeonhwa's three dots; Byeonhwa's first four strokes of 泥 are 尼
const [ni] = await lookup(["泥"], false, "", fetcher);
const up = (x: number, y0: number, y1: number) => makeStroke([[x, y1], [x, y0]]);
const water = [up(170, -60, 820), up(50, 470, 820), up(50, -60, 290), up(290, 470, 820), up(290, -60, 290)];
export const MARK: Request = { text: "印泥", carve: "bai", shape: "square", border: "single", divide: "none", face: "seal", seed: 5, mark: 1, strokes: { 泥: [...ni!.strokes.slice(0, 4), ...water] } };
const mark = await drawSeal(MARK, faces, "", fetcher);
const small = await drawSeal({ ...MARK, coarse: 3 }, faces, "", fetcher);
const svg = (s: Drawn, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.W} ${s.H}"${extra}><path fill="${RED}" fill-rule="${s.rule}" d="${s.d}"/></svg>`;

await writeFile(`${ROOT}public/favicon.svg`, svg(small) + "\n");
await writeFile(`${ROOT}public/mark.svg`, svg(mark) + "\n");

// the mark in the page's header, coloured by the page
const path = `${ROOT}index.html`;
let html = await readFile(path, "utf8");
const re = /(<!-- mark -->)[\s\S]*?(<!-- \/mark -->)/;
if (!re.test(html)) throw new Error("index.html has no mark markers");
html = html.replace(re, `$1<svg class="logo" viewBox="0 0 ${small.W} ${small.H}" aria-hidden="true"><path fill-rule="${small.rule}" d="${small.d}"/></svg>$2`);
await writeFile(path, html);

// the touch icon and the share card, drawn by Chromium so the paste filter renders
const pasted = (s: Drawn, id: string, seed: number, w: number) =>
  `<svg viewBox="0 0 ${s.W} ${s.H}" width="${w}" height="${(w * s.H) / s.W}" style="mix-blend-mode:multiply;display:block"><defs>${pasteFilter(id, seed)}</defs><path fill="${RED}" fill-rule="${s.rule}" filter="url(#${id})" d="${s.d}"/></svg>`;
const picks = [0, 2, 3, 12, 13, 17];
const gallery: string[] = [];
for (const [j, i] of picks.entries()) {
  const s = await drawSeal({ ...LOOKS[i], text: FIRST_TEXT, seed: i + 1, coarse: 2 }, faces, "", fetcher);
  gallery.push(`<div style="width:150px;height:150px;display:grid;place-items:center">${pasted(s, `g${j}`, i + 1, s.W >= s.H ? 132 : (132 * s.W) / s.H)}</div>`);
}
const ui = (await readFile(`${ROOT}public/fonts/ui.woff2`)).toString("base64");
const card = `<!doctype html><style>@font-face{font-family:K;src:url(data:font/woff2;base64,${ui})}body{margin:0;background:${PAPER};font-family:K,system-ui}</style>
<div style="width:1200px;height:630px;display:flex;align-items:center;gap:72px;padding:0 84px;box-sizing:border-box">
  <div>${pasted(mark, "m", 5, 360)}<div style="margin-top:26px;font-size:44px;font-weight:600;color:#1d1b18">Shirushi</div></div>
  <div style="display:grid;grid-template-columns:repeat(3,150px);gap:18px 22px">${gallery.join("")}</div>
</div>`;
const icon = `<!doctype html><body style="margin:0;background:${PAPER}"><div style="width:180px;height:180px;display:grid;place-items:center">${pasted(small, "i", 5, 148)}</div></body>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.setContent(card);
await p.waitForTimeout(400);
await p.screenshot({ path: `${ROOT}public/og.png` });
await p.setViewportSize({ width: 180, height: 180 });
await p.setContent(icon);
await p.waitForTimeout(200);
await p.screenshot({ path: `${ROOT}public/apple-touch-icon.png` });

// favicon.ico holds the favicon as a PNG at each size
const sizes = [16, 32];
const pngs: Buffer[] = [];
for (const n of sizes) {
  await p.setViewportSize({ width: n, height: n });
  await p.setContent(`<!doctype html><body style="margin:0">${svg(small, ` width="${n}" height="${n}" style="display:block"`)}</body>`);
  pngs.push(await p.screenshot({ omitBackground: true }));
}
await b.close();
const head = Buffer.alloc(6 + 16 * pngs.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(pngs.length, 4);
let at = head.length;
pngs.forEach((png, i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(sizes[i], e);
  head.writeUInt8(sizes[i], e + 1);
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(png.length, e + 8);
  head.writeUInt32LE(at, e + 12);
  at += png.length;
});
await writeFile(`${ROOT}public/favicon.ico`, Buffer.concat([head, ...pngs]));
console.log("favicon.svg, favicon.ico, mark.svg, apple-touch-icon.png, og.png and the header mark written");
