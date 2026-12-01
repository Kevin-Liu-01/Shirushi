// A seal request to SVG path data. The page's worker and the build's still (tools/still.ts)
// both draw through here, so the first paint and every later seal come from the same code.

import type { Path } from "canvaskit-wasm";
import { CK } from "../byeonhwa/ck.js";
import { drawGlyph, type Style } from "../byeonhwa/render.js";
import { columns, compose, type DrawChar, type Letters, type OnChar, type Spec } from "./compose.js";
import { lookup, stretched, type Medians } from "./medians.js";
import { initials, MAX, nameRows, sealable } from "../chars.js";
import { drawSquared, idealWidth, squareChar } from "./squared.js";
import { bounds, moved, sweep, track } from "./stone.js";

/** A face's capitals for Latin initials: SVG path data in font units, y up, by weight. */
export interface Latin {
  cap: number;
  weights: Record<string, Record<string, string>>;
}

export interface Face {
  name: string;
  weights: Record<string, Style>;
  /** a dropped font's own capitals; the Katagami faces' are in latin.json */
  latin?: Latin;
}

export type Faces = Record<string, Face>;

export interface Request extends Spec {
  text: string;
  face: string;
  /** The site's own mark: seal script squared at this one strength for every character, filling
   * its cells, cut heavier. Not in the gallery, which squares each character only as hard as
   * it reads at gallery sizes. */
  mark?: number;
  /** how much heavier the mark cuts its strokes than the gallery does */
  heavy?: number;
  /** how a Latin name is carved in a face other than seal script */
  letters?: Letters;
}

export interface Drawn {
  d: string;
  W: number;
  H: number;
  rule: "evenodd" | "nonzero";
  /** the characters drawn, in reading order */
  chars: string;
  /** the characters typed that the set has no strokes for */
  missing: string[];
}

const KANA = /[ぁ-ヿ]/;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

/** The weight a character is cut at: lighter as its strokes get longer in all, so 樂 and 一
 * carry about the same red. A carved seal cuts heavier, since its strokes are the paper. */
function weightFor(m: Medians, carve: Spec["carve"], weights: number[]): number {
  let L = 0;
  for (const s of m.strokes) for (let j = 1; j < s.pts.length; j++) L += Math.hypot(s.pts[j][0] - s.pts[j - 1][0], s.pts[j][1] - s.pts[j - 1][1]);
  const base = carve === "bai" ? 700 : 620;
  const want = clamp(base - 0.075 * (L - 3500), 300, base + 100);
  return weights.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
}

/** The face that squares Byeonhwa's medians into seal script instead of drawing a Latin
 * face's style. */
export const SEAL = "seal";

/** Each character drawn by Byeonhwa in a measured face. Carvers stretch hanzi to fill a long
 * cell; kana and Hangul lose their shape when stretched far, so they keep closer to their
 * own proportions. */
function drawn(found: Medians[], chars: string[], face: Face, carve: Spec["carve"]): DrawChar {
  const weights = Object.keys(face.weights).map(Number);
  return (i, aspect) => {
    const m = found[i];
    const w = weightFor(m, carve, weights);
    const han = /\p{Script=Han}/u.test(chars[i]);
    const k = han ? clamp(aspect, 0.72, 1.45) : clamp(aspect, 0.8, 1.25); // squeezed further, 明 reads as 用
    return { path: track(drawGlyph(stretched(m.strokes, k), face.weights[w], chars[i], m.adv)), stretch: han ? 1.15 : 1.08 };
  };
}

/** Each character squared into seal script, every stroke at one width across the seal: the
 * width the median character wants, so a dense character thins to fit and a sparse one does
 * not go heavy. Each is squared only as hard as tools/squares.ts found it still reads, and one
 * or two steps less in a long, narrow cell, where it is squeezed. It fills its cell, but is not
 * squeezed past 0.68 or 1.5 of a square: past that it sits centred. A carved seal's strokes
 * are a little lighter, since they are the paper. */
