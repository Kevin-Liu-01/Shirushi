// A proof sheet of seals on paper, drawn with the page's own code, as one PNG.
//
//   pnpm tsx tools/sheet.ts out.png "長樂未央:bai:square:double:sans" "變化:zhu:tall:double:serif" ...
//
// Each argument is text:carve:shape:border:face[:seed].

import { writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { boot } from "./node.js";
import { drawSeal, type Request } from "../src/seal/draw.js";

const [out, ...specs] = process.argv.slice(2);
const { ck, faces, fetcher } = await boot();
const CELL = Number(process.env.CELL ?? 420), PAD = 30;
const cols = Math.min(specs.length, 4);
const rows = Math.ceil(specs.length / cols);
const surf = ck.MakeSurface(cols * CELL, rows * CELL)!;
const canvas = surf.getCanvas();
canvas.clear(ck.Color(244, 240, 232));
const paint = new ck.Paint();
paint.setAntiAlias(true);
paint.setColor(ck.Color(207, 52, 38));
for (let i = 0; i < specs.length; i++) {
  const [text, carve, shape, border, face, seed] = specs[i].split(":");
  const req = { text, carve, shape, border, face, seed: Number(seed ?? 1) } as Request;
  const t = performance.now();
  const s = await drawSeal(req, faces, "", fetcher);
  console.log(specs[i], `${(performance.now() - t).toFixed(0)} ms`, `${(s.d.length / 1024).toFixed(0)} KB`, s.missing.length ? `missing ${s.missing.join("")}` : "");
  const p = ck.Path.MakeFromSVGString(s.d)!;
  p.setFillType(s.rule === "evenodd" ? ck.FillType.EvenOdd : ck.FillType.Winding);
  const k = (CELL - 2 * PAD) / Math.max(s.W, s.H);
  const x = (i % cols) * CELL + (CELL - s.W * k) / 2, y = Math.floor(i / cols) * CELL + (CELL - s.H * k) / 2;
  canvas.save();
  canvas.translate(x, y);
  canvas.scale(k, k);
  canvas.drawPath(p, paint);
  canvas.restore();
  p.delete();
}
const png = surf.makeImageSnapshot().encodeToBytes()!;
await writeFile(out, png);
console.log(out);
