// The how page: a Latin name read into characters syllable by syllable, each character with
// its pinyin, and the table of sounds a reading by sound draws on, its cells lit as they are used.

import { COLS, GRID, read, type How } from "./transliterate.js";

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!;
const input = $<HTMLInputElement>("#name");
const out = $<HTMLElement>(".reading");
const table = $<HTMLTableElement>(".grid");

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
  result.append(chars, carve);
  if (ORDER[r.order]) result.append(el("p", "order", ORDER[r.order]));
  const parts = el("ol", "parts");
  for (const p of r.parts) {
    const li = el("li");
    const head = el("p", "word");
    head.append(el("span", "", p.word), el("span", "kind", HOW[p.how]));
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

fetch("/pinyin.json")
  .then((r) => r.json())
  .then((p: Record<string, string>) => (pinyin = p))
  .catch(() => {})
  .finally(() => {
    drawTable();
    render();
  });
