// How hard each character can be squared into seal script and still be read.
//
//   pnpm tsx tools/squares.ts            # ~/Library/Logs/yinni/squares.json, resumable
//
// For every glyph in public/m, the squared form is drawn at falling strengths (src/seal/
// squared.ts) and read by macOS Vision until it reads back. Vision often sees no text in one
// character alone, so each test is the character three times in a row, at two sizes; it
// passes when both reads hold the character at least twice. A character that never reads
// (Vision does not read 山 alone at any strength) takes its script's fallback.
// tools/medians.py pack stores the result in each glyph. Needs tools/ocr.swift compiled to
// ~/Library/Logs/yinni/bin/ocr.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { boot, ROOT } from "./node.js";
import { parse, type Medians } from "../src/seal/medians.js";
import { drawSquared, idealWidth, squareChar } from "../src/seal/squared.js";

export const STRENGTHS = [1, 0.85, 0.7, 0.55, 0.4];
/** The strength for a glyph Vision never reads: kana, a cursive script, keep their median's
 * shape; hanzi and Hangul take the strength every test name in tools/legible.ts reads at. */
const fallback = (key: string) => (/^[\u3041-\u30ff]$/.test(key) ? 0.4 : 0.7);
const SIZES = [0.9, 1.1];
const JOBS = Number(process.env.YINNI_JOBS ?? 6);
const LOGS = `${homedir()}/Library/Logs/yinni`;
const WORK = `${LOGS}/squares`;
const OUT = `${LOGS}/squares.json`;
mkdirSync(WORK, { recursive: true });

const { ck } = await boot();
const simplified = new Set(Array.from(JSON.parse(readFileSync(`${LOGS}/simplified.json`, "utf8")) as string));

function lang(key: string): string {
  const ch = key.startsWith("ja:") ? key.slice(3) : key;
  const c = ch.codePointAt(0)!;
  if (key.startsWith("ja:") || (c >= 0x3041 && c <= 0x30ff)) return "ja-JP";
  if (c >= 0xac00 && c <= 0xd7a3) return "ko-KR";
  return simplified.has(ch) ? "zh-Hans" : "zh-Hant";
}

const glyphs = new Map<string, Medians>();
for (const f of readdirSync(`${ROOT}public/m`).filter((f) => f.endsWith(".bin"))) {
  const b = readFileSync(`${ROOT}public/m/${f}`);
  for (const [k, m] of parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)) glyphs.set(k, m);
}
const done: Record<string, number> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
let pending = [...glyphs.keys()].filter((k) => !(k in done));
console.log(`${glyphs.size} glyphs, ${pending.length} to test`);

function png(key: string, k: number, f: number): string {
  const s = squareChar(glyphs.get(key)!.strokes, k);
  const p = drawSquared(s, 1000, 1000, idealWidth(s));
  const h = Math.round(72 * f), gap = 0.3 * h, pad = 0.6 * h;
  const surf = surface(Math.ceil(2 * pad + 3 * h + 2 * gap), Math.ceil(h + 2 * pad));
  const c = surf.getCanvas();
  c.clear(ck.WHITE);
  const paint = new ck.Paint();
  paint.setAntiAlias(true);
  paint.setColor(ck.BLACK);
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(pad + i * (h + gap), pad + h);
    c.scale(h / 1000, -h / 1000);
    c.drawPath(p, paint);
    c.restore();
  }
  const file = `${WORK}/${key.codePointAt(key.startsWith("ja:") ? 3 : 0)!.toString(16)}${key.startsWith("ja:") ? "j" : ""}-${k}-${f}.png`;
  const img = surf.makeImageSnapshot();
  writeFileSync(file, img.encodeToBytes()!);
  img.delete();
  paint.delete();
  p.delete();
  return file;
}

// one surface per size, reused: a raster surface's pixels are freed only by dispose()
const surfaces = new Map<string, ReturnType<typeof ck.MakeSurface>>();
function surface(w: number, h: number) {
  const key = `${w}x${h}`;
  if (!surfaces.has(key)) surfaces.set(key, ck.MakeSurface(w, h));
  return surfaces.get(key)!;
}

function ocr(jobs: { png: string; lang: string }[]): Promise<string[]> {
  const parts = Array.from({ length: JOBS }, (_, i) => jobs.filter((_, j) => j % JOBS === i));
  return Promise.all(
    parts.map(
      (part, i) =>
        new Promise<string[]>((res, rej) => {
          if (!part.length) return res([]);
          const file = `${WORK}/jobs-${i}.json`;
          writeFileSync(file, JSON.stringify(part));
          const p = spawn(`${LOGS}/bin/ocr`, [file]);
          let out = "";
          p.stdout.on("data", (d) => (out += d));
          p.on("close", (code) => (code === 0 ? res(JSON.parse(out)) : rej(new Error(`ocr exited ${code}`))));
        }),
    ),
  ).then((reads) => jobs.map((_, j) => reads[j % JOBS][Math.floor(j / JOBS)]));
}

const BATCH = 600;
for (const k of STRENGTHS) {
  const next: string[] = [];
  for (let i = 0; i < pending.length; i += BATCH) {
    const batch = pending.slice(i, i + BATCH);
    const jobs = batch.flatMap((key) => SIZES.map((f) => ({ png: png(key, k, f), lang: lang(key) })));
    const reads = await ocr(jobs);
    for (const j of jobs) unlinkSync(j.png); // the reads are kept; the pictures are not
    batch.forEach((key, j) => {
      const ch = key.startsWith("ja:") ? key.slice(3) : key;
      const ok = SIZES.every((_, s) => Array.from(reads[j * SIZES.length + s]).filter((c) => c === ch).length >= 2);
      if (ok) done[key] = k;
      else next.push(key);
    });
    writeFileSync(OUT, JSON.stringify(done));
    console.log(`strength ${k}: ${Math.min(i + BATCH, pending.length)}/${pending.length}, ${next.length} not yet read`);
  }
  pending = next;
}
for (const key of pending) done[key] = fallback(key);
writeFileSync(OUT, JSON.stringify(done));
const counts = new Map<number, number>();
for (const v of Object.values(done)) counts.set(v, (counts.get(v) ?? 0) + 1);
console.log([...counts].sort((a, b) => b[0] - a[0]).map(([k, n]) => `${k}: ${n}`).join(", "), `(${pending.length} never read, set to their script's fallback)`);
