// The characters a seal carves, kept apart from the drawing code so the page's own script
// stays small.

/** The most characters one seal holds. */
export const MAX = 12;

/** Hanzi, kana and Hangul: the scripts seals are carved in. */
export function sealable(ch: string): boolean {
  const c = ch.codePointAt(0)!;
  return (c >= 0x3400 && c <= 0x9fff) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0x3041 && c <= 0x30ff) || (c >= 0xac00 && c <= 0xd7a3) || c === 0x3005;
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
