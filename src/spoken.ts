// What a name sounds like, a word at a time, for the scripts that spell by sound: Egyptian
// hieroglyphs and cuneiform. A Latin name is read by its spelling (transliterate.ts); hanzi by
// their Mandarin pinyin, from public/py/; kana by their romaji; Hangul by its Revised
// Romanization. Each word comes as the sounds ancient.ts knows: the vowels a e i o u and ai, and
// the consonants b p d t g k f v s z sh h r m n l w y ch j kw.

import { nameRows, sealable } from "./chars.js";
import { phones } from "./transliterate.js";

/** A word to spell: what it is written as, how it reads, and its sounds. */
export interface Said {
  word: string;
  reads: string;
  phones: string[];
}

type Fetcher = (url: string) => Promise<ArrayBuffer | null>;

// ---- hanzi -------------------------------------------------------------------------------

const shards = new Map<number, Promise<Record<string, string>>>();

/** The pinyin of each character, with its tone marks, or "" where public/py has none. */
async function pinyinOf(chars: string[], base: string, fetcher: Fetcher): Promise<string[]> {
  return Promise.all(
    chars.map(async (ch) => {
      const k = ch.codePointAt(0)! >> 8;
      let p = shards.get(k);
      if (!p) {
        p = fetcher(`${base}py/${k.toString(16)}.json`).then((b) => (b ? JSON.parse(new TextDecoder().decode(b)) : {}));
        shards.set(k, p);
      }
      return (await p)[ch] ?? "";
    }),
  );
}

/** Pinyin initials as the sounds ancient.ts writes: q as ch, x as sh, zh as j, c as ts. */
const INITIAL: [string, string[]][] = [
  ["zh", ["j"]], ["ch", ["ch"]], ["sh", ["sh"]], ["b", ["b"]], ["p", ["p"]], ["m", ["m"]], ["f", ["f"]], ["d", ["d"]], ["t", ["t"]],
  ["n", ["n"]], ["l", ["l"]], ["g", ["g"]], ["k", ["k"]], ["h", ["h"]], ["j", ["j"]], ["q", ["ch"]], ["x", ["sh"]], ["r", ["r"]],
  ["z", ["z"]], ["c", ["t", "s"]], ["s", ["s"]], ["y", ["y"]], ["w", ["w"]],
];

/** Pinyin finals by their sounds: ian sounds yen, ui is uei, iu is iou, and ü is written u. */
const FINAL: Record<string, string[]> = {
  a: ["a"], o: ["o"], e: ["e"], i: ["i"], u: ["u"], v: ["u"], ai: ["ai"], ei: ["e", "i"], ao: ["a", "o"], ou: ["o", "u"],
  an: ["a", "n"], en: ["e", "n"], ang: ["a", "n", "g"], eng: ["e", "n", "g"], ong: ["o", "n", "g"], er: ["e", "r"],
  ia: ["i", "a"], ie: ["i", "e"], iao: ["i", "a", "o"], iu: ["i", "o", "u"], ian: ["i", "e", "n"], in: ["i", "n"],
  iang: ["i", "a", "n", "g"], ing: ["i", "n", "g"], iong: ["i", "o", "n", "g"],
  ua: ["u", "a"], uo: ["u", "o"], uai: ["u", "ai"], ui: ["u", "e", "i"], uan: ["u", "a", "n"], un: ["u", "n"], uang: ["u", "a", "n", "g"],
  ue: ["u", "e"], ve: ["u", "e"], van: ["u", "e", "n"], vn: ["u", "n"],
};

/** One pinyin syllable's sounds: yi, wu and yu are the vowels alone, and after j, q, x and y a
 * u is ü, so juan sounds jüen. */
export function pinyinPhones(syllable: string): string[] {
  const s = syllable.normalize("NFD").replace(/ü/g, "v").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (s === "yi") return ["i"];
  if (s === "wu") return ["u"];
  if (s === "yu") return ["u"];
  const [init, sounds] = INITIAL.find(([i]) => s.startsWith(i)) ?? ["", []];
  let fin = s.slice(init.length);
  if (/^[jqxy]$/.test(init) && fin.startsWith("u")) fin = "v" + fin.slice(1);
  return [...sounds, ...(FINAL[fin] ?? [])];
}

// ---- kana --------------------------------------------------------------------------------

/** Each hiragana's romaji; katakana is read through its hiragana. Small ya, yu and yo join the
 * kana before them (kya), a small tsu doubles nothing, and the long-vowel mark is not written. */
const KANA: Record<string, string> = Object.fromEntries(
  ("あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno " +
    "はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa ゐi ゑe をo んn " +
    "がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo " +
    "ぁa ぃi ぅu ぇe ぉo ゔvu")
    .split(" ")
    .map((p) => [p[0], p.slice(1)]),
);
const SMALL_Y: Record<string, string> = { ゃ: "a", ゅ: "u", ょ: "o" };

/** Kana as romaji: きゃ as kya, しゅ as shu, ちょ as cho. */
export function romaji(kana: string): string {
  let out = "";
  for (const k of kana) {
    const c = k.codePointAt(0)!;
    const h = c >= 0x30a1 && c <= 0x30f6 ? String.fromCodePoint(c - 0x60) : k; // katakana to hiragana
    if (SMALL_Y[h]) {
      const before = out.replace(/[aiueo]$/, "");
      out = /(sh|ch|j)$/.test(before) ? before + SMALL_Y[h] : before + "y" + SMALL_Y[h];
    } else out += KANA[h] ?? "";
  }
  return out;
}