function sealScript(found: Medians[], chars: string[], carve: Spec["carve"], mark?: number, heavy = 1.3): DrawChar {
  // kana are cursive, and Japanese seals cut them softer than kanji: never past 0.55
  const strength = found.map((m, i) => (mark !== undefined ? mark : /^[\u3041-\u30ff]$/.test(chars[i]) ? Math.min(m.square, 0.55) : m.square));
  const base = found.map((m, i) => squareChar(m.strokes, strength[i]));
  const ideal = base.map(idealWidth);
  const mid = [...ideal].sort((a, b) => a - b)[Math.floor(ideal.length / 2)] ?? 0.1;
  const k = (carve === "zhu" ? 1.05 : 0.97) * (mark !== undefined ? heavy : 1);
  return (i, aspect) => {
    const stretch = Math.max(aspect, 1 / aspect); // how far the cell is from a square
    const ease = mark !== undefined ? 0 : stretch > 1.6 ? 0.3 : stretch > 1.3 ? 0.15 : 0;
    const sq = ease ? squareChar(found[i].strokes, Math.max(0.4, strength[i] - ease)) : base[i];
    const a = mark !== undefined ? aspect : /\p{Script=Han}/u.test(chars[i]) ? clamp(aspect, 0.68, 1.5) : clamp(aspect, 0.8, 1.25); // kana and Hangul squeeze less
    const w = 1000 * a, h = 1000;
    const share = Math.min(idealWidth(sq), mid * 1.3) * k;
    // the frame mapped onto the cell: the cell's own proportions, around the drawn character
    const box: [number, number, number, number] = aspect < a ? [0, (h - w / aspect) / 2, w, (h + w / aspect) / 2] : [(w - h * aspect) / 2, 0, (w + h * aspect) / 2, h];
    return { path: track(drawSquared(sq, w, h, share)), stretch: 1, box };
  };
}

/** How far a capital may be narrowed to fill a tall cell before it stands shorter instead,
 * and how far it may be widened to fill a wide one. */
const NARROW = 0.8;
const WIDE = 1.35;

/** A face's capitals at the weight a seal cuts them: 900 carved, 800 red-line. */
function capitals(latin: Latin, carve: Spec["carve"]): Record<string, string> {
  return latin.weights[carve === "bai" ? "900" : "800"] ?? Object.values(latin.weights)[0];
}

/** Each initial in a Katagami face or a dropped font, every letter of the seal at one size:
 * the capitals fill their cells' height, widened up to WIDE or narrowed to NARROW to fill
 * their width, and stand shorter past that. */
function latinCaps(letters: string[], latin: Latin, carve: Spec["carve"]): DrawChar {
  const glyphs = capitals(latin, carve);
  const paths = letters.map((ch) => track(CK().Path.MakeFromSVGString(glyphs[ch])!));
  const ink = paths.map(bounds);
  const widest = Math.max(...ink.map(([l, , r]) => r - l));
  return (i, aspect) => {
    const w = Math.max(widest, (latin.cap * aspect) / WIDE);
    const h = Math.max(latin.cap, (NARROW * w) / aspect);
    const cx = (ink[i][0] + ink[i][2]) / 2, cy = latin.cap / 2;
    return { path: paths[i], stretch: 1, box: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2] };
  };
}

/** The whole name a word a row, each row set from the face's capitals with a fixed gap and
 * fitted to its row, stretched up to 1.6 either way, as a name stamp is cut. */
function latinRows(rows: string[], latin: Latin, carve: Spec["carve"]): DrawChar {
  const glyphs = capitals(latin, carve);
  const paths = rows.map((row) => {
    const p = track(new (CK().Path)());
    let x = 0;
    for (const ch of row) {
      const l = track(CK().Path.MakeFromSVGString(glyphs[ch])!);
      const [l0, , r0] = bounds(l);
      p.addPath(moved(l, 1, 1, x - l0, 0));
      x += r0 - l0 + 0.14 * latin.cap;
    }
    return p;
  });
  return (i) => ({ path: paths[i], stretch: 1.6 });
}

let katagami: Promise<Record<string, Latin> | null> | null = null;

/** The capitals a face carves initials in: a dropped font's own, or Katagami's from latin.json. */
async function latinFor(face: string, faces: Faces, base: string, fetcher: (url: string) => Promise<ArrayBuffer | null>): Promise<Latin | null> {
  if (faces[face]?.latin) return faces[face].latin!;
  katagami ??= fetcher(`${base}latin.json`).then((b) => (b ? JSON.parse(new TextDecoder().decode(b)) : null));
  const all = await katagami;
  return all?.[face] ?? all?.sans ?? null;
}

export async function drawSeal(req: Request, faces: Faces, base: string, fetcher: (url: string) => Promise<ArrayBuffer | null>, onChar?: OnChar): Promise<Drawn> {
  const typed = Array.from(req.text).filter(sealable).slice(0, MAX);
  if (!typed.length && req.face !== SEAL) {
    const latin = await latinFor(req.face, faces, base, fetcher);
    const has = (ch: string) => Boolean(latin && capitals(latin, req.carve)[ch]);
    if (latin && req.letters === "name") {
      const { rows, words } = nameRows(req.text);
      const kept = rows.map((r) => Array.from(r).filter(has).join("")).filter(Boolean);
      if (kept.length) return cut({ ...req, rows: true }, kept.length, latinRows(kept, latin, req.carve), words.join(" "), [], onChar);
    }
    const letters = Array.from(initials(req.text)).filter(has);
    if (latin && letters.length) {
      // two initials side by side are set right to left, as the columns run, so the first stands on the left
      const cells = letters.length === 2 && columns(2, req.shape).length === 2 ? [...letters].reverse() : letters;
      return cut(req, cells.length, latinCaps(cells, latin, req.carve), letters.join(""), [], onChar);
    }
  }
  const meds = await lookup(typed, KANA.test(req.text), base, fetcher);
  const chars = typed.filter((_, i) => meds[i]);
  const found = meds.filter((m) => m !== null);
  const draw = req.face === SEAL ? sealScript(found, chars, req.carve, req.mark, req.heavy) : drawn(found, chars, faces[req.face] ?? faces.sans, req.carve);
  return cut(req, chars.length, draw, chars.join(""), typed.filter((_, i) => !meds[i]), onChar);
}

