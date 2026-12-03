// The page: the typed name carved in every style at once, and a sheet that holds one of them
// large on paper with its choices and its files. Seals are drawn by a pool of workers; this
// script only sends requests and shows the answers.

import { initials, MAX, nameRows, sealable, sealEnding } from "./chars.js";
import { FIRST_TEXT } from "./first.js";
import { ANCIENT, CAPITALS, describe, INKS, inkHex, TILE_COARSE } from "./look.js";
import { pasteFilter } from "./paste.js";
import { colourPicker, type Picker } from "./picker.js";
import type { Request } from "./seal/draw.js";
import { changes, readAddress } from "./share.js";
import { keepStyle, keptStyles, styleOf } from "./saved.js";
import { LOOKS, SHOWN, type Look } from "./styles.js";
import { tips } from "./tip.js";
import { ancientLine, canSpeak, LANGUAGE, play, tongue } from "./speak.js";

const NS = "http://www.w3.org/2000/svg";

interface Drawn {
  d: string;
  W: number;
  H: number;
  rule: string;
  chars: string;
  missing: string[];
}

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!;
const text = $<HTMLInputElement>("#text");
const mirror = $<HTMLSpanElement>(".mirror");
const yin = $<HTMLButtonElement>(".yin");
const note = $<HTMLParagraphElement>(".note");
/** The tiles by their style's place in LOOKS; the gallery shows them in SHOWN's order. */
const tiles = Array.from(document.querySelectorAll<HTMLButtonElement>(".tile")).sort((a, b) => Number(a.dataset.i) - Number(b.dataset.i));
const sheet = $<HTMLDialogElement>(".sheet");
const sealButton = $<HTMLButtonElement>(".sheet .seal");
const pasteButton = $<HTMLButtonElement>(".paste");
const resetButton = $<HTMLButtonElement>(".sheet .reset");
const fontInput = $<HTMLInputElement>("#font");
const faces = $<HTMLFieldSetElement>(".faces");
const guide = $<HTMLAnchorElement>(".guide");
const readingBox = $<HTMLElement>(".reading");
const lettersInitials = $<HTMLSpanElement>(".l-initials");
const lettersName = $<HTMLSpanElement>(".l-name");

// ---- state, kept in the address so a seal can be shared ----------------------------------

/** The sheet a shared address opens: its style's choices as changed, its impression and paste. */
const shared = readAddress(new URLSearchParams(location.search));
const state = { text: shared.text, yin: shared.yin, open: shared.open, look: { ...LOOKS[0] } as Look, seed: 1, paste: true, custom: "", ink: shared.ink };
text.value = state.text;
/** The hidden copy of the name that sizes the field, so the pencil follows the text. */
const grow = () => (mirror.textContent = text.value || text.placeholder);
grow();
yin.setAttribute("aria-pressed", String(state.yin));

let urlTimer = 0;
/** /about opens on a Latin name as typed, and on its own example otherwise. */
const setGuide = () => (guide.href = initials(state.text) ? `/about?t=${encodeURIComponent(state.text.trim())}` : "/about");
setGuide();
function syncURL() {
  setGuide();
  clearTimeout(urlTimer);
  urlTimer = window.setTimeout(() => {
    const q = new URLSearchParams();
    if (state.text !== FIRST_TEXT) q.set("t", state.text);
    if (state.yin) q.set("y", "1");
    if (state.ink !== "cinnabar") q.set("k", state.ink.replace("#", ""));
    if (state.open >= 0) {
      q.set("v", String(state.open));
      for (const [k, v] of changes(state.open, state.look, state.seed)) q.set(k, v);
      if (!state.paste) q.set("p", "0");
    }
    const s = q.toString();
    history.replaceState(history.state, "", s ? `?${s}` : location.pathname);
  }, 200);
}

let reader: ((text: string) => string) | null = null;
let reading = false;

/** A Latin name read into characters for seal script. src/transliterate.ts loads on the first
 * Latin name, and the seals are drawn again once it has. */
function readLatin(): string {
  if (reader) return reader(state.text);
  if (!reading) {
    reading = true;
    import("./transliterate.js").then((m) => {
      reader = m.transliterate;
      drawGallery();
      drawSheet();
    });
  }
  return "";
}

/** The text a seal in a face carries: the name, completed when 之印 is on, or a faint 印 when
 * the face has nothing to carve. Seal script carves a Latin name read into characters,
 * hieroglyphs and cuneiform spell any name by its sounds, and every other face carves a Latin
 * name's initials. */
