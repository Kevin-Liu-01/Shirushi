// A shared seal's link preview card: the seal, or three styles of a name, with its paste on
// paper at 1200 by 630, drawn with the page's own code and rasterised by resvg's wasm build, which runs on any architecture.

import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { boot } from "../tools/node.js";
import { pasteFilter } from "../src/paste.js";
import { preview } from "../src/preview.js";
import { drawSeal } from "../src/seal/draw.js";

const RED = "#cc3328", PAPER = "#f3eee4";
const W = 1200, H = 630, GAP = 64;
const ready = Promise.all([boot(), readFile(createRequire(import.meta.url).resolve("@resvg/resvg-wasm/index_bg.wasm")).then(initWasm)]).then(([b]) => b);

export async function GET(request: Request): Promise<Response> {
  const p = preview(new URL(request.url).searchParams);
  if (!p) return Response.redirect(new URL("/og.png", request.url), 302);
  const { faces, fetcher } = await ready;
  const drawn = [];
  for (const s of p.seals) drawn.push(await drawSeal(s.req, faces, "", fetcher));
  // one seal stands 470 px on its long side, three stand 360 px each
  const long = drawn.length === 1 ? 470 : 360;
  const sizes = drawn.map((d) => (d.W >= d.H ? [long, (long * d.H) / d.W] : [(long * d.W) / d.H, long]));
  let x = (W - sizes.reduce((t, [w]) => t + w, 0) - GAP * (sizes.length - 1)) / 2;
  const seals = drawn.map((d, i) => {
    const [w, h] = sizes[i];
    const paste = p.seals[i].paste;
    const svg =
      `<svg x="${x.toFixed(1)}" y="${((H - h) / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="0 0 ${d.W} ${d.H}">` +
      (paste === null ? "" : `<defs>${pasteFilter(`p${i}`, paste)}</defs>`) +
      `<path fill="${RED}" fill-rule="${d.rule}"${paste === null ? "" : ` filter="url(#p${i})"`} d="${d.d}"/></svg>`;
    x += w + GAP;
    return svg;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${PAPER}"/>${seals.join("")}</svg>`;
  const png = new Resvg(svg).render().asPng();
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400, s-maxage=31536000, immutable" } });
}
