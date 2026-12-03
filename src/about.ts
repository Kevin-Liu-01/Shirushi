// The about page: a Latin name read into characters syllable by syllable, each character with
// its pinyin, and the table of sounds a reading by sound draws on, its cells lit as they are used.

import { CUNEI_CONSONANTS, CUNEI_VOWELS, cuneiform, egyptianSounds, type Ancient, type Script } from "./ancient.js";
import { nameRows } from "./chars.js";
import { COLS, GRID, phones, read, type How } from "./transliterate.js";
import { ancientLine, canSpeak, hearButton, LANGUAGE, play, speak, type Tongue } from "./speak.js";

/** A speaker that reads `line` in `lang`, saying in its title when the browser has no voice. */
function hearing(label: string, line: () => string, lang: Tongue): HTMLButtonElement {
  const b = hearButton(label);
  b.addEventListener("click", () => {
    b.title = label;
    b.classList.remove("none");
    void play(b, line(), lang, (l) => {
      b.title = `This browser has no ${LANGUAGE[l]} voice`;
      b.classList.add("none");
    });
  });
  return b;
}

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!;
const input = $<HTMLInputElement>("#name");
const out = $<HTMLElement>(".reading");
const table = $<HTMLTableElement>(".sounds .grid");

const HOW: Record<How, string> = {
  given: "a name Chinese already writes this way",
  family: "a family name Chinese already writes this way",
  surname: "a surname, written as its own character",
  pinyin: "read as pinyin",
  sound: "read sound by sound",
  word: "a word with characters of its own",
};
const ORDER = { "surname first": "The surname comes first, as it does at home.", "given name first": "The given name comes first, as it does in English.", "as typed": "" };

/** The table's rows, with the label each onset shows. */
const ROWS: [string, string][] = [["", "vowel"], ...Object.keys(GRID).filter((k) => k).map((k): [string, string] => [k, k === "kw" ? "qu" : k])];
const LABEL: Record<string, string> = { "": "alone" };

let pinyin: Record<string, string> = {};
let ancient: Ancient | null = null;

/** A sign as an inline drawing from its outline, y up in font units. */
function signSvg(script: Script, key: string): string {
  const { d, box: [x0, y0, x1, y1] } = script.signs[script.keys[key]];
  return `<svg class="sign" viewBox="${x0} ${-y1} ${x1 - x0} ${y1 - y0}" aria-hidden="true"><path transform="scale(1 -1)" d="${d}"/></svg>`;
}

/** Every Egyptian sign, with the sounds it spells and what it shows. */
function drawEgyptSigns() {
  if (!ancient) return;
  const e = ancient.egyptian, box = $<HTMLElement>("#egypt-signs");
  const bySign = new Map<string, string[]>();
  for (const [sound, cp] of Object.entries(e.keys)) bySign.set(cp, [...(bySign.get(cp) ?? []), sound]);
  box.replaceChildren(
    ...[...bySign.entries()].map(([cp, sounds]) => {
      const card = el("figure", "card");
      card.dataset.sign = cp;
      card.innerHTML = signSvg(e, sounds[0]);
      const cap = el("figcaption");
      cap.append(el("b", "", sounds.join(", ")), el("span", "", e.names[sounds[0]]));
      card.append(cap);
      return card;
    }),
  );
}

/** The cuneiform syllables, a consonant a row and a vowel a column, and the vowels alone. */
function drawCuneiGrid() {
  if (!ancient) return;
  const c = ancient.cuneiform, grid = $<HTMLTableElement>("#cunei-grid");
  const head = el("tr");
  head.append(el("th"));
  for (const v of CUNEI_VOWELS) head.append(el("th", "", v));
  const rows = [["", "vowel"], ...CUNEI_CONSONANTS.map((k) => [k, k])].map(([k, label]) => {
    const tr = el("tr");
    tr.append(el("th", "", label));
    for (const v of CUNEI_VOWELS) {
      const key = k + v, td = el("td");
      td.dataset.syllable = key;
      if (c.keys[key]) td.innerHTML = `${signSvg(c, key)}<i>${key}</i>`;
      tr.append(td);
    }
    return tr;
  });
  grid.replaceChildren(el("thead"), el("tbody"));
  grid.tHead!.append(head);
  grid.tBodies[0].append(...rows);
}