function sealText(face: string): { text: string; empty: boolean } {
  let name = state.text;
  const latin = !Array.from(name).some(sealable) && initials(name) !== "";
  // hieroglyphs and cuneiform spell a Latin name, or hanzi, kana and Hangul read aloud
  const said = latin || Array.from(name).some(sealable);
  if (ANCIENT.includes(face)) return { text: said ? name : "", empty: !said };
  if (!Array.from(name).some(sealable)) {
    if (face === "seal") name = latin ? readLatin() : "";
    else if (!latin) name = "";
  }
  return { text: name ? name + (state.yin ? sealEnding(name) : "") : "印", empty: !name };
}

// ---- the workers -------------------------------------------------------------------------

interface Job {
  key: string; // "t3" for tile 3, "s" for the sheet
  req: Request;
  done: (d: Drawn) => void;
}

const POOL = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
const workers = Array.from({ length: POOL }, () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }));
const idle = workers.slice();
const running = new Map<Worker, Job>();
let queue: Job[] = [];

function pump() {
  while (idle.length && queue.length) {
    const w = idle.pop()!;
    const job = queue.shift()!;
    running.set(w, job);
    w.postMessage({ type: "seal", req: job.req });
  }
}

/** Queue a job, replacing any queued job with the same key; the sheet goes first. */
function submit(job: Job) {
  queue = queue.filter((j) => j.key !== job.key);
  if (job.key === "s") queue.unshift(job);
  else queue.push(job);
  pump();
}

for (const w of workers) {
  w.onmessage = (e: MessageEvent) => {
    const m = e.data;
    if (m.type === "seal" || m.type === "error") {
      const job = running.get(w);
      running.delete(w);
      idle.push(w);
      if (job && m.type === "seal") job.done(m as Drawn);
      if (m.type === "error") say(m.error);
      pump();
    } else if (m.type === "font" && w === workers[0]) addCustom(m.family);
    else if (m.type === "font-error" && w === workers[0]) {
      faces.querySelector(".add")?.classList.remove("busy");
      say(m.error);
    }
  };
}

// ---- the characters each seal carves, to copy ---------------------------------------------

const COPY = '<svg class="cp" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></svg><svg class="ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const peeks = tiles.map((tile) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "peek";
  b.innerHTML = `<span lang="zh-Hant"></span>${COPY}`;
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.chars ?? "");
      b.classList.add("copied");
      setTimeout(() => b.classList.remove("copied"), 1200);
    } catch {
      say("The characters could not be copied here.");
    }
  });
  tile.parentElement!.append(b);
  return b;
});

/** The characters seal i carves, on its copy button. */
function setPeek(i: number, chars: string) {
  const b = peeks[i];
  b.dataset.chars = chars;
  b.querySelector("span")!.textContent = chars;
  b.setAttribute("aria-label", `Copy ${chars}`);
}
tiles.forEach((t, i) => setPeek(i, t.getAttribute("aria-label")!.split(",")[0]));

// ---- drawing into the page ---------------------------------------------------------------

function paint(svg: SVGSVGElement, s: Drawn) {
  svg.setAttribute("viewBox", `0 0 ${s.W} ${s.H}`);
  const path = svg.querySelector("path")!;
  path.setAttribute("d", s.d);
  path.setAttribute("fill-rule", s.rule);
}

function say(msg: string) {
  if (note.textContent !== msg) note.textContent = msg;
}

/** The note for a Latin name, its characters a link to /about, which shows how they were read. */
function sayRead(name: string, read: string, latin: string) {
  const a = document.createElement("a");
  a.href = `/about?t=${encodeURIComponent(name)}`;
  a.lang = "zh-Hant";
  a.textContent = read;
  note.replaceChildren(`${name} is transliterated as `, a, ` for the seal-script seals, spelled sign by sign in hieroglyphs and cuneiform, and carved as ${latin} or ${nameRows(name).words.join(" ")} in Katagami and in seal-script capitals.`);
}

let gen = 0;
function drawGallery() {
  const mine = ++gen;
  tiles.forEach((_, i) => drawTile(i, mine));
}