/** The seal composed from n characters, as path data. */
function cut(req: Request, n: number, draw: DrawChar, chars: string, missing: string[], onChar?: OnChar): Drawn {
  let red: Path;
  let W: number, H: number;
  try {
    ({ red, W, H } = compose(n, draw, req, onChar));
  } finally {
    sweep();
  }
  const out: Drawn = {
    d: svgPath(red, H, req.coarse && req.coarse > 1 ? 0 : 1),
    W,
    H,
    rule: red.getFillType() === CK().FillType.EvenOdd ? "evenodd" : "nonzero",
    chars,
    missing,
  };
  red.delete();
  return out;
}

/** SVG path data, y down, to `digits` decimals of a unit, in relative commands, which keep
 * the numbers short. Conics become cubics. */
export function svgPath(p: Path, H: number, digits = 1): string {
  const c = p.toCmds();
  const q = 10 ** digits;
  const r = (v: number) => Math.round(v * q) / q;
  const num = (v: number) => {
    const t = Object.is(v, -0) ? 0 : v;
    return String(t).replace(/^(-?)0\./, "$1.");
  };
  // numbers joined as SVG allows: a minus sign or a leading point needs no space before it
  const join = (vals: number[]) => vals.map((v, i) => (i && !(num(v).startsWith("-") || (num(v).startsWith(".") && num(vals[i - 1]).includes("."))) ? " " : "") + num(v)).join("");
  const out: string[] = [];
  let x = 0, y = 0; // the pen, rounded, y down
  let sx = 0, sy = 0; // the contour's start
  let cx = 0, cy = 0; // the pen, unrounded, y up (for conics)
  const rel = (X: number, Y: number) => [r(r(X) - x), r(r(H - Y) - y)];
  const move = (X: number, Y: number) => {
    x = r(X);
    y = r(H - Y);
  };
  for (let i = 0; i < c.length; ) {
    const verb = c[i++];
    if (verb === 0) {
      out.push("m" + join(rel(c[i], c[i + 1])));
      move(c[i], c[i + 1]);
      [sx, sy, cx, cy] = [x, y, c[i], c[i + 1]];
      i += 2;
    } else if (verb === 1) {
      out.push("l" + join(rel(c[i], c[i + 1])));
      move(c[i], c[i + 1]);
      [cx, cy] = [c[i], c[i + 1]];
      i += 2;
    } else if (verb === 2) {
      const a = rel(c[i], c[i + 1]), b = rel(c[i + 2], c[i + 3]);
      out.push("q" + join([...a, ...b]));
      move(c[i + 2], c[i + 3]);
      [cx, cy] = [c[i + 2], c[i + 3]];
      i += 4;
    } else if (verb === 3) {
      const [x1, y1, x2, y2, w] = [c[i], c[i + 1], c[i + 2], c[i + 3], c[i + 4]];
      const k = (4 * w) / (3 * (1 + w));
      const a = rel(cx + (x1 - cx) * k, cy + (y1 - cy) * k), b = rel(x2 + (x1 - x2) * k, y2 + (y1 - y2) * k), e = rel(x2, y2);
      out.push("c" + join([...a, ...b, ...e]));
      move(x2, y2);
      [cx, cy] = [x2, y2];
      i += 5;
    } else if (verb === 4) {
      const a = rel(c[i], c[i + 1]), b = rel(c[i + 2], c[i + 3]), e = rel(c[i + 4], c[i + 5]);
      out.push("c" + join([...a, ...b, ...e]));
      move(c[i + 4], c[i + 5]);
      [cx, cy] = [c[i + 4], c[i + 5]];
      i += 6;
    } else if (verb === 5) {
      out.push("z");
      [x, y] = [sx, sy];
    }
  }
  return out.join("");
}

/** The seal as a standalone SVG file, red on nothing. */
export function svgFile(s: Pick<Drawn, "d" | "W" | "H" | "rule" | "chars">, red: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.W} ${s.H}" width="${s.W}" height="${s.H}"><title>${s.chars}</title><path fill="${red}" fill-rule="${s.rule}" d="${s.d}"/></svg>\n`;
}