/** The name in hieroglyphs and in cuneiform, sign by sign, with the signs it uses lit. */
function drawAncient(text: string) {
  if (!ancient) return;
  const words = nameRows(text).words.map((w) => w.toLowerCase());
  const e = ancient.egyptian, c = ancient.cuneiform;
  for (const n of document.querySelectorAll(".signs .on, .syllabary .on")) n.classList.remove("on");
  const egypt = $<HTMLElement>("#egypt-spell"), cunei = $<HTMLElement>("#cunei-spell");
  if (!words.length) {
    egypt.replaceChildren();
    cunei.replaceChildren();
    return;
  }
  const said = (face: "hiero" | "cunei", spelt: string[][]) => {
    const line = ancientLine(spelt, face);
    const row = el("div", "say");
    if (canSpeak) row.append(hearing(face === "hiero" ? "Hear the hieroglyphs" : "Hear the cuneiform", () => line, "it-IT"));
    row.append(el("span", "line", line));
    return row;
  };
  egypt.replaceChildren(
    said("hiero", words.map((w) => egyptianSounds(phones(w)).flatMap((s) => s.keys))),
    ...words.map((w) => {
      const line = el("div", "pieces");
      for (const { sound, keys } of egyptianSounds(phones(w))) {
        const box = el("span", "piece");
        box.append(el("span", "letters", sound));
        const signs = el("span", "glyphs");
        signs.innerHTML = keys.map((k) => signSvg(e, k)).join("");
        box.append(signs, el("span", "what", keys.map((k) => e.names[k]).join(", ")));
        line.append(box);
        for (const k of keys) document.querySelector(`.signs [data-sign="${e.keys[k]}"]`)?.classList.add("on");
      }
      return line;
    }),
  );
  cunei.replaceChildren(
    said("cunei", words.map((w) => cuneiform(phones(w), c.keys))),
    ...words.map((w) => {
      const line = el("div", "pieces");
      for (const syl of cuneiform(phones(w), c.keys)) {
        const box = el("span", "piece");
        box.append(el("span", "letters", syl));
        const sign = el("span", "glyphs");
        sign.innerHTML = signSvg(c, syl);
        const name = c.names[syl];
        box.append(sign, el("span", "what", name.toLowerCase() === syl ? "" : `sign ${name}`));
        line.append(box);
        document.querySelector(`.syllabary [data-syllable="${syl}"]`)?.classList.add("on");
      }
      return line;
    }),
  );
}

