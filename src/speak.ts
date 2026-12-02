// A seal read aloud with the browser's own voices: hanzi in Mandarin, kana in Japanese, Hangul in
// Korean and Latin letters in English. A hieroglyph or cuneiform spelling is read by its sounds
// in an Italian voice, which says Latin letters as they are written: ke-wi-in, li-u.

export type Tongue = "zh-CN" | "ja-JP" | "ko-KR" | "en-US" | "it-IT";

/** The language a run of characters is read in: kana makes it Japanese, Hangul Korean, any
 * other character Mandarin, and Latin letters English. */
export function tongue(text: string): Tongue {
  if (/[぀-ヿ]/.test(text)) return "ja-JP";
  if (/[가-힯ᄀ-ᇿ㄰-㆏]/.test(text)) return "ko-KR";
  if (/\p{Script=Han}/u.test(text)) return "zh-CN";
  return "en-US";
}

const synth = typeof speechSynthesis === "undefined" ? null : speechSynthesis;
let voices: SpeechSynthesisVoice[] = [];
const load = () => (voices = synth?.getVoices() ?? []);
load();
synth?.addEventListener("voiceschanged", load);

/** The browser's best voice for a language: a natural or network voice before a plain one. */
function voiceFor(lang: Tongue): SpeechSynthesisVoice | null {
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-");
  const mine = voices.filter((v) => norm(v).slice(0, 2).toLowerCase() === lang.slice(0, 2));
  const pool = mine.some((v) => norm(v) === lang) ? mine.filter((v) => norm(v) === lang) : mine;
  const rank = (v: SpeechSynthesisVoice) => (/natural|premium|enhanced|neural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
  return [...pool].sort((a, b) => rank(b) - rank(a))[0] ?? null;
}

/** Whether the browser can speak at all. */
export const canSpeak = Boolean(synth);

/** Speaks `text` in `lang`, stopping whatever was speaking. Resolves true when it has been
 * spoken, and false when the browser has no voice for the language. */
export function speak(text: string, lang: Tongue): Promise<boolean> {
  if (!synth || !text.trim()) return Promise.resolve(false);
  load();
  const voice = voiceFor(lang);
  if (voices.length && !voice) return Promise.resolve(false);
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  if (voice) u.voice = voice;
  u.rate = lang === "it-IT" ? 0.8 : 0.9;
  return new Promise((done) => {
    u.onend = () => done(true);
    u.onerror = () => done(false);
    synth.speak(u);
  });
}

/** The speaker button the pages put beside what it reads. */
export function hearButton(label: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "hear";
  b.title = label;
  b.setAttribute("aria-label", label);
  b.innerHTML = SPEAKER;
  return b;
}

/** A speaker with two sound waves (Lucide's volume-2, ISC license). */
export const SPEAKER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6a1.4 1.4 0 0 1-1 .4H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/></svg>`;

/** Plays a button's line: it lights while it speaks and says so when there is no voice. */
export async function play(b: HTMLButtonElement, text: string, lang: Tongue, missing: (lang: Tongue) => void = () => {}): Promise<void> {
  b.classList.add("on");
  const ok = await speak(text, lang);
  b.classList.remove("on");
  if (!ok && text.trim()) missing(lang);
}

/** The name of a language, for a note that the browser has no voice for it. */
export const LANGUAGE: Record<Tongue, string> = { "zh-CN": "Chinese", "ja-JP": "Japanese", "ko-KR": "Korean", "en-US": "English", "it-IT": "Italian" };

/** How a hieroglyph or cuneiform spelling is read aloud: the Egyptian signs' sounds run together
 * a word at a time, kifin for Kevin, and the cuneiform syllables joined by hyphens, ke-wi-in.
 * The quail chick reads u and q reads k, which the voice would otherwise say as letters. */
export function ancientLine(words: string[][], face: "hiero" | "cunei"): string {
  const say = (k: string) => (face === "hiero" && k === "w" ? "u" : k.replace("q", "k"));
  return words.map((w) => w.map(say).join(face === "hiero" ? "" : "-")).filter(Boolean).join(", ");
}
