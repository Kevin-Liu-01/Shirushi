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

/** A Latin name's words in capitals, as the rows a seal sets them in: a word longer than six
 * letters splits in two, and a seal holds three rows, so a longer name keeps its first and last
 * words. Accents are dropped. Empty when the name has a character a seal carves. */
export function nameRows(name: string): { rows: string[]; words: string[] } {
  if (Array.from(name).some(sealable)) return { rows: [], words: [] };
  let words = Array.from(name.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase().matchAll(/[A-Z]+/g), (m) => m[0]);
  if (words.length > 3) words = [words[0], words[words.length - 1]];
  const split = (w: string) => (w.length > 6 ? [w.slice(0, Math.ceil(w.length / 2)), w.slice(Math.ceil(w.length / 2))] : [w]);
  const rows = words.flatMap(split);
  return { rows: rows.length > 3 ? words : rows, words };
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