/** One style in the gallery, as you left it in the sheet or as the gallery has it. */
function drawTile(i: number, mine = gen) {
  const tile = tiles[i];
  const { look, seed } = styleOf(i);
  const { text: t, empty } = sealText(look.face);
  // the hieroglyph and cuneiform styles show for any name, the seal-script capitals only for a Latin one
  const hidden = (ANCIENT.includes(look.face) && empty) || (CAPITALS.includes(look.face) && !initials(state.text));
  tile.parentElement!.hidden = hidden;
  if (hidden) return;
  tile.classList.toggle("ghost", empty);
  submit({
    key: `t${i}`,
    req: { ...look, text: t, seed, coarse: TILE_COARSE },
    done: (s) => {
      if (mine !== gen) return;
      paint(tile.querySelector("svg")!, s);
      tile.setAttribute("aria-label", `${s.chars}, ${describe(look)}`);
      setPeek(i, s.chars);
      if (i === 0) {
        delete document.documentElement.dataset.shared;
        const typed = Array.from(state.text);
        const latin = initials(state.text);
        const read = latin && reader ? reader(state.text) : "";
        if (s.missing.length) say(`${s.missing.join(" ")} ${s.missing.length > 1 ? "are" : "is"} not in the set yet.`);
        else if (read) sayRead(state.text.trim(), read, latin);
        else if (latin) say(`Seal script carves hanzi, kana and Hangul, so the Katagami seals and seal-script capitals carve ${latin} or ${nameRows(state.text).words.join(" ")}.`);
        else if (typed.length && !typed.some(sealable)) say("Seals carve hanzi, kana, Hangul and Latin initials.");
        else if (typed.filter(sealable).length > MAX) say(`A seal holds ${MAX} characters.`);
        else say("");
      }
    },
  });
}

let shown: Drawn | null = null;
let press = false;
function drawSheet() {
  if (state.open < 0) return;
  resetButton.hidden = !changes(state.open, state.look, state.seed).toString();
  const { text: t, empty } = sealText(state.look.face);
  sealButton.classList.toggle("ghost", empty);
  // a Latin name in a Katagami face, seal-script capitals or a dropped font is carved as its initials or the whole name
  const latin = initials(state.text);
  sheet.classList.toggle("latin", latin !== "" && state.look.face !== "seal" && !ANCIENT.includes(state.look.face));
  lettersInitials.textContent = latin;
  // how the name's sounds become this seal's characters or signs, for a seal that reads it
  const face = state.look.face;
  if ((latin && face === "seal") || (ANCIENT.includes(face) && !empty)) {
    const text = state.text;
    import("./reading.js").then((m) => (state.text === text && state.look.face === face ? m.showReading(readingBox, face, text) : undefined));
  } else readingBox.replaceChildren();
  lettersName.textContent = state.text.trim().length > 16 ? `${state.text.trim().slice(0, 15)}…` : state.text.trim();
  submit({
    key: "s",
    req: { ...state.look, text: t, seed: state.seed },
    done: (s) => {
      shown = s;
      const svg = sealButton.querySelector("svg")!;
      paint(svg, s);
      svg.setAttribute("aria-label", `${s.chars}, ${describe(state.look, state.custom)}`);
      if (press) {
        press = false;
        sealButton.classList.remove("pressed");
        void sealButton.offsetWidth;
        sealButton.classList.add("pressed");
      }
    },
  });
}

// ---- the name ----------------------------------------------------------------------------

let typeTimer = 0;
function nameChanged() {
  state.text = text.value;
  syncURL();
  clearTimeout(typeTimer);
  typeTimer = window.setTimeout(() => {
    drawSheet();
    drawGallery();
  }, 60);
}
let composing = false;
text.addEventListener("compositionstart", () => (composing = true));
text.addEventListener("compositionend", () => {
  composing = false;
  nameChanged();
});
text.addEventListener("input", (e) => {
  grow();
  if (!composing && !(e as InputEvent).isComposing) nameChanged();
});
text.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) text.blur();
});
yin.addEventListener("click", () => {
  state.yin = !state.yin;
  yin.setAttribute("aria-pressed", String(state.yin));
  nameChanged();
});

// ---- the sheet ---------------------------------------------------------------------------

function syncControls() {
  for (const name of ["carve", "shape", "border", "divide", "face", "letters"] as const) {
    const el = sheet.querySelector<HTMLInputElement>(`input[name="${name}"][value="${state.look[name]}"]`);
    if (el) el.checked = true;
  }
}

function setPaste() {
  pasteButton.setAttribute("aria-pressed", String(state.paste));
  sealButton.querySelector("path")!.setAttribute("filter", state.paste ? "url(#paste-p)" : "");
  const old = document.getElementById("paste-p");
  if (old) old.outerHTML = pasteFilter("paste-p", state.seed + 8);
}

/** The seal as it stood when its sheet opened, so leaving keeps it only when it changed. */
let openedAs = "";

