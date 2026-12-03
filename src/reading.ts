// The reading in an open seal: how a name's sounds come together into the characters or signs
// that seal carves, syllable by syllable. The page loads this module only when a Latin name's
// seal opens in seal script, hieroglyphs or cuneiform, or a seal of hanzi, kana or Hangul opens
// in hieroglyphs or cuneiform.

import { cuneiform, egyptianSounds, type Ancient, type Script } from "./ancient.js";
import { sealable } from "./chars.js";
import { spoken } from "./spoken.js";
import { read, type How } from "./transliterate.js";

const fetcher = (url: string) => fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);

let pinyin: Record<string, string> = {};
let ancient: Ancient | null = null;
const ready = Promise.all([
  fetch("/pinyin.json").then((r) => r.json()).then((p) => (pinyin = p)),
  fetch("/ancient.json").then((r) => r.json()).then((a) => (ancient = a)),
]).catch(() => {});

const WHOLE: Partial<Record<How, string>> = {
  given: "as Chinese writes this name",
  family: "as Chinese writes this name",
  surname: "the surname's own character",
  word: "a word with characters of its own",
};
const ORDER = { "surname first": "The surname comes first, as it does at home.", "given name first": "", "as typed": "" };

const el = (tag: string, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** One syllable: the letters it reads, what they become, and how that sounds or what it shows. */
function piece(letters: string, made: Node, under: string): HTMLElement {
  const p = el("span", "piece");
  p.append(el("span", "spelt", letters), made, el("span", "under", under));
  return p;
}

function chars(text: string): HTMLElement {
  const s = el("span", "made", text);
  const c = text.codePointAt(0)!;
  s.lang = c >= 0xac00 && c <= 0xd7a3 ? "ko" : c >= 0x3041 && c <= 0x30ff ? "ja" : "zh-Hant";
  return s;
}

function sign(script: Script, key: string): HTMLElement {
  const { d, box: [x0, y0, x1, y1] } = script.signs[script.keys[key]];
  const s = el("span", "made");
  s.innerHTML = `<svg class="sign" viewBox="${x0} ${-y1} ${x1 - x0} ${y1 - y0}" aria-hidden="true"><path transform="scale(1 -1)" d="${d}"/></svg>`;
  return s;
}

/** A name's hieroglyph keys or cuneiform syllables, a word at a time, to read it aloud. */
export async function ancientSpelling(face: "hiero" | "cunei", text: string): Promise<string[][]> {
  await ready;
  if (!ancient) return [];
  const c = ancient.cuneiform;
  return (await spoken(text, "/", fetcher)).map((w) => (face === "hiero" ? egyptianSounds(w.phones).flatMap((s) => s.keys) : cuneiform(w.phones, c.keys)));
}

/** Fills `box` with the reading of `text` for a seal in `face`, or empties it when that face
 * reads nothing. */
export async function showReading(box: HTMLElement, face: string, text: string): Promise<void> {
  await ready;
  const lines: HTMLElement[] = [];
  let note = "";
  if (face === "seal") {
    const r = read(text);
    if (!r) return void box.replaceChildren();
    for (const part of r.parts) {
      const line = el("div", "pieces");
      const whole = WHOLE[part.how];
      if (whole) line.append(piece(part.word, chars(part.chars), `${[...part.chars].map((c) => pinyin[c] ?? "").join(" ")}, ${whole}`));
      else for (const p of part.pieces) line.append(piece(p.letters, chars(p.chars), [...p.chars].map((c) => pinyin[c] ?? "").join(" ")));
      lines.push(line);
    }
    note = ORDER[r.order];
  } else if (ancient && (face === "hiero" || face === "cunei")) {
    for (const w of await spoken(text, "/", fetcher)) {
      const line = el("div", "pieces");
      // hanzi, kana and Hangul first show their own reading: 長 cháng, 김 gim
      if (Array.from(w.word).some(sealable)) line.append(piece(w.reads, chars(w.word), ""));
      if (face === "hiero") {
        const e = ancient.egyptian;
        for (const { sound, keys } of egyptianSounds(w.phones)) for (const k of keys) line.append(piece(sound, sign(e, k), e.names[k].split(",")[0]));
      } else {
        const c = ancient.cuneiform;
        for (const syl of cuneiform(w.phones, c.keys)) line.append(piece(syl, sign(c, syl), c.names[syl].toLowerCase() === syl ? "" : `sign ${c.names[syl]}`));
      }
      if (line.childElementCount) lines.push(line);
    }
  }
  if (!lines.length) return void box.replaceChildren();
  // the how page reads Latin names
  const latin = !Array.from(text).some(sealable);
  const more = el("a", "more", "How names are read") as HTMLAnchorElement;
  more.href = `/about?t=${encodeURIComponent(text.trim())}`;
  box.replaceChildren(...lines, ...(note ? [el("p", "order", note)] : []), ...(latin ? [more] : []));
}