/** Romaji's sounds: shi, chi, tsu and fu as they are said. */
function romajiPhones(r: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < r.length; i++) {
    const two = r.slice(i, i + 2);
    if (two === "sh" || two === "ch") {
      out.push(two);
      i++;
    } else if (two === "ts") out.push("t");
    else out.push(r[i]);
  }
  return out;
}

// ---- Hangul ------------------------------------------------------------------------------

const LEAD = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const VOWEL = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const TAIL = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];

/** A Hangul syllable in the Revised Romanization, its final as it is said: 김 gim, 박 bak. */
export function hangulRoman(syllable: string): string {
  const s = syllable.codePointAt(0)! - 0xac00;
  return LEAD[Math.floor(s / 588)] + VOWEL[Math.floor((s % 588) / 28)] + TAIL[s % 28];
}

/** The Revised Romanization's sounds: eo is said o, eu u, ae and oe e. */
const HANGUL_SOUND: Record<string, string[]> = {
  kk: ["k"], tt: ["t"], pp: ["p"], ss: ["s"], jj: ["j"], ng: ["n", "g"], ae: ["e"], eo: ["o"], oe: ["w", "e"], eu: ["u"], ui: ["u", "i"],
};
function hangulPhones(r: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < r.length; i++) {
    const two = r.slice(i, i + 2);
    if (HANGUL_SOUND[two]) {
      out.push(...HANGUL_SOUND[two]);
      i++;
    } else if (two === "ch") {
      out.push("ch");
      i++;
    } else out.push(r[i]);
  }
  return out;
}

// ---- words -------------------------------------------------------------------------------

/** How many syllables go on each line. Hanzi and Hangul: one line for one or two, the first
 * alone over the rest for three (a surname over a given name), then up to three lines, the later
 * ones fuller. Kana: one line for a word of up to six, then two or three even lines. */
function lines(n: number, kana: boolean): number[] {
  if (!kana && n === 3) return [1, 2];
  const rows = kana ? Math.min(3, Math.ceil(n / 6)) : n <= 2 ? 1 : n <= 4 ? 2 : 3;
  return Array.from({ length: rows }, (_, i) => Math.floor((n * (i + 1)) / rows) - Math.floor((n * i) / rows));
}

const isKana = (c: number) => c >= 0x3041 && c <= 0x30ff;
const isHangul = (c: number) => c >= 0xac00 && c <= 0xd7a3;

/** Characters read into syllables, each with its romanization and sounds; a small kana joins
 * the one before it, and a character with no reading is left out. */
function syllables(chars: string[], py: Map<string, string>): Said[] {
  const out: Said[] = [];
  for (const ch of chars) {
    const c = ch.codePointAt(0)!;
    if (isKana(c)) {
      const last = out[out.length - 1];
      if ("ゃゅょャュョ".includes(ch) && last && isKana(last.word.codePointAt(0)!)) {
        last.word += ch;
        last.reads = romaji(last.word);
        last.phones = romajiPhones(last.reads);
        continue;
      }
      const r = romaji(ch);
      if (r) out.push({ word: ch, reads: r, phones: romajiPhones(r) });
    } else if (isHangul(c)) {
      const r = hangulRoman(ch);
      out.push({ word: ch, reads: r, phones: hangulPhones(r) });
    } else if (py.get(ch)) out.push({ word: ch, reads: py.get(ch)!, phones: pinyinPhones(py.get(ch)!) });
  }
  return out;
}

/** Syllables joined into one word, its pinyin a syllable at a time and its romaji and Revised
 * Romanization run together, as they are written: cháng lè, kyouto, minjun. */
const join = (s: Said[]): Said => {
  const han = s.every((x) => !isKana(x.word.codePointAt(0)!) && !isHangul(x.word.codePointAt(0)!));
  return { word: s.map((x) => x.word).join(""), reads: s.map((x) => x.reads).join(han ? " " : ""), phones: s.flatMap((x) => x.phones) };
};

/** The words of `text` to spell by sound: a Latin name's words, or hanzi, kana and Hangul read
 * into syllables, a word for each one typed with spaces between, or else set a line at a time. */
export async function spoken(text: string, base: string, fetcher: Fetcher): Promise<Said[]> {
  const typed = Array.from(text).filter(sealable);
  if (!typed.length) return nameRows(text).words.map((w) => ({ word: w, reads: w.toLowerCase(), phones: phones(w.toLowerCase()) }));
  const han = typed.filter((ch) => !isKana(ch.codePointAt(0)!) && !isHangul(ch.codePointAt(0)!));
  const py = new Map(han.length ? (await pinyinOf(han, base, fetcher)).map((p, i) => [han[i], p]) : []);
  const words = text.split(/\s+/).map((w) => syllables(Array.from(w).filter(sealable), py)).filter((w) => w.length);
  if (words.length !== 1) return words.map(join);
  const one = words[0];
  const out: Said[] = [];
  let at = 0;
  for (const n of lines(one.length, one.every((x) => isKana(x.word.codePointAt(0)!)))) out.push(join(one.slice(at, (at += n))));
  return out;
}