/** Keeps the open seal's style as you left it, and shows it so in the gallery. */
function keepOpen() {
  const now = changes(state.open, state.look, state.seed).toString();
  if (now === openedAs) return;
  keepStyle(state.open, state.look, state.seed);
  drawTile(state.open);
}

/** Opens style i as you left it, or as a shared address `from` sets it. */
function open(i: number, push = true, from?: { look: Partial<Look>; seed?: number }) {
  // stepping from one style to the next keeps the one you leave
  if (sheet.open && state.open >= 0) keepOpen();
  state.open = i;
  const kept = styleOf(i);
  state.look = from ? { ...LOOKS[i], ...from.look } : kept.look;
  state.seed = from ? (from.seed ?? i + 1) : kept.seed; // the stone the gallery showed
  openedAs = changes(i, state.look, state.seed).toString();
  syncControls();
  // the gallery's seal shows at once when it is this seal; the full cut replaces it when drawn
  const svg = sealButton.querySelector("svg")!;
  if (openedAs === changes(i, kept.look, kept.seed).toString()) {
    const tile = tiles[i].querySelector("svg")!;
    svg.setAttribute("viewBox", tile.getAttribute("viewBox")!);
    const p = tile.querySelector("path")!;
    svg.querySelector("path")!.setAttribute("d", p.getAttribute("d")!);
    svg.querySelector("path")!.setAttribute("fill-rule", p.getAttribute("fill-rule")!);
  } else svg.querySelector("path")!.setAttribute("d", "");
  shown = null;
  setPaste();
  if (!sheet.open) sheet.showModal();
  if (push) history.pushState({ sheet: true }, "");
  syncURL();
  drawSheet();
}

function close() {
  if (!sheet.open) return;
  sheet.close();
}
sheet.addEventListener("close", () => {
  const i = state.open;
  keepOpen();
  state.open = -1;
  syncURL();
  if (history.state?.sheet) history.back();
  tiles[i]?.focus();
});
addEventListener("popstate", () => {
  if (sheet.open && !history.state?.sheet) sheet.close();
});
$(".close").addEventListener("click", close);
tiles.forEach((t, i) => t.addEventListener("click", () => open(i)));

for (const name of ["carve", "shape", "border", "divide", "face", "letters"] as const) {
  sheet.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((el) =>
    el.addEventListener("change", () => {
      (state.look as unknown as Record<string, string>)[name] = el.value;
      syncURL();
      drawSheet();
    }),
  );
}

// the paste's colour, for the gallery and the sheet alike; a dark page shows each paste lighter
const own = $<HTMLButtonElement>(".inks .own");
/** The last colour of your own, which the rainbow dot returns to. */
let ownHex = INKS[state.ink] ? "#2e7d5b" : state.ink;
/** A colour of your own from either picker, which the other then shows. */
function chooseOwn(hex: string, other: Picker) {
  ownHex = state.ink = hex;
  other.set(hex);
  setInk();
  syncURL();
}
const picker = colourPicker("picker", (hex) => chooseOwn(hex, tintPicker));
const tintPicker = colourPicker("picker-all", (hex) => chooseOwn(hex, picker));
// in the sheet the picker drops from the rainbow dot over the choices below it as a popover; it
// stays inside the sheet, which as a modal dialog leaves only its own content live
picker.el.popover = "auto";
own.closest(".row")!.after(picker.el);
own.popoverTargetElement = picker.el;
picker.set(ownHex);
const GAP = 8;
/** Hangs a popover under the control that opens it, centred on it and kept on screen. It is
 * placed before it shows, while it has no width yet, so its CSS width stands in. */
function hangUnder(el: HTMLElement, anchor: HTMLElement) {
  const r = anchor.getBoundingClientRect(), w = el.offsetWidth || Math.min(280, innerWidth - 16);
  el.style.left = `${Math.min(Math.max(GAP, r.left + r.width / 2 - w / 2), innerWidth - w - GAP)}px`;
  el.style.top = `${r.bottom + GAP}px`;
}

