// The pinyin of the characters Yinni reads, from the Han to Latin transform macOS ships
// (tools/pinyin.swift):
// - public/pinyin.json: every character a Latin reading can write, for the how page, with the
//   reading a name takes where a character has more than one;
// - public/py/: every hanzi the set carves, 256 code points a file, so hieroglyphs and cuneiform
//   can spell typed hanzi by their sounds and a seal fetches only the files its characters fall in.
//
//   pnpm tsx tools/pinyin.ts

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { characters } from "../src/transliterate.js";
import { parse } from "../src/seal/medians.js";
import { sealable } from "../src/chars.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Characters whose first reading is not the one names use: 塞 in 塞繆爾 (Samuel), 什 in
 * 阿什莉 (Ashley), 柏 in 安柏 (Amber), and the surnames 曾, 區, 朴 and 長谷川's 長. */
const NAMES: Record<string, string> = { 塞: "sài", 繆: "miù", 什: "shí", 柏: "bó", 曾: "zēng", 區: "ōu", 朴: "piáo", 長: "cháng" };

/** Characters whose first reading is not the commoner one: 長 is cháng in 長樂未央 and in names. */
const TYPED: Record<string, string> = { 長: "cháng" };

// every hanzi the set carves: the stroke medians in public/m, less kana and Hangul
const han: string[] = [];
for (const f of readdirSync(`${ROOT}public/m`).filter((f) => f.endsWith(".bin"))) {
  const buf = readFileSync(`${ROOT}public/m/${f}`);
  for (const ch of parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).keys()) {
    const c = ch.codePointAt(0)!;
    if (ch.length <= 2 && sealable(ch) && !(c >= 0x3041 && c <= 0x30ff) && !(c >= 0xac00 && c <= 0xd7a3)) han.push(ch);
  }
}

const names = characters();
const lines = execFileSync("swift", [`${ROOT}tools/pinyin.swift`], { input: [...new Set([...names, ...han])].join("\n"), maxBuffer: 1 << 26 }).toString().trim().split("\n");
const icu = new Map(lines.map((l) => l.split("\t") as [string, string]));

const named: Record<string, string> = {};
for (const ch of names) named[ch] = NAMES[ch] ?? icu.get(ch) ?? "";
writeFileSync(`${ROOT}public/pinyin.json`, JSON.stringify(named) + "\n");

const shards = new Map<number, Record<string, string>>();
for (const ch of han.sort()) {
  const py = TYPED[ch] ?? icu.get(ch);
  if (!py) continue;
  const k = ch.codePointAt(0)! >> 8;
  if (!shards.has(k)) shards.set(k, {});
  shards.get(k)![ch] = py;
}
rmSync(`${ROOT}public/py`, { recursive: true, force: true });
mkdirSync(`${ROOT}public/py`);
for (const [k, m] of shards) writeFileSync(`${ROOT}public/py/${k.toString(16)}.json`, JSON.stringify(m) + "\n");
console.log(`public/pinyin.json: ${names.length} characters; public/py: ${han.length} hanzi in ${shards.size} files`);