const el = (tag: string, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** A character with its pinyin under it. */
function glyph(ch: string): HTMLElement {
  const s = el("span", "ch");
  s.append(el("b", "", ch), el("i", "", pinyin[ch] ?? ""));
  s.lang = "zh-Hant";
  return s;
}

function drawTable() {
  const head = el("tr");
  head.append(el("th"));
  for (const c of COLS) head.append(el("th", "", LABEL[c] ?? c));
  const rows = ROWS.map(([onset, label]) => {
    const tr = el("tr");
    tr.append(el("th", "", label));
    [...GRID[onset]].forEach((ch, i) => {
      const td = el("td");
      td.dataset.cell = `${onset}/${COLS[i]}`;
      td.append(glyph(ch));
      tr.append(td);
    });
    return tr;
  });
  table.replaceChildren(el("thead"), el("tbody"));
  table.tHead!.append(head);
  table.tBodies[0].append(...rows);
}

function render() {
  const text = input.value;
  drawAncient(text);
  history.replaceState(null, "", text.trim() ? `?t=${encodeURIComponent(text)}` : location.pathname);
  for (const td of table.querySelectorAll("td.on")) td.classList.remove("on");
  const r = read(text);
  if (!r) {
    out.replaceChildren(el("p", "empty", "Type a name in Latin letters."));
    return;
  }
  const result = el("div", "result");
  const chars = el("p", "chars");
  for (const ch of r.chars) chars.append(glyph(ch));
  const carve = el("a", "carve", "Carve it") as HTMLAnchorElement;
  carve.href = `/?t=${encodeURIComponent(text)}`;
  result.append(chars);
  if (canSpeak) result.append(hearing("Hear it", () => r.chars, "zh-CN"));
  result.append(carve);
  if (ORDER[r.order]) result.append(el("p", "order", ORDER[r.order]));
  const parts = el("ol", "parts");
  for (const p of r.parts) {
    const li = el("li");
    const head = el("p", "word");
    head.append(el("span", "", p.word));
    if (canSpeak) head.append(hearing(`Hear ${p.word}`, () => p.chars, "zh-CN"));
    head.append(el("span", "kind", HOW[p.how]));
    const pieces = el("div", "pieces");
    for (const piece of p.pieces) {
      const box = el("span", "piece");
      box.append(el("span", "letters", piece.letters));
      const row = el("span", "glyphs");
      for (const ch of piece.chars) row.append(glyph(ch));
      box.append(row);
      pieces.append(box);
      if (piece.cell) table.querySelector(`td[data-cell="${piece.cell.join("/")}"]`)?.classList.add("on");
    }
    li.append(head, pieces);
    parts.append(li);
  }
  out.replaceChildren(result, parts);
}

if (canSpeak) {
  document.body.classList.add("speaks");
  const tap = (box: Element, read: (hit: HTMLElement) => [string, Tongue] | null) =>
    box.addEventListener("click", (e) => {
      const hit = (e.target as Element).closest<HTMLElement>("td, .card");
      const said = hit && read(hit);
      if (said) void speak(...said);
    });
  tap(table, (td) => (td.querySelector("b")?.textContent ? [td.querySelector("b")!.textContent!, "zh-CN"] : null));
  tap($("#cunei-grid"), (td) => (td.dataset.syllable && td.querySelector("svg") ? [ancientLine([[td.dataset.syllable]], "cunei"), "it-IT"] : null));
  tap($("#egypt-signs"), (card) => {
    const sound = card.querySelector("b")?.textContent?.split(",")[0].trim();
    return sound ? [ancientLine([[sound]], "hiero"), "it-IT"] : null;
  });
}

const start = new URLSearchParams(location.search).get("t");
if (start) input.value = start;
input.addEventListener("input", render);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") input.blur();
});
for (const b of document.querySelectorAll<HTMLButtonElement>(".examples button")) {
  b.addEventListener("click", () => {
    input.value = b.textContent ?? "";
    render();
  });
}

Promise.all([
  fetch("/pinyin.json").then((r) => r.json()).then((p: Record<string, string>) => (pinyin = p)),
  fetch("/ancient.json").then((r) => r.json()).then((a: Ancient) => (ancient = a)),
])
  .catch(() => {})
  .finally(() => {
    drawTable();
    drawEgyptSigns();
    drawCuneiGrid();
    render();
  });

// On a screen with margins, each reference the list marks with a section stands beside that
// section while it is being read: as a section reaches the reading line, two fifths of the way
// down the screen, its seals fade in, the left one first, and the last section's fade out. So at
// most two stand in the margins at a time. The list stays the one source.
const railed: HTMLElement[] = [];
for (const item of document.querySelectorAll<HTMLElement>(".ref-list [data-rail]")) {
  const [where, side] = item.dataset.rail!.split(" ");
  const section = document.getElementById(where);
  if (!section) continue;
  const fig = item.querySelector("figure")!.cloneNode(true) as HTMLElement;
  fig.classList.add("ref", side);
  fig.setAttribute("aria-hidden", "true"); // the list below names it once for a screen reader
  for (const a of fig.querySelectorAll("a")) a.tabIndex = -1;
  section.append(fig);
  if (!railed.includes(section)) railed.push(section);
}
let reading: HTMLElement | null | undefined;
/** The section at the reading line, or the one just above it while the line crosses the gap after it. */
function follow() {
  const line = innerHeight * 0.4;
  let now: HTMLElement | null = null;
  for (const s of railed) {
    const r = s.getBoundingClientRect();
    if (r.top <= line && r.bottom + 60 > line) now = s;
  }
  if (now === reading) return;
  reading = now;
  for (const s of railed) for (const fig of s.querySelectorAll(":scope > .ref")) fig.classList.toggle("on", s === now);
}
let queued = false;
const soon = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    follow();
  });
};
addEventListener("scroll", soon, { passive: true });
addEventListener("resize", soon);
// the reading and the tables change the page's height as a name is typed
new ResizeObserver(soon).observe(document.body);
follow();