// in the header a dot in the colour every seal is pressed in opens the pastes and a picker of
// your own, hung under it
const tint = $<HTMLButtonElement>(".name .tint");
const tints = $<HTMLElement>("#tints");
tints.append(tintPicker.el);
tint.popoverTargetElement = tints;
tintPicker.set(ownHex);
const placeTints = () => hangUnder(tints, tint);
const tintsOpen = () => tints.matches(":popover-open");
tints.addEventListener("beforetoggle", (e) => {
  const open = (e as ToggleEvent).newState === "open";
  tint.classList.toggle("open", open);
  if (open) placeTints();
});
addEventListener("scroll", () => tintsOpen() && placeTints(), { passive: true });
addEventListener("resize", () => tintsOpen() && placeTints());
tints.querySelectorAll<HTMLInputElement>('input[name="ink-all"]').forEach((el) =>
  el.addEventListener("change", () => {
    state.ink = el.value;
    setInk();
    syncURL();
  }),
);
const placePicker = () => hangUnder(picker.el, own);
const pickerOpen = () => picker.el.matches(":popover-open");
picker.el.addEventListener("beforetoggle", (e) => (e as ToggleEvent).newState === "open" && placePicker());
picker.el.addEventListener("toggle", (e) => {
  if ((e as ToggleEvent).newState !== "open") return;
  // the picker always drops below the dot: where the screen has no room, as on a phone, the sheet
  // scrolls up to make it, with room added at its foot where it cannot scroll that far
  const short = own.getBoundingClientRect().bottom + GAP + picker.el.offsetHeight + GAP - innerHeight;
  if (short <= 0) return;
  const room = sheet.scrollHeight - sheet.clientHeight - sheet.scrollTop;
  if (room < short) sheet.style.paddingBottom = `calc(max(16px, env(safe-area-inset-bottom)) + ${short - room}px)`;
  sheet.scrollBy({ top: short, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});
sheet.addEventListener("scroll", () => pickerOpen() && placePicker(), { passive: true });
addEventListener("resize", () => pickerOpen() && placePicker());
sheet.addEventListener("close", () => {
  if (pickerOpen()) picker.el.hidePopover();
  sheet.style.paddingBottom = "";
});
function setInk() {
  const pair = INKS[state.ink];
  const root = document.documentElement.style;
  // cinnabar is the page's own red, so it needs no light-dark()
  if (state.ink === "cinnabar") root.removeProperty("--print");
  else root.setProperty("--print", pair ? `light-dark(${pair[0]}, ${pair[1]})` : state.ink);
  document.querySelectorAll<HTMLInputElement>('input[name="ink"], input[name="ink-all"]').forEach((el) => (el.checked = el.value === state.ink));
  own.classList.toggle("on", !pair);
  own.style.setProperty("--c", ownHex);
  tint.style.setProperty("--c", pair ? `light-dark(${pair[0]}, ${pair[1]})` : state.ink);
}
sheet.querySelectorAll<HTMLInputElement>('input[name="ink"]').forEach((el) =>
  el.addEventListener("change", () => {
    state.ink = el.value;
    if (pickerOpen()) picker.el.hidePopover();
    setInk();
    syncURL();
  }),
);
// the rainbow dot takes the last colour of your own; as the picker's invoker it opens and closes it
own.addEventListener("click", () => {
  if (!INKS[state.ink]) return;
  state.ink = ownHex;
  setInk();
  syncURL();
});
setInk();

// Reset returns the seal to its gallery style and the impression the gallery first showed
resetButton.addEventListener("click", () => {
  if (state.open < 0) return;
  state.look = { ...LOOKS[state.open] };
  state.seed = state.open + 1;
  syncControls();
  setPaste();
  syncURL();
  drawSheet();
});

// every press of the stone leaves a new impression
sealButton.addEventListener("click", () => {
  state.seed = (state.seed % 9973) + 1 + Math.floor(Math.random() * 97);
  press = true;
  setPaste();
  syncURL();
  drawSheet();
});
pasteButton.addEventListener("click", () => {
  state.paste = !state.paste;
  setPaste();
  syncURL();
});

// the next and previous styles: arrow keys, or a swipe across the seal
/** The next or previous style in the order the gallery shows them, skipping hidden ones. */
function step(d: number) {
  if (state.open < 0) return;
  const shown = SHOWN.filter((i) => !tiles[i].parentElement!.hidden);
  const at = shown.indexOf(state.open);
  open(shown[(at + d + shown.length) % shown.length], false);
}
sheet.addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement).tagName === "INPUT" && (e.target as HTMLInputElement).type !== "radio") return;
  if (e.key === "ArrowRight" && !(e.target instanceof HTMLInputElement)) step(1);
  if (e.key === "ArrowLeft" && !(e.target instanceof HTMLInputElement)) step(-1);
});
let swipe: { x: number; y: number } | null = null;
const stage = $<HTMLDivElement>(".stage");
stage.addEventListener("pointerdown", (e) => (swipe = { x: e.clientX, y: e.clientY }));
stage.addEventListener("pointerup", (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
});

