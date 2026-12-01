// The pinyin of every character a Latin reading can write, for the how page: macOS's Han to
// Latin transform (tools/pinyin.swift), with the reading a name takes where a character has
// more than one.
//
//   pnpm tsx tools/pinyin.ts        # public/pinyin.json

import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { characters } from "../src/transliterate.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Characters whose first reading is not the one names use: 塞 in 塞繆爾 (Samuel), 什 in
 * 阿什莉 (Ashley), 柏 in 安柏 (Amber), and the surnames 曾, 區, 朴 and 長谷川's 長. */
const NAMES: Record<string, string> = { 塞: "sài", 繆: "miù", 什: "shí", 柏: "bó", 曾: "zēng", 區: "ōu", 朴: "piáo", 長: "cháng" };

const lines = execFileSync("swift", [`${ROOT}tools/pinyin.swift`], { input: characters().join("\n") }).toString().trim().split("\n");
const out: Record<string, string> = {};
for (const line of lines) {
  const [ch, py] = line.split("\t");
  out[ch] = NAMES[ch] ?? py;
}
writeFileSync(`${ROOT}public/pinyin.json`, JSON.stringify(out) + "\n");
console.log(`public/pinyin.json: ${Object.keys(out).length} characters`);
