// The legibility gate: macOS Vision must read back the typed text from every style.
//
//   pnpm tsx tools/legible.ts [out-dir] [--look 0,3] [--text 變化之印]
//
// A seal reads in columns from the right, which Vision does not follow, so each seal's
// characters, exactly as the seal draws them (squared, stretched, thinned), are set in a row
// and read. Each row is read at five sizes, as Byeonhwa's port/legible.py reads a word, and
// the most common read stands. Needs tools/ocr.swift compiled to ~/Library/Logs/yinni/bin/ocr.
// Writes gate.json and the rows that failed to the output folder (default
// ~/Library/Logs/yinni/legible) and prints one line per style.

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import type { Path } from "canvaskit-wasm";
import { boot } from "./node.js";
import { drawSeal, type Request } from "../src/seal/draw.js";
import { LOOKS } from "../src/styles.js";
import { ANCIENT, CAPITALS, describe } from "../src/look.js";

/** Names, sayings and the hard cases: dense traditional forms, kana, Hangul. */
export const TEXTS: [string, string][] = [
  ["變化之印", "zh-Hant"],
  ["長樂未央", "zh-Hant"],
  ["劉凱文印", "zh-Hant"],
  ["王羲之印", "zh-Hant"],
  ["厚德載物", "zh-Hant"],
  ["江山如畫", "zh-Hant"],
  ["福壽", "zh-Hant"],
  ["張", "zh-Hant"],
  ["李明", "zh-Hans"],
  ["王祎之印", "zh-Hans"],
  ["李珺瑶", "zh-Hans"],
  // a surname set alone down its column, built top over bottom, so its parts must hold together
  ["李大衛", "zh-Hant"],
  ["呂秀蓮", "zh-Hant"],
  ["吳俊卿", "zh-Hant"],
  ["龍鳳", "zh-Hant"],
  ["さくら", "ja-JP"],
  ["변화인", "ko-KR"],
];
/** Latin names, for the styles that carve a Latin name in seal-script capitals: initials of one
 * and two letters, words of three to six letters, and the letters that are easiest to misdraw. */
export const LATIN: [string, string][] = [
  ["Kevin Liu", "en-US"],
  ["Shirushi", "en-US"],
  ["Grace Hopper", "en-US"],
  ["Ada Lovelace", "en-US"],
  ["Maxwell Quincy", "en-US"],
  ["Viktor Dubois", "en-US"],
  ["Zoe Wang", "en-US"],
  ["Jamie Fry", "en-US"],
];
const SIZES = [0.8, 0.9, 1.0, 1.1, 1.2];
const EM = 72; // px: a character's height in the row at size 1

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const out = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--")) ?? `${homedir()}/Library/Logs/yinni/legible`;
// hieroglyphs and cuneiform spell only Latin names, so the gate reads every other style, and
// seal-script capitals read Latin names
const looks = flag("--look")?.split(",").map(Number) ?? LOOKS.map((_, i) => i).filter((i) => !ANCIENT.includes(LOOKS[i].face));
const texts = flag("--text") ? TEXTS.filter(([t]) => flag("--text")!.split(",").includes(t)).concat(flag("--text")!.split(",").filter((t) => !TEXTS.some(([x]) => x === t)).map((t) => [t, "zh-Hant"] as [string, string])) : TEXTS;
mkdirSync(`${out}/rows`, { recursive: true });

const { ck, faces, fetcher } = await boot();

/** The characters set in a row, each scaled to EM * f tall, black on white, as a PNG. */
function row(paths: Path[], f: number, file: string) {
  const h = EM * f, gap = 0.3 * h, pad = 0.6 * h;
  const boxes = paths.map((p) => p.computeTightBounds());
  const widths = boxes.map((b) => ((b[2] - b[0]) / Math.max(b[3] - b[1], 1)) * h);
  const W = Math.ceil(2 * pad + widths.reduce((a, b) => a + b, 0) + gap * (paths.length - 1));
  const surf = ck.MakeSurface(W, Math.ceil(h + 2 * pad))!;
  const c = surf.getCanvas();
  c.clear(ck.WHITE);
  const paint = new ck.Paint();
  paint.setAntiAlias(true);
  paint.setColor(ck.BLACK);
  let x = pad;
  paths.forEach((p, i) => {
    const b = boxes[i];
    const k = h / Math.max(b[3] - b[1], 1);
    c.save();
    c.translate(x - b[0] * k, pad + b[3] * k); // y up to y down
    c.scale(k, -k);
    c.drawPath(p, paint);
    c.restore();
    x += widths[i] + gap;
  });
  const img = surf.makeImageSnapshot();
  writeFileSync(file, img.encodeToBytes()!);
  img.delete();
  paint.delete();
  surf.dispose(); // frees the pixels; delete() alone does not
}