// ---- a font of your own ------------------------------------------------------------------

async function loadFont(file: File) {
  faces.querySelector(".add")?.classList.add("busy");
  const bytes = await file.arrayBuffer();
  for (const w of workers) w.postMessage({ type: "font", bytes: bytes.slice(0), name: file.name });
}

function addCustom(family: string) {
  const add = faces.querySelector(".add")!;
  add.classList.remove("busy");
  state.custom = family;
  let label = faces.querySelector<HTMLLabelElement>("label.custom");
  if (!label) {
    label = document.createElement("label");
    label.className = "custom";
    label.innerHTML = `<input type="radio" name="face" value="custom" /><span></span>`;
    faces.insertBefore(label, add);
    label.querySelector("input")!.addEventListener("change", () => {
      state.look.face = "custom";
      syncURL();
      drawSheet();
    });
  }
  label.querySelector("span")!.textContent = family;
  label.querySelector("input")!.checked = true;
  state.look.face = "custom";
  syncURL();
  drawSheet();
}

fontInput.addEventListener("change", () => {
  const f = fontInput.files?.[0];
  if (f) loadFont(f);
  fontInput.value = "";
});
addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e: DragEvent) => {
  e.preventDefault();
  const f = e.dataTransfer?.files?.[0];
  if (f) loadFont(f);
});

// ---- the files ---------------------------------------------------------------------------

function svgText(s: Drawn, paste: boolean) {
  const filter = paste ? `<defs>${pasteFilter("paste", state.seed + 8)}</defs>` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.W} ${s.H}" width="${s.W}" height="${s.H}"><title>${s.chars}</title>${filter}` +
    `<path fill="${inkHex(state.ink)}" fill-rule="${s.rule}"${paste ? ' filter="url(#paste)"' : ""} d="${s.d}"/></svg>\n`
  );
}

function give(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** The seal the sheet shows at full cut, waiting for it if it is still being drawn. */
function current(): Promise<Drawn> {
  if (shown) return Promise.resolve(shown);
  return new Promise((res) => {
    const t = setInterval(() => {
      if (shown) {
        clearInterval(t);
        res(shown);
      }
    }, 50);
  });
}

// The open seal read aloud: its characters in their own language, a Latin name in English, its
// initials letter by letter, and a hieroglyph or cuneiform spelling by its sounds.
const hear = $<HTMLButtonElement>(".sheet .hear");
hear.hidden = !canSpeak;
hear.addEventListener("click", async () => {
  hear.dataset.tip = "Hear it";
  hear.classList.remove("none");
  const s = await current();
  const face = state.look.face;
  let line = s.chars, lang = tongue(s.chars);
  if (face === "hiero" || face === "cunei") {
    const m = await import("./reading.js");
    [line, lang] = [ancientLine(await m.ancientSpelling(face, state.text), face), "it-IT"];
  } else if (lang === "en-US") line = /\s/.test(s.chars) ? s.chars.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : [...s.chars].join(". ");
  await play(hear, line, lang, (l) => {
    hear.dataset.tip = `This browser has no ${LANGUAGE[l]} voice`;
    hear.classList.add("none");
  });
});

document.querySelectorAll<HTMLButtonElement>("[data-save]").forEach((b) =>
  b.addEventListener("click", async () => {
    const s = await current();
    const name = `${s.chars || "seal"}.${b.dataset.save}`;
    const svg = svgText(s, state.paste);
    if (b.dataset.save === "svg") return give(new Blob([svg], { type: "image/svg+xml" }), name);
    // the PNG is the SVG drawn at 2400 px, so it carries the same paste
    const long = 2400, k = long / Math.max(s.W, s.H);
    const img = new Image();
    img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    await img.decode();
    const c = document.createElement("canvas");
    c.width = Math.round(s.W * k);
    c.height = Math.round(s.H * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    c.toBlob((blob) => blob && give(blob, name), "image/png");
  }),
);

// ---- start -------------------------------------------------------------------------------

// the built-in gallery is FIRST_TEXT; a shared text is drawn now, and the workers warm up
if (state.text !== FIRST_TEXT || state.yin) drawGallery();
else {
  for (const w of workers) w.postMessage({ type: "warm" });
  for (const i of keptStyles()) drawTile(i);
}
if (state.open >= 0) {
  state.paste = shared.paste;
  open(state.open, false, { look: shared.look, seed: shared.seed });
}

tips();
