// A name spelled in Egyptian hieroglyphs and in cuneiform by its sounds, which spoken.ts reads
// from a Latin name, hanzi, kana or Hangul. public/ancient.json holds each script's signs, keyed
// by sound, and tools/ancient.py writes it from the Noto fonts.

export interface Sign {
  d: string;
  box: [number, number, number, number];
}
export interface Script {
  upm: number;
  keys: Record<string, string>;
  /** what each Egyptian sign shows, or each cuneiform syllable's sign name */
  names: Record<string, string>;
  signs: Record<string, Sign>;
}
export interface Ancient {
  egyptian: Script;
  cuneiform: Script;
}

/** Each sound's Egyptian signs: e and i share the reed, u and w the quail chick, f and v the
 * viper; ai is the vulture and the reed, qu the basket and the quail chick. Vowels are written,
 * as names are spelled for visitors. */
const EGYPT: Record<string, string[]> = {
  a: ["a"], e: ["i"], i: ["i"], o: ["o"], u: ["w"], ai: ["a", "i"],
  b: ["b"], p: ["p"], d: ["d"], t: ["t"], g: ["g"], k: ["k"], f: ["f"], v: ["f"], s: ["s"], z: ["z"],
  sh: ["sh"], h: ["h"], r: ["r"], m: ["m"], n: ["n"], l: ["l"], w: ["w"], y: ["y"], ch: ["ch"], j: ["j"], kw: ["k", "w"],
};

/** A word's hieroglyph keys from its sounds, one sign a sound. */
export function egyptian(ph: string[]): string[] {
  return ph.flatMap((p) => EGYPT[p] ?? []);
}

/** A word's sounds, each with the hieroglyph keys that spell it. */
export function egyptianSounds(ph: string[]): { sound: string; keys: string[] }[] {
  return ph.map((sound) => ({ sound, keys: EGYPT[sound] ?? [] })).filter((x) => x.keys.length);
}

/** The cuneiform consonants and vowels, for /about's table of syllables. */
export const CUNEI_CONSONANTS = ["b", "d", "g", "h", "k", "l", "m", "n", "p", "q", "r", "s", "sh", "t", "z", "y", "w"];
export const CUNEI_VOWELS = ["a", "e", "i", "u"];

/** Akkadian has no o, f, v, ch or j: they are written u, p, w, sh and z. */
const CONS: Record<string, string> = {
  b: "b", p: "p", d: "d", t: "t", g: "g", k: "k", f: "p", v: "w", s: "s", z: "z", sh: "sh",
  h: "h", r: "r", m: "m", n: "n", l: "l", w: "w", y: "y", ch: "sh", j: "z", kw: "k",
};
const VOWEL: Record<string, string> = { a: "a", e: "e", i: "i", o: "u", u: "u" };

/** A word's cuneiform syllables from its sounds, as a scribe spells a foreign name: each
 * consonant with the vowel after it (ka), a vowel alone (a), a consonant with no vowel after it
 * joined to the vowel before it (an), and failing that, to the vowel of the next syllable (sa). */
export function cuneiform(sounds: string[], keys: Record<string, string>): string[] {
  const ph = sounds.flatMap((p) => (p === "ai" ? ["a", "i"] : [p]));
  const out: string[] = [];
  let open = ""; // the vowel the last syllable ends on, while it can still take a consonant
  for (let i = 0; i < ph.length; i++) {
    const v = VOWEL[ph[i]];
    if (v) {
      out.push(v);
      open = v;
      continue;
    }
    const c = CONS[ph[i]];
    if (!c) continue;
    const next = VOWEL[ph[i + 1] ?? ""];
    if (next) {
      out.push(c + next);
      open = next;
      i += 1;
    } else if (open && keys[open + c]) {
      out.push(open + c);
      open = "";
    } else {
      const ahead = ph.slice(i + 1).map((p) => VOWEL[p]).find(Boolean) ?? open ?? "u";
      out.push(c + (ahead || "u"));
      open = "";
    }
  }
  return out.filter((k) => keys[k]);
}