interface Case { look: number; text: string; lang: string; drawn: string; pngs: string[] }
const cases: Case[] = [];
for (const li of looks) {
  for (const [text, lang] of CAPITALS.includes(LOOKS[li].face) && !flag("--text") ? LATIN : texts) {
    const caught: Path[] = [];
    const req = { ...LOOKS[li], text, seed: li + 1, coarse: 1 } as Request;
    const s = await drawSeal(req, faces, "", fetcher, (_, p) => caught.push(p.copy()));
    // a Latin name reads left to right and top to bottom, though the seal's columns run right to left
    if (lang === "en-US") {
      const mid = (p: Path) => { const b = p.computeTightBounds(); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[3] - b[1]]; };
      caught.sort((a, b) => { const [ax, ay, ah] = mid(a), [bx, by] = mid(b); return Math.abs(ay - by) > ah / 4 ? by - ay : ax - bx; });
    }
    // Vision often sees no text in one character alone: a one-character seal is read three times over
    if (caught.length === 1) caught.push(caught[0].copy(), caught[0].copy());
    const pngs = SIZES.map((f, k) => {
      const file = `${out}/rows/${li}-${text}-${k}.png`;
      row(caught, f, file);
      return file;
    });
    caught.forEach((p) => p.delete());
    cases.push({ look: li, text, lang, drawn: caught.length === 3 && Array.from(s.chars).length === 1 ? s.chars.repeat(3) : s.chars, pngs });
  }
}

const jobs = cases.flatMap((c) => c.pngs.map((png) => ({ png, lang: c.lang })));
writeFileSync(`${out}/jobs.json`, JSON.stringify(jobs));
const reads: string[] = JSON.parse(execFileSync(`${homedir()}/Library/Logs/yinni/bin/ocr`, [`${out}/jobs.json`], { maxBuffer: 1 << 26 }).toString());

// a Latin name reads in any case
const norm = (s: string) => s.replace(/\s+/g, "").toUpperCase();

/** The indices of `a` that a longest common subsequence with `b` keeps: the characters read. */
function lcs(a: string[], b: string[]): Set<number> {
  const L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const kept = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) kept.add(i++), j++;
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return kept;
}
const results = cases.map((c, i) => {
  const mine = reads.slice(i * SIZES.length, (i + 1) * SIZES.length).map(norm);
  const read = mine.reduce((best, r) => (mine.filter((x) => x === r).length > mine.filter((x) => x === best).length ? r : best), mine[0]);
  const want = Array.from(norm(c.drawn));
  const kept = lcs(want, Array.from(read));
  const wrong = want.filter((_, j) => !kept.has(j));
  return { look: c.look, text: c.drawn, read, reads: mine, pass: read === norm(c.drawn), wrong };
});
writeFileSync(`${out}/gate.json`, JSON.stringify(results, null, 1));

let fails = 0;
for (const li of looks) {
  const mine = results.filter((r) => r.look === li);
  const bad = mine.filter((r) => !r.pass);
  fails += bad.length;
  console.log(`${String(li).padStart(2)} ${describe(LOOKS[li]).padEnd(62)} ${mine.length - bad.length}/${mine.length}${bad.length ? "  " + bad.map((r) => `${r.text}→${r.read || "∅"}`).join("  ") : ""}`);
}
const chars = new Map<string, number>();
for (const r of results) for (const ch of r.wrong) chars.set(ch, (chars.get(ch) ?? 0) + 1);
console.log(`${results.length - fails}/${results.length} rows read back; misread characters: ${[...chars].sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c}×${n}`).join(" ") || "none"}`);
