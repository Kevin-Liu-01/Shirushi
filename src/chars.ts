// The characters a seal carves, kept apart from the drawing code so the page's own script
// stays small.

/** The most characters one seal holds. */
export const MAX = 12;

/** Hanzi, kana and Hangul: the scripts seals are carved in. */
export function sealable(ch: string): boolean {
  const c = ch.codePointAt(0)!;
  return (c >= 0x3400 && c <= 0x9fff) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0x3041 && c <= 0x30ff) || (c >= 0xac00 && c <= 0xd7a3) || c === 0x3005;
}

/** A Latin name's initials, which the Katagami faces carve when the name has no character a
 * seal carves: the first letters of its first and last words, both letters of a two-letter
 * word such as KL, or the first letter of one longer word. Accents are dropped. */
export function initials(name: string): string {
  if (Array.from(name).some(sealable)) return "";
  const words = Array.from(name.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().matchAll(/[A-Z]+/g), (m) => m[0]);
  const first = words[0], last = words[words.length - 1];
  if (!first || !last) return "";
  if (words.length === 1) return first.length === 2 ? first : first.charAt(0);
  return first.charAt(0) + last.charAt(0);
}

/** How much a word split in half costs against the stone it fills: GENERAL TRANSLATION sets
 * GENERAL over TRANS over LATION, where splitting both fills a little more. */
const SPLIT = 0.1;

/** The share of a square stone a set of rows fills: each row a band of the stone's height, a
 * letter and its gap about 0.85 of a capital's height wide, and a row stretched up to 1.6 to
 * fill its band before it stands shorter. */
const filled = (rows: string[]) => rows.reduce((s, r) => s + Math.min(1, (1.6 * rows.length) / (0.85 * r.length)), 0) / rows.length;

const VOWEL = /[AEIOUY]/;
const PAIR = /^(SH|CH|TH|PH|GH|WH|CK|NG|QU)/;
const ONSET = /^(SH|CH|TH|PH|WH|QU|BL|BR|CL|CR|DR|FL|FR|GL|GR|PL|PR|SC|SK|SL|SM|SN|SP|ST|SW|TR|TW|WR)/;
const consonant = (c = "") => c !== "" && !VOWEL.test(c);

/** A long word in two, broken as it is hyphenated, or null when it has no such break: at the
 * break nearest its middle, at most two letters off it, that falls between two consonants or
 * after a vowel, leaves three letters each side, never parts SH, CH, TH, PH, GH, WH, CK, NG or
 * QU, and starts the second half as a word can start. TRANSLATION is TRANS LATION, MAXWELL is
 * MAX WELL and RICHARDSON is RICHARD SON; MICHAEL stays whole. Between two breaks as near, a
 * consonant pair and then the later break win. */
function half(w: string): [string, string] | null {
  let at = -1, best = Infinity;
  for (let p = 3; p <= w.length - 3; p++) {
    const a = w[p - 1], rest = w.slice(p);
    if (PAIR.test(a + rest[0])) continue;
    if (consonant(rest[0]) && consonant(rest[1]) && !ONSET.test(rest)) continue;
    const pair = consonant(a) && consonant(rest[0]);
    if (!pair && !(VOWEL.test(a) && consonant(rest[0]))) continue;
    const off = Math.abs(p - w.length / 2);
    const d = off - (pair ? 0.1 : 0) - p * 0.01;
    if (off <= 2 && d < best) [at, best] = [p, d];
  }
  return at < 0 ? null : [w.slice(0, at), w.slice(at)];
}

/** A Latin name's words in capitals, as the rows a seal sets them in. A word longer than six
 * letters may split in two where it hyphenates, and of every way to split them the rows that
 * fill the stone best win, less SPLIT for each word split, up to four rows. A name of more than three words keeps
 * its first and last. Accents are dropped. Empty when the name has a character a seal carves. */
export function nameRows(name: string): { rows: string[]; words: string[] } {
  if (Array.from(name).some(sealable)) return { rows: [], words: [] };
  let words = Array.from(name.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().matchAll(/[A-Z]+/g), (m) => m[0]);
  if (words.length > 3) words = [words[0], words[words.length - 1]];
  let rows = words, best = -Infinity;
  for (let m = 0; m < 1 << words.length; m++) {
    const split = words.map((w, i) => (m >> i) & 1);
    const halves = words.map((w, i) => (split[i] && w.length > 6 ? half(w) : null));
    if (split.some((s, i) => s && !halves[i])) continue;
    const set = words.flatMap((w, i) => halves[i] ?? [w]);
    const score = filled(set) - SPLIT * split.reduce((a, b) => a + b, 0);
    if (set.length <= 4 && score > best) [rows, best] = [set, score];
  }
  return { rows, words };
}

/** What completes a name seal, so the seal holds four characters as carvers prefer: 之印
 * after a name of one or two characters, 印 alone after three, and 인 after a Hangul name,
 * as a Korean dojang ends. Nothing when the name already ends that way. */
export function sealEnding(name: string): string {
  const chars = Array.from(name).filter(sealable);
  const last = chars[chars.length - 1];
  if (!chars.length || last === "印" || last === "인") return "";
  if (chars.some((c) => c.codePointAt(0)! >= 0xac00)) return "인";
  return chars.length >= 3 ? "印" : "之印";
}
