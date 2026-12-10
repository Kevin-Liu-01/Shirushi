// A seal request to SVG path data. The page's worker and the build's still (tools/still.ts)
// both draw through here, so the first paint and every later seal come from the same code.

import type { Path } from "canvaskit-wasm";
import { CK } from "../byeonhwa/ck.js";
import type { Stroke } from "../byeonhwa/stroke.js";
import { drawGlyph, type Style } from "../byeonhwa/render.js";
import { columns, compose, type DrawChar, type Letters, type OnChar, type Shape, type Spec } from "./compose.js";
import { lookup, stretched, type Medians } from "./medians.js";
import { cuneiform, egyptian, type Ancient, type Script, type Sign } from "../ancient.js";
import { spoken } from "../spoken.js";
import { initials, MAX, nameRows, sealable } from "../chars.js";
import { closeUp, drawSquared, idealWidth, squareChar, type Squared } from "./squared.js";
import { sealLetter, type LatinSeal } from "./latinSeal.js";
import { bounds, moved, rrect, sweep, track, tryOp } from "./stone.js";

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
   * its cells, each character's strokes taking ROOM of its own line spacing. Not in the gallery,
   * which squares each character only as hard as it reads at gallery sizes. */
  mark?: number;
  /** the mark's own strokes for a character, in place of Byeonhwa's medians */
  strokes?: Record<string, Stroke[]>;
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

/** The faces that carve a Latin name in seal script's own capitals, and how each cuts them:
 * squared as Han seals square characters, or the same with round turns. Anything else they
 * carve in seal script. */
const LATIN_SEAL: Record<string, LatinSeal> = { miu: "square", yuan: "round" };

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
 * squeezed past 0.68 or 1.5 of a square: past that it sits centred. In a square, round,
 * cut-corner, diamond or natural-edge seal a surname alone beside a longer column fills it, as
 * carvers set a lone surname, its long strokes lengthened and its parts closed up (closeUp) so
 * 李 reads as one tall character, and each half of a two-character name stretches to 0.6 of a
 * square. tools/legible.ts reads both back. A carved seal's strokes are a little lighter, since
 * they are the paper. */
function sealScript(found: Medians[], chars: string[], carve: Spec["carve"], shape: Shape, mark?: number): DrawChar {
  // kana are cursive, and Japanese seals cut them softer than kanji: never past 0.55
  const strength = found.map((m, i) => (mark !== undefined ? mark : /^[\u3041-\u30ff]$/.test(chars[i]) ? Math.min(m.square, 0.55) : m.square));
  const base = found.map((m, i) => squareChar(m.strokes, strength[i]));
  const ideal = base.map(idealWidth);
  const mid = [...ideal].sort((a, b) => a - b)[Math.floor(ideal.length / 2)] ?? 0.1;
  // carved characters as heavy as in Han and Qing seals; heavier closes the counters of 如 and 央
  const k = carve === "zhu" ? 1.05 : 1.15;
  return (i, aspect) => {
    const stretch = Math.max(aspect, 1 / aspect); // how far the cell is from a square
    const ease = mark !== undefined ? 0 : stretch > 1.6 ? 0.3 : stretch > 1.3 ? 0.15 : 0;
    const sq = ease ? squareChar(found[i].strokes, Math.max(0.4, strength[i] - ease)) : base[i];
    // in these shapes only a lone column is narrower than 0.68 of a square: a surname alone
    // beside a longer column fills it, and the two lone columns of a two-character name stretch
    // to PAIR, past which Vision loses dense pairs such as 福壽 and 龍鳳
    const floor = !FILLS.includes(shape) ? 0.68 : chars.length === 2 ? PAIR : 0;
    const a = mark !== undefined ? aspect : /\p{Script=Han}/u.test(chars[i]) ? clamp(aspect, floor, 1.5) : clamp(aspect, 0.8, 1.25); // kana and Hangul squeeze less
    const w = 1000 * a, h = 1000;
    // a surname stretched down its whole column closes up its parts; the halves of a pair, which
    // stop at PAIR, keep a plain stretch, since closing them up crowds a dense 壽 under its 士
    const closed = mark === undefined && a < PAIR ? closeUp(sq, h / w) : sq;
    // the mark's strokes take ROOM of each character's own line spacing, as a Han carver fills
    // the stone: a sparse 印 cuts heavy and a dense 泥 fine, with the same red between lines
    const share = mark !== undefined ? (ROOM * Math.min(w / Math.max(sq.across - 1, 1), h / Math.max(sq.down - 1, 1))) / Math.min(w, h) : clamp(idealWidth(sq), mid * EVEN_FLOOR, mid * 1.3) * k;
    // the frame mapped onto the cell: the cell's own proportions, around the drawn character
    const box: [number, number, number, number] = aspect < a ? [0, (h - w / aspect) / 2, w, (h + w / aspect) / 2] : [(w - h * aspect) / 2, 0, (w + h * aspect) / 2, h];
    return { path: track(drawSquared(closed, w, h, share)), stretch: 1, box };
  };
}

