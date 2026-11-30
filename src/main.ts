// The page: one seal, the characters typed under it, the carver's choices, and the files.
// Seals are drawn in a worker; this script only sends requests and shows the answers.

import { sealable, sealEnding } from "./chars";
import { FIRST } from "./first";
import type { Request } from "./seal/draw";

const RED = "#cc3328"; // the red the downloaded files carry, whatever the screen's scheme

interface Drawn {
  d: string;
  W: number;
  H: number;
  rule: string;
  chars: string;
  missing: string[];
}

const $ = <T extends Element>(q: string) => document.querySelector<T>(q)!;
const sealButton = $<HTMLButtonElement>(".seal");
const text = $<HTMLInputElement>("#text");
const note = $<HTMLParagraphElement>(".note");
const yin = $<HTMLButtonElement>(".yin");
const fontInput = $<HTMLInputElement>("#font");
const faces = $<HTMLFieldSetElement>(".faces");

// ---- state, kept in the address so a seal can be shared ---------------------------------

const KEYS = { t: "text", c: "carve", s: "shape", b: "border", f: "face", k: "seed" } as const;
const state: Request & { yin: boolean } = { ...FIRST, yin: false };
{
  const q = new URLSearchParams(location.search);
  for (const [k, field] of Object.entries(KEYS)) {
    const v = q.get(k);
    if (v === null) continue;
    (state as unknown as Record<string, unknown>)[field] = field === "seed" ? Number(v) || 1 : v;
  }
  state.yin = q.get("y") === "1";
  if (state.face === "custom") state.face = "sans"; // a dropped font stays on its device
}

function syncControls() {
  text.value = state.text;
  for (const name of ["carve", "shape", "border", "face"] as const) {
    const el = document.querySelector<HTMLInputElement>(`input[name="${name}"][value="${state[name]}"]`);
    if (el) el.checked = true;
  }
  yin.setAttribute("aria-pressed", String(state.yin));
}

let urlTimer = 0;
function syncURL() {
  clearTimeout(urlTimer);
  urlTimer = window.setTimeout(() => {
    const q = new URLSearchParams();
    for (const [k, field] of Object.entries(KEYS)) {
      const v = String(state[field]);
      if (v !== String(FIRST[field]) && !(field === "face" && v === "custom")) q.set(k, v);
    }
    if (state.yin) q.set("y", "1");
    const s = q.toString();
    history.replaceState(null, "", s ? `?${s}` : location.pathname);
  }, 250);
}

// ---- drawing -----------------------------------------------------------------------------

const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
let shown: Drawn | null = null;
let busy = false;
let queued: Request | null = null;
let press = false;

/** An empty name shows the placeholder's 印, faint, until something is typed. */
const PLACEHOLDER = "印";

function request(): Request {
  const name = state.text;
  const empty = !Array.from(name).some(sealable);
  return { ...state, text: empty ? PLACEHOLDER : name + (state.yin ? sealEnding(name) : "") };
}

function draw() {
  const r = request();
  if (busy) {
    queued = r;
    return;
  }
  busy = true;
  worker.postMessage({ type: "seal", req: r });
}

function show(s: Drawn) {
  shown = s;
  let svg = sealButton.querySelector<SVGSVGElement>("svg.print");
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("print");
    svg.setAttribute("role", "img");
    svg.append(document.createElementNS("http://www.w3.org/2000/svg", "path"));
    sealButton.append(svg);
  }
  svg.setAttribute("viewBox", `0 0 ${s.W} ${s.H}`);
  svg.setAttribute("aria-label", s.chars);
  const path = svg.querySelector("path")!;
  path.setAttribute("d", s.d);
  path.setAttribute("fill-rule", s.rule);
  delete document.documentElement.dataset.shared;
  if (press) {
    press = false;
    sealButton.classList.remove("pressed");
    void sealButton.offsetWidth; // restart the animation
    sealButton.classList.add("pressed");
  }
  const typed = Array.from(state.text);
  sealButton.classList.toggle("ghost", !typed.some(sealable));
  if (s.missing.length) say(`${s.missing.join(" ")} ${s.missing.length > 1 ? "are" : "is"} not in the set yet.`);
  else if (typed.length && !typed.some(sealable)) say("Seals carve hanzi, kana and Hangul.");
  else say("");
}

