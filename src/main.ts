// The page: the typed name carved in every style at once, and a sheet that holds one of them
// large on paper with its choices and its files. Seals are drawn by a pool of workers; this
// script only sends requests and shows the answers.

import { MAX, sealable, sealEnding } from "./chars";
import { FIRST_TEXT } from "./first";
import { describe, TILE_COARSE } from "./look";
import { pasteFilter } from "./paste";
import type { Request } from "./seal/draw";
import { LOOKS, type Look } from "./styles";

const RED = "#cc3328"; // the red the downloaded files carry, whatever the screen's scheme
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
const yin = $<HTMLButtonElement>(".yin");
const note = $<HTMLParagraphElement>(".note");
const tiles = Array.from(document.querySelectorAll<HTMLButtonElement>(".tile"));
const sheet = $<HTMLDialogElement>(".sheet");
const sealButton = $<HTMLButtonElement>(".sheet .seal");
const pasteButton = $<HTMLButtonElement>(".paste");
const fontInput = $<HTMLInputElement>("#font");
const faces = $<HTMLFieldSetElement>(".faces");

// ---- state, kept in the address so a seal can be shared ----------------------------------

/** The address key of each choice the sheet changes. A choice is written only where it
 * differs from the gallery style the sheet opened. */
const KEYS = { carve: "c", shape: "s", border: "b", divide: "d", face: "f" } as const;
const CHOICES = Object.keys(KEYS) as (keyof typeof KEYS)[];

const state = { text: FIRST_TEXT, yin: false, open: -1, look: { ...LOOKS[0] } as Look, seed: 1, paste: true, custom: "" };
/** The sheet a shared address opens: its style's choices as changed, its impression and paste. */
const shared: { look: Partial<Look>; seed?: number; paste: boolean } = { look: {}, paste: true };
{
  const q = new URLSearchParams(location.search);
  state.text = q.get("t") ?? FIRST_TEXT;
  state.yin = q.get("y") === "1";
  const v = Number(q.get("v"));
  if (q.has("v") && v >= 0 && v < LOOKS.length) state.open = v;
  for (const name of CHOICES) {
    const value = q.get(KEYS[name]);
    if (value && sheet.querySelector(`input[name="${name}"][value="${CSS.escape(value)}"]`)) (shared.look as Record<string, string>)[name] = value;
  }
  const n = Number(q.get("i"));
  if (Number.isInteger(n) && n > 0 && n <= 10069) shared.seed = n;
  shared.paste = q.get("p") !== "0";
}
text.value = state.text;
yin.setAttribute("aria-pressed", String(state.yin));

let urlTimer = 0;
function syncURL() {
  clearTimeout(urlTimer);
  urlTimer = window.setTimeout(() => {
    const q = new URLSearchParams();
    if (state.text !== FIRST_TEXT) q.set("t", state.text);
    if (state.yin) q.set("y", "1");
    if (state.open >= 0) {
      q.set("v", String(state.open));
      // a font dropped on the page stays on this device, so its seal shares in the style's own face
      for (const name of CHOICES) if (state.look[name] !== LOOKS[state.open][name] && state.look[name] !== "custom") q.set(KEYS[name], state.look[name]);
      if (state.seed !== state.open + 1) q.set("i", String(state.seed));
      if (!state.paste) q.set("p", "0");
    }
    const s = q.toString();
    history.replaceState(history.state, "", s ? `?${s}` : location.pathname);
  }, 200);
}

/** The text a seal carries: the name, completed when 之印 is on, or a faint 印 when empty. */
function sealText(): { text: string; empty: boolean } {
  const empty = !Array.from(state.text).some(sealable);
  return { text: empty ? "印" : state.text + (state.yin ? sealEnding(state.text) : ""), empty };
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

let gen = 0;
function drawGallery() {
  const { text: t, empty } = sealText();
  const mine = ++gen;
  document.body.classList.toggle("ghost", empty);
  tiles.forEach((tile, i) => {
    submit({
      key: `t${i}`,
      req: { ...LOOKS[i], text: t, seed: i + 1, coarse: TILE_COARSE },
      done: (s) => {
        if (mine !== gen) return;
        paint(tile.querySelector("svg")!, s);
        tile.setAttribute("aria-label", `${s.chars}, ${describe(LOOKS[i])}`);
        if (i === 0) {
          delete document.documentElement.dataset.shared;
          const typed = Array.from(state.text);
          if (s.missing.length) say(`${s.missing.join(" ")} ${s.missing.length > 1 ? "are" : "is"} not in the set yet.`);
          else if (typed.length && !typed.some(sealable)) say("Seals carve hanzi, kana and Hangul.");
          else if (typed.filter(sealable).length > MAX) say(`A seal holds ${MAX} characters.`);
          else say("");
        }
      },
    });
  });
}

let shown: Drawn | null = null;
let press = false;
function drawSheet() {
  if (state.open < 0) return;
  const { text: t } = sealText();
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
  for (const name of ["carve", "shape", "border", "divide", "face"] as const) {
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

function open(i: number, push = true, from = { look: {} as Partial<Look>, seed: undefined as number | undefined }) {
  state.open = i;
  state.look = { ...LOOKS[i], ...from.look };
  state.seed = from.seed ?? i + 1; // the stone the gallery showed
  syncControls();
  // the gallery's seal shows at once when it is this seal; the full cut replaces it when drawn
  const svg = sealButton.querySelector("svg")!;
  if (!Object.keys(from.look).length && from.seed === undefined) {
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

for (const name of ["carve", "shape", "border", "divide", "face"] as const) {
  sheet.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((el) =>
    el.addEventListener("change", () => {
      (state.look as unknown as Record<string, string>)[name] = el.value;
      syncURL();
      drawSheet();
    }),
  );
}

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
function step(d: number) {
  if (state.open < 0) return;
  open((state.open + d + LOOKS.length) % LOOKS.length, false);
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
    `<path fill="${RED}" fill-rule="${s.rule}"${paste ? ' filter="url(#paste)"' : ""} d="${s.d}"/></svg>\n`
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
else for (const w of workers) w.postMessage({ type: "warm" });
if (state.open >= 0) {
  state.paste = shared.paste;
  open(state.open, false, { look: shared.look, seed: shared.seed });
}