/** How far below the seal's median stroke width a dense character's strokes may thin. Real
 * seals cut every character with about one width; lower, a dense 劉 reads as hairlines beside 文. */
const EVEN_FLOOR = 0.65;
/** The shapes whose lone columns a hanzi fills top to bottom. */
const FILLS: Shape[] = ["square", "round", "cut", "diamond", "natural"];
/** How far each half of a two-character name stretches, as a share of a square. */
const PAIR = 0.6;

/** How much of a line spacing the mark's strokes take: the rest stays red between them. Past
 * 0.6 the counter of 印's 卩 closes under the paste. */
const ROOM = 0.6;

/** A squared capital drawn into a cell of w by h and cut at the cell's edges, as a knife stops a
 * diagonal there; even-odd, so its counters stay open wherever it is added. */
function capital(sq: Squared, w: number, h: number, share: number, round: boolean): Path {
  const p = track(drawSquared(sq, w, h, share, round));
  const cut = tryOp(p, rrect(0, 0, w, h, 0), "and") ?? p;
  cut.setFillType(CK().FillType.EvenOdd);
  return cut;
}

/** Each initial in seal-script capitals, filling its cell as a character does, every letter of
 * the seal at the width its median letter wants. A red-line letter inside a rule stands a
 * stroke's width off its cell, since a capital that runs into the rule reads as a box, and so
 * does a red-line row. */
function sealCaps(letters: string[], style: LatinSeal, spec: Spec): DrawChar {
  const sqs = letters.map((ch) => squareChar(sealLetter(ch, style)!, 1));
  const ideal = sqs.map(idealWidth).sort((a, b) => a - b);
  const share = ideal[Math.floor(ideal.length / 2)] * (spec.carve === "zhu" ? 1.05 : 1.15);
  const inset = spec.carve === "zhu" && spec.border !== "none";
  return (i, aspect) => {
    const w = 1000 * aspect, h = 1000;
    const m = inset ? share * Math.min(w, h) : 0;
    return { path: capital(sqs[i], w, h, share, style === "round"), stretch: 1, box: [-m, -m, w + m, h + m] };
  };
}

/** The width a squared capital wants in a cell of w by h, in the cell's units: its gaps about
 * as wide as its strokes, and no heavier than 0.3 of its width or a sixth of its height. */
const capWidth = (sq: Squared, w: number, h: number) => Math.min(w / Math.max(sq.across - 1, 1) / 1.85, h / Math.max(sq.down - 1, 1) / 1.85, 0.3 * w, 0.16 * h);

/** The gap between two capitals in a row, in strokes: wider than the gaps inside a letter, so
 * the bars of L, I and U do not run together. */
const LETTER_GAP = 1.6;

/** How much more of a row M and W take than another letter: the V between their stems fills
 * in at an even share of a narrow row, and the M then reads as H. */
const ROW_SHARE: Record<string, number> = { M: 1.4, W: 1.4 };

/** The whole name in seal-script capitals, a word a row, its letters side by side filling the
 * row a little apart, each letter thinned toward the row's median width as
 * seal script thins a dense character. */