function say(msg: string) {
  if (note.textContent !== msg) note.textContent = msg;
}

worker.onmessage = (e: MessageEvent) => {
  const m = e.data;
  if (m.type === "seal" || m.type === "error") {
    busy = false;
    if (m.type === "seal") show(m as Drawn);
    else say(m.error);
    if (queued) {
      const q = queued;
      queued = null;
      busy = true;
      worker.postMessage({ type: "seal", req: q });
    }
  } else if (m.type === "font") {
    addCustom(m.family);
  } else if (m.type === "font-error") {
    faces.querySelector(".add")?.classList.remove("busy");
    say(m.error);
  }
};

function change() {
  syncURL();
  draw();
}

// ---- input -------------------------------------------------------------------------------

let composing = false;
text.addEventListener("compositionstart", () => (composing = true));
text.addEventListener("compositionend", () => {
  composing = false;
  state.text = text.value;
  change();
});
text.addEventListener("input", (e) => {
  if (composing || (e as InputEvent).isComposing) return;
  state.text = text.value;
  change();
});
text.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) text.blur();
});

for (const name of ["carve", "shape", "border", "face"] as const) {
  document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`).forEach((el) =>
    el.addEventListener("change", () => {
      (state as unknown as Record<string, string>)[name] = el.value;
      change();
    }),
  );
}

yin.addEventListener("click", () => {
  state.yin = !state.yin;
  yin.setAttribute("aria-pressed", String(state.yin));
  change();
});

// every press of the stone leaves a new impression
sealButton.addEventListener("click", () => {
  state.seed = (state.seed % 9973) + 1 + Math.floor(Math.random() * 97);
  press = true;
  change();
});

// ---- a font of your own ------------------------------------------------------------------

async function loadFont(file: File) {
  faces.querySelector(".add")?.classList.add("busy");
  const bytes = await file.arrayBuffer();
  worker.postMessage({ type: "font", bytes, name: file.name }, [bytes]);
}

function addCustom(family: string) {
  const add = faces.querySelector(".add")!;
  add.classList.remove("busy");
  let label = faces.querySelector<HTMLLabelElement>("label.custom");
  if (!label) {
    label = document.createElement("label");
    label.className = "custom";
    label.innerHTML = `<input type="radio" name="face" value="custom" /><span></span>`;
    faces.insertBefore(label, add);
    const input = label.querySelector("input")!;
    input.addEventListener("change", () => {
      state.face = "custom";
      change();
    });
  }
  label.querySelector("span")!.textContent = family;
  label.querySelector("input")!.checked = true;
  state.face = "custom";
  change();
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

function svgText(s: Drawn) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.W} ${s.H}" width="${s.W}" height="${s.H}"><title>${s.chars}</title><path fill="${RED}" fill-rule="${s.rule}" d="${s.d}"/></svg>\n`;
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

function fileName(s: Drawn, ext: string) {
  return `${s.chars || "seal"}.${ext}`;
}

document.querySelectorAll<HTMLButtonElement>("[data-save]").forEach((b) =>
  b.addEventListener("click", () => {
    const s = shown;
    if (!s) return;
    if (b.dataset.save === "svg") {
      give(new Blob([svgText(s)], { type: "image/svg+xml" }), fileName(s, "svg"));
      return;
    }
    const long = 2400;
    const k = long / Math.max(s.W, s.H);
    const c = document.createElement("canvas");
    c.width = Math.round(s.W * k);
    c.height = Math.round(s.H * k);
    const g = c.getContext("2d")!;
    g.scale(k, k);
    g.fillStyle = RED;
    g.fill(new Path2D(s.d), s.rule === "evenodd" ? "evenodd" : "nonzero");
    c.toBlob((blob) => blob && give(blob, fileName(s, "png")), "image/png");
  }),
);

// ---- start -------------------------------------------------------------------------------

syncControls();
// the built-in seal is FIRST; anything else is drawn now, and the worker warms up either way
draw();