function sealRows(rows: string[], style: LatinSeal, spec: Spec): DrawChar {
  const letters = rows.map((r) => Array.from(r));
  const sqs = letters.map((r) => r.map((ch) => squareChar(sealLetter(ch, style)!, 1)));
  const k = spec.carve === "zhu" ? 1.05 : 1.15;
  const inset = spec.carve === "zhu" && spec.border !== "none";
  return (i, aspect) => {
    const h = 1000, w = 1000 * aspect, n = sqs[i].length;
    const part = letters[i].map((ch) => ROW_SHARE[ch] ?? 1);
    const parts = part.reduce((a, b) => a + b, 0);
    // the letters' width and their strokes' depend on each other through the gaps: three rounds settle them
    let lw = part.map((f) => (w * f) / parts), ideal: number[] = [], mid = 0;
    for (let round = 0; round < 3; round++) {
      // a wide letter cuts at an ordinary letter's weight, so its extra width opens its gaps
      ideal = sqs[i].map((sq, j) => capWidth(sq, lw[j] / part[j], h));
      mid = [...ideal].sort((a, b) => a - b)[Math.floor(n / 2)] * k;
      lw = part.map((f) => ((w - mid * LETTER_GAP * (n - 1)) * f) / parts);
    }
    const gap = mid * LETTER_GAP;
    const p = track(new (CK().Path)());
    p.setFillType(CK().FillType.EvenOdd);
    let x = 0;
    sqs[i].forEach((sq, j) => {
      const sw = clamp(ideal[j] * k, mid * EVEN_FLOOR, mid * 1.3);
      p.addPath(moved(capital(sq, lw[j], h, sw / Math.min(lw[j], h), style === "round"), 1, 1, x, 0));
      x += lw[j] + gap;
    });
    const m = inset ? mid : 0;
    return { path: p, stretch: 1, box: [-m, -m, w + m, h + m] };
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
    return { path: paths[i], stretch: 1, box: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], centre: true };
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

let ancient: Promise<Ancient | null> | null = null;

/** A sign's outline, from public/ancient.json. */
const signPath = (s: Sign) => track(CK().Path.MakeFromSVGString(s.d)!);

/** A hieroglyph thickened by `weight` font units all round: Noto draws the signs in hairlines,
 * too fine to carve. */
function bold(s: Sign, weight: number): Path {
  const p = signPath(s);
  const edge = track(p.copy().stroke({ width: weight * 2, join: CK().StrokeJoin.Round, cap: CK().StrokeCap.Round })!);
  return track(CK().Path.MakeFromOp(p, edge, CK().PathOp.Union)!);
}

type Kind = "flat" | "tall" | "square";
const kindOf = (s: Sign): Kind => {
  const [x0, y0, x1, y1] = s.box, a = (x1 - x0) / Math.max(y1 - y0, 1);
  return a >= 1.5 ? "flat" : a <= 0.62 ? "tall" : "square";
};

/** A sign scaled to fit inside a box of the quadrat, centred across and standing on its foot. */
function fitInto(s: Sign, weight: number, x: number, y: number, w: number, h: number): Path {
  const [x0, y0, x1, y1] = s.box;
  const k = Math.min(w / (x1 - x0), h / (y1 - y0));
  return moved(bold(s, weight / k), k, k, x + (w - (x1 - x0) * k) / 2 - x0 * k, y - y0 * k);
}

/** Signs side by side across a box, each as wide as its share of the signs' widths at one height. */
function side(signs: Sign[], weight: number, y: number, h: number): Path {
  const p = track(new (CK().Path)());
  const aspect = signs.map(({ box: [x0, y0, x1, y1] }) => (x1 - x0) / (y1 - y0));
  const gap = 70, total = aspect.reduce((t, a) => t + a, 0);
  let x = 0;
  signs.forEach((sg, i) => {
    const w = ((1000 - gap * (signs.length - 1)) * aspect[i]) / total;
    p.addPath(fitInto(sg, weight, x, y, w, h));
    x += w + gap;
  });
  return p;
}

/** One quadrat of a thousand units square, as scribes fill one: narrow signs side by side, a flat
 * sign over another sign or over two reeds, a sign over a flat one, or a sign alone. */
function quadrat(group: Sign[], weight: number): Path {
  const kinds = group.map(kindOf);
  if (group.length === 1) return fitInto(group[0], weight, 0, 0, 1000, 1000);
  if (kinds[0] === "tall") return side(group, weight, 0, 1000);
  const p = track(new (CK().Path)());
  const topH = kinds[0] === "flat" ? 320 : 600;
  p.addPath(group.length > 2 ? side(group.slice(1), weight, 0, 1000 - topH - 90) : fitInto(group[1], weight, 0, 0, 1000, 1000 - topH - 90));
  p.addPath(fitInto(group[0], weight, 0, 1000 - topH, 1000, topH));
  return p;
}

/** A name's hieroglyphs grouped into quadrats, so a cartouche holds few and large. */
function quadrats(keys: string[], script: Script): Path[] {
  const signs = keys.map((k) => script.signs[script.keys[k]]);
  const weight = 0.013 * script.upm; // in font units, enough to carve and keep a bird's eye
  const groups: Sign[][] = [];
  for (let i = 0; i < signs.length; ) {
    const [a, b, c] = [signs[i], signs[i + 1], signs[i + 2]].map((x) => (x ? kindOf(x) : null));
    let n = 1;
    if (a === "tall" && b === "tall") n = c === "tall" ? 3 : 2;
    else if (a === "tall" && b === "square") n = 2;
    else if (a === "flat" && b === "tall" && c === "tall") n = 3;
    else if (b && (a === "flat" || b === "flat")) n = 2;
    groups.push(signs.slice(i, i + n));
    i += n;
  }
  return groups.map((g) => quadrat(g, weight));
}

/** Paths set left to right in a row with a gap, as one path. */
function row(paths: Path[], gap: number): Path {
  const p = track(new (CK().Path)());
  let x = 0;
  for (const q of paths) {
    const [l0, , r0] = bounds(q);
    p.addPath(moved(q, 1, 1, x - l0, 0));
    x += r0 - l0 + gap;
  }
  return p;
}

/** Items in the order compose fills cells, column 0 on the right, so they read in columns from
 * the left, as hieroglyphs that face left are read. */
function fromLeft<T>(items: T[], cols: number[]): T[] {
  const chunks: T[][] = [];
  let at = 0;
  for (let c = cols.length - 1; c >= 0; c--) {
    chunks[c] = items.slice(at, at + cols[c]);
    at += cols[c];
  }
  return chunks.flat();
}

/** A name spelled by its sounds, a Latin name's or those of its hanzi, kana or Hangul: in
 * hieroglyphs, in quadrats down a cartouche or in columns from the left, or in cuneiform, a word
 * a row, all in one row on a cylinder seal. */
async function spellAncient(req: Request, base: string, fetcher: (url: string) => Promise<ArrayBuffer | null>, onChar?: OnChar): Promise<Drawn> {
  const words = await spoken(req.text, base, fetcher);
  ancient ??= fetcher(`${base}ancient.json`).then((b) => (b ? JSON.parse(new TextDecoder().decode(b)) : null));
  const data = words.length ? await ancient : null;
  if (!data) return cut(req, 0, () => null, "", [], onChar);
  if (req.face === "hiero") {
    const keys = words.flatMap((w) => egyptian(w.phones)).filter((k) => data.egyptian.keys[k]);
    const quads = quadrats(keys, data.egyptian);
    const cells = fromLeft(quads, columns(quads.length, req.shape));
    const chars = keys.map((k) => String.fromCodePoint(parseInt(data.egyptian.keys[k], 16))).join("");
    return cut(req, cells.length, (i) => ({ path: cells[i], stretch: 1.3 }), chars, [], onChar);
  }
  const script = data.cuneiform;
  const spelled = words.map((w) => cuneiform(w.phones, script.keys)).filter((w) => w.length);
  const signs = (w: string[]) => w.map((k) => signPath(script.signs[script.keys[k]]));
  const gap = 0.12 * script.upm;
  const rows = req.shape === "cylinder" ? [row(spelled.map((w) => row(signs(w), gap)), gap * 4)] : spelled.slice(0, 3).map((w) => row(signs(w), gap));
  const chars = spelled.map((w) => w.map((k) => String.fromCodePoint(parseInt(script.keys[k], 16))).join("")).join(" ");
  return cut({ ...req, rows: true }, rows.length, (i) => ({ path: rows[i], stretch: 1.4 }), chars, [], onChar);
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
  if (req.face === "hiero" || req.face === "cunei") return spellAncient(req, base, fetcher, onChar);
  const typed = Array.from(req.text).filter(sealable).slice(0, MAX);
  const caps = LATIN_SEAL[req.face];
  if (!typed.length && caps) {
    const { rows, words } = nameRows(req.text);
    if (req.letters === "name" && rows.length) return cut({ ...req, rows: true }, rows.length, sealRows(rows, caps, req), words.join(" "), [], onChar);
    const letters = Array.from(initials(req.text));
    // two initials side by side are set right to left, as the columns run, so the first stands on the left
    const cells = letters.length === 2 && columns(2, req.shape).length === 2 ? [...letters].reverse() : letters;
    if (cells.length) return cut(req, cells.length, sealCaps(cells, caps, req), letters.join(""), [], onChar);
  }
  if (!typed.length && req.face !== SEAL && !caps) {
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
  const found = meds.filter((m) => m !== null).map((m, i) => (req.strokes?.[chars[i]] ? { ...m, strokes: req.strokes[chars[i]] } : m));
  const draw = req.face === SEAL || caps ? sealScript(found, chars, req.carve, req.shape, req.mark) : drawn(found, chars, faces[req.face] ?? faces.sans, req.carve);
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
