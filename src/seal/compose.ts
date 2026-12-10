// A seal: characters laid out as a carver lays them, inside a border, cut from one red
// shape with a stone's edge. Generalises the three Byeonhwa seal studies (tools/seals.py):
//
//   白文 (bai), carved: the characters are cut out of a red field.
//   朱文 (zhu), red-line: the characters stand in red inside a red rule.
//   朱白相間 (mix): carved and red-line cells alternate, as in a checkerboard.
//
// Columns read top to bottom and right to left. The seal is y up, from (0, 0) to (W, H), and
// its long side is 1000 units. Nothing here knows about fonts: a DrawChar gives each
// character's path, so Byeonhwa or any other source can fill the cells.

import type { Path } from "canvaskit-wasm";
import { CK } from "../byeonhwa/ck.js";
import { along, blob, chipsOn, fit, moved, op, oval, pits, rng, rough, rrect, setWalk, smoothClosed, track, tryOp, union, wear } from "./stone.js";

export type Carve = "bai" | "zhu" | "mix";
export type Shape = "square" | "tall" | "round" | "oval" | "cut" | "diamond" | "natural" | "cartouche" | "cylinder";
export type Border = "single" | "double" | "thick" | "worn" | "none";
export type Divide = "none" | "cross" | "rules";
/** How a seal in a Latin face carves a Latin name: its initials, or the whole name a word a row. */
export type Letters = "initials" | "name";

export interface Spec {
  carve: Carve;
  shape: Shape;
  border: Border;
  divide?: Divide;
  seed: number;
  /** how coarsely the stone's edges are walked: 1 for a seal, 3 for a mark a few pixels wide */
  coarse?: number;
  /** one column of rows, read top to bottom, as Latin words are set */
  rows?: boolean;
}

export type Cell = [number, number, number, number];

/** One character for a cell of the given width over height. `box`, when given, is the frame
 * the path was drawn in and is mapped onto the cell as it is; otherwise the ink is fitted,
 * stretched at most `stretch` one way. On a seal of one carving with no rules between its
 * cells, the ink of every character marked `centre` is moved across as one group until it is
 * centred on its cells. */
export type DrawChar = (index: number, aspect: number) => { path: Path; stretch: number; box?: Cell; centre?: boolean } | null;

const curvedShape = (s: Shape) => s === "round" || s === "oval" || s === "natural" || s === "cartouche";

/** The height of a cartouche's tie, the bar across the foot of its loop. */
const TIE = 64;

/** How many characters each column holds, right to left. Shorter columns come first, so a
 * three-character name puts the surname alone down the right, as carvers set it. */
export function columns(n: number, shape: Shape, rows = false): number[] {
  if (n <= 0) return [];
  if (rows || shape === "cartouche") return [n];
  let cols: number;
  if (shape === "tall" || shape === "oval") cols = n <= 3 ? 1 : Math.ceil(n / 4);
  else if (shape === "round") cols = n <= 2 ? 1 : Math.ceil(Math.sqrt(n));
  else cols = n <= 3 ? Math.min(n, 2) : Math.ceil(Math.sqrt(n));
  const base = Math.floor(n / cols), extra = n % cols;
  return Array.from({ length: cols }, (_, i) => base + (i >= cols - extra ? 1 : 0));
}

/** The seal's width and height for n characters. */
export function size(n: number, shape: Shape, setRows = false): [number, number] {
  const cols = columns(Math.max(n, 1), shape, setRows);
  const rows = Math.max(...cols);
  if (shape === "tall") return [Math.round(1000 / Math.min(Math.max((rows * 0.85) / cols.length, 1.3), 2.4)), 1000];
  if (shape === "oval") return [Math.round(1000 / (cols.length === 1 && rows === 3 ? 1.5 : 1.28)), 1000];
  if (shape === "natural") return [920, 1000];
  // a cartouche is one column of signs, narrower as it holds more; a cylinder seal rolls out a strip
  if (shape === "cartouche") return [Math.min(Math.max(Math.round(1150 / Math.max(rows, 2)), 330), 620), 1000];
  if (shape === "cylinder") return [1000, 420];
  return [1000, 1000];
}

/** The cells of a grid inside a box: column 0 on the right, row 0 at the top. */
function grid(box: Cell, cols: number[], gut: number): { cells: Cell[]; at: [number, number][] } {
  const [x0, y0, x1, y1] = box;
  const cw = (x1 - x0 - gut * (cols.length - 1)) / cols.length;
  const cells: Cell[] = [];
  const at: [number, number][] = [];
  cols.forEach((rows, c) => {
    const right = x1 - c * (cw + gut);
    const ch = (y1 - y0 - gut * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      const top = y1 - r * (ch + gut);
      cells.push([right - cw, top - ch, right, top]);
      at.push([c, r]);
    }
  });
  return { cells, at };
}

/** The box the characters fill inside an ellipse of half-axes a and b about (cx, cy): the
 * inscribed rectangle of the grid's proportions, let out a little, since a character's
 * corners are mostly paper. */
function inEllipse(cx: number, cy: number, a: number, b: number, cols: number[]): Cell {
  const want = cols.length / Math.max(...cols);
  // the corner (w, h) on the ellipse, (w/a)^2 + (h/b)^2 = 1, with w = want * h
  const k = 1.14;
  const h = 1 / Math.sqrt((want * want) / (a * a) + 1 / (b * b));
  const w = Math.min(want * h, a * 0.98);
  return [cx - w * k, cy - h * k, cx + w * k, cy + h * k];
}

function polygon(pts: [number, number][]): Path {
  const p = track(new (CK().Path)());
  p.moveTo(...pts[0]);
  for (const q of pts.slice(1)) p.lineTo(...q);
  p.close();
  return p;
}

/** The stone's outline inset by d: a rounded square, an ellipse, a square with its corners
 * cut, or a diamond. */
/** A natural-edge stone (閑章): a smooth, irregular pebble, the same stone every time. */
const PEBBLE = [1.0, 0.93, 0.97, 0.88, 0.95, 1.0, 0.9, 0.97, 0.92, 1.0, 0.94];

function outlineAt(shape: Shape, W: number, H: number, d: number): Path {
  if (shape === "cartouche") return rrect(d, TIE + d, W - d, H - d, (W - 2 * d) / 2);
  if (shape === "cylinder") return rrect(d, d, W - d, H - d, Math.max(10 - d * 0.2, 2));
  if (shape === "natural") {
    const n = PEBBLE.length;
    const pts: [number, number][] = PEBBLE.map((r, i) => {
      const a = (2 * Math.PI * i) / n + 0.35;
      const k = 1.1 * r; // quad controls sit outside the curve they draw
      return [W / 2 + (W / 2 - d) * k * Math.cos(a), H / 2 + (H / 2 - d) * k * Math.sin(a)];
    });
    return smoothClosed(pts);
  }
  if (curvedShape(shape)) return oval(d, d, W - d, H - d);
  if (shape === "diamond") {
    const e = d * Math.SQRT2;
    return polygon([[W / 2, e], [W - e, H / 2], [W / 2, H - e], [e, H / 2]]);
  }
  if (shape === "cut") {
    const c = Math.max(0.13 * Math.min(W, H) - d * 0.414, 4);
    const [x0, y0, x1, y1] = [d, d, W - d, H - d];
    return polygon([[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]]);
  }
  return rrect(d, d, W - d, H - d, Math.max(18 - d * 0.25, 2));
}

/** The box the characters fill when the seal's inner edge is inset by c0. */
function charBox(shape: Shape, W: number, H: number, c0: number, cols: number[]): Cell {
  if (shape === "cartouche") {
    const end = (W / 2 - c0) * 0.3; // clear of the loop's round ends
    return [c0, TIE + c0 + end, W - c0, H - c0 - end];
  }
  if (curvedShape(shape)) return inEllipse(W / 2, H / 2, W / 2 - c0, H / 2 - c0, cols);
  if (shape === "diamond") {
    const s = ((W / 2 - c0 * Math.SQRT2) / 2) * 1.32;
    return [W / 2 - s, H / 2 - s, W / 2 + s, H / 2 + s];
  }
  return [c0, c0, W - c0, H - c0];
}

/** Lines in the gutters: plumb ones between columns, and with `cross` level ones between the
 * cells of a column. They run on past the box; the caller clips them to the seal's inside. */
function dividers(divide: Divide, box: Cell, cells: Cell[], at: [number, number][], cols: number[], gut: number, width: number): Path[] {
  if (divide === "none") return [];
  const [x0, y0, x1, y1] = box;
  const reach = 400;
  const out: Path[] = [];
  for (let c = 0; c < cols.length - 1; c++) {
    const x = cells[at.findIndex(([cc]) => cc === c)][0] - gut / 2;
    out.push(rrect(x - width / 2, y0 - reach, x + width / 2, y1 + reach, 0));
  }
  if (divide === "cross") {
    cols.forEach((rows, c) => {
      const mine = cells.filter((_, i) => at[i][0] === c);
      for (let r = 0; r < rows - 1; r++) {
        const y = mine[r][1] - gut / 2;
        const right = c === 0 ? x1 + reach : mine[r][2] + gut / 2;
        const left = c === cols.length - 1 ? x0 - reach : mine[r][0] - gut / 2;
        out.push(rrect(left, y - width / 2, right, y + width / 2, 0));
      }
    });
  }
  return out;
}

/** The seal as one red path, even-odd, with its width and height. */
/** Hands each character's path, as placed in the seal, to a reader such as the legibility gate. */
export type OnChar = (index: number, path: Path) => void;

export function compose(n: number, draw: DrawChar, spec: Spec, onChar?: OnChar): { red: Path; W: number; H: number } {
  const { carve, shape, border, seed } = spec;
  const divide = spec.divide ?? "none";
  setWalk(6 * (spec.coarse ?? 1));
  const [W, H] = size(n, shape, spec.rows);
  const cols = columns(Math.max(n, 1), shape, spec.rows);
  const curved = curvedShape(shape);
  const shaped = curved || shape === "diamond" || shape === "cut"; // stones whose inside is not a rectangle
  const worn = border === "worn";
  const s = (k: number) => seed * 1009 + k; // one seed, many independent streams
  const r = rng(s(1));
  const edge = outlineAt(shape, W, H, 0);
  const lineW = carve === "zhu" ? 13 : 11;
  let red: Path;

  if (carve === "zhu") {
    // 朱文: a red rule, the characters in red inside it
    const o = border === "thick" ? 72 : worn ? 54 : border === "double" ? 46 : border === "none" ? 0 : 40;
    const parts: Path[] = [];
    let at = o;
    if (shape === "cartouche") parts.push(rough(rrect(0, 0, W, TIE - 14, 4), s(15), 2.5, 120));
    if (border !== "none") {
      parts.push(op(rough(edge, s(2), worn ? 5 : 3, worn ? 110 : 140, worn ? 1 : 0.4), rough(outlineAt(shape, W, H, o), s(3), worn ? 2.2 : 1.2, 90), "minus"));
    }
    if (border === "double") {
      const i0 = o + 24, fine = 13;
      parts.push(rough(op(outlineAt(shape, W, H, i0), outlineAt(shape, W, H, i0 + fine), "minus"), s(6), 0.9, 80));
      at = i0 + fine;
    }
    const inner = outlineAt(shape, W, H, Math.max(at - 2, 0));
    const gut = divide === "none" ? 18 : 18 + lineW + 16;
    const c0 = border === "none" ? 26 : at + (border === "double" || border === "thick" ? -4 : 14);
    const box = charBox(shape, W, H, c0, cols);
    const { cells, at: where } = grid(box, cols, gut);
    const { paths } = place(n, draw, cells, shaped ? outlineAt(shape, W, H, (border === "none" ? 20 : at) + 10) : null, [W / 2, H / 2], divide === "none");
    paths.forEach((p, i) => p && onChar?.(i, p));
    const chars = chosen(paths, s(5));
    if (chars) parts.push(chars);
    const lines = dividers(divide, box, cells, where, cols, gut, lineW);
    if (lines.length) parts.push(op(rough(union(lines), s(14), 0.8, 90), inner, "and"));
    red = union(parts);
  } else {
    // 白文 and 朱白相間: a red field. Carved cells are cut out of it; red-line cells are cleared
    // to paper and get their character back in red.
    red = rough(edge, s(2), worn ? 6 : 3.5, worn ? 110 : 140, worn ? 1.2 : 0.5);
    if (shape === "cartouche") red = union([red, rough(rrect(0, 0, W, TIE - 14, 4), s(15), 2.5, 120)]);
    const m = border === "thick" ? 118 : border === "none" ? 30 : curved ? 70 : 84;
    if (border === "double") {
      const f0 = curved ? 34 : 38, fl = 11;
      red = op(red, rough(op(outlineAt(shape, W, H, f0), outlineAt(shape, W, H, f0 + fl), "minus"), s(3), 0.8, 90), "minus");
      const [bx, by] = along(outlineAt(shape, W, H, f0), r());
      red = wear(red, blob(bx, by, 22, s(4), 7));
    }
    const inner = outlineAt(shape, W, H, Math.max(m - 30, 22));
    const gut = (border === "none" ? 22 : 30) + (divide === "none" ? 0 : lineW + 14);
    const box = charBox(shape, W, H, m, cols);
    const { cells, at } = grid(box, cols, gut);
    const mixed = carve === "mix" && n > 1;
    const zhuCell = (i: number) => mixed && (at[i][0] + at[i][1]) % 2 === 1;
    const { paths, scale } = cut(place(n, draw, cells, shaped ? outlineAt(shape, W, H, m * 0.6) : null, [W / 2, H / 2], divide === "none" && !mixed), s);
    paths.forEach((p, i) => p && onChar?.(i, p));
    const bai = chosen(paths, s(5), (i) => !zhuCell(i));
    if (bai) red = op(red, bai, "minus");
    if (mixed) {
      // a red-line cell is cleared to paper a little past its character's cell
      const clear: Path[] = [];
      const e = gut * 0.3;
      const [cx, cy] = [W / 2, H / 2];
      cells.forEach((c, i) => {
        if (i >= n || !zhuCell(i)) return;
        const [x0, y0, x1, y1] = [c[0] - e, c[1] - e, c[2] + e, c[3] + e].map((v, j) => (j % 2 ? cy : cx) + (v - (j % 2 ? cy : cx)) * scale);
        clear.push(rrect(x0, y0, x1, y1, 4));
      });
      if (clear.length) red = op(red, op(rough(union(clear), s(15), 1, 90), inner, "and"), "minus");
      const zhu = chosen(paths, s(16), zhuCell);
      if (zhu) red = op(red, zhu, "union");
    }
    const lines = dividers(divide, box, cells, at, cols, gut, lineW);
    if (lines.length) red = op(red, op(rough(union(lines), s(14), 0.8, 90), inner, "and"), "minus");
  }

  // the stone's wear: chips on the edge, a break, a worn corner, pits in the red
  if (!(carve === "zhu" && border === "none")) {
    red = wear(red, chipsOn(edge, worn ? 18 : 10, worn ? [8, 34] : [5, 22], s(7)));
    const breaks = worn ? 3 : 1;
    for (let i = 0; i < breaks; i++) {
      const [bx, by] = along(edge, r());
      red = wear(red, blob(bx, by, worn ? 30 + 22 * r() : 26 + 8 * r(), s(8 + i), 7));
    }
    if (!curved && shape !== "diamond") {
      const corners: [number, number][] = [[0, 0], [W, 0], [0, H], [W, H]];
      const [cx, cy] = corners[Math.floor(r() * 4)];
      red = wear(red, blob(cx + (cx ? -8 : 8), cy + (cy ? -8 : 8), worn ? 64 : 42, s(12), 8));
    }
  }
  red = wear(red, pits(red, worn ? 26 : 15, [2.5, worn ? 9 : 6.5], s(13)));
  const out = red.copy();
  out.simplify();
  return { red: out, W, H };
}

/** Each carved character cut as a knife cuts stone: its edges wander a few units on a slow wave,
 * so no stroke runs ruler-straight and its width varies a little along it, as in a real seal.
 * Red-line characters keep their straight edges: on their thin lines the wander closes counters
 * and 央 reads as 史. Units are the seal's, its long side 1000. The cut outline is unioned with
 * itself so later path ops get Skia's clean form; one the op cannot clean keeps its straight edges. */
const KNIFE = 3.2;
function cut(placed: { paths: (Path | null)[]; scale: number }, s: (k: number) => number): { paths: (Path | null)[]; scale: number } {
  const knifed = (p: Path, i: number) => {
    const r = rough(p, s(60 + i), KNIFE, 120, 0.15);
    return tryOp(r, r, "union") ?? p;
  };
  return { ...placed, paths: placed.paths.map((p, i) => (p ? knifed(p, i) : p)) };
}

/** Every character fitted to its cell. With a limit (the inside of a round, oval, diamond or
 * cut-corner stone), the characters are drawn together toward the stone's centre and shrunk,
 * all by one scale, until none crosses it, so the layout follows the stone's shape rather
 * than a square inside it and every character keeps the same size. Returns the paths by
 * index and the scale, which the caller applies to anything else laid on the cells. */
function place(n: number, draw: DrawChar, cells: Cell[], limit: Path | null, centre: [number, number], together: boolean): { paths: (Path | null)[]; scale: number } {
  const paths: (Path | null)[] = [];
  const centred: number[] = [];
  for (let i = 0; i < n && i < cells.length; i++) {
    const c = cells[i];
    const g = draw(i, (c[2] - c[0]) / (c[3] - c[1]));
    if (!g || g.path.isEmpty()) {
      paths.push(null);
      continue;
    }
    if (g.centre && together) centred.push(i);
    if (g.box) {
      const [l, b, rt, t] = g.box;
      const sx = (c[2] - c[0]) / (rt - l), sy = (c[3] - c[1]) / (t - b);
      paths.push(moved(g.path, sx, sy, c[0] - l * sx, c[1] - b * sy));
    } else paths.push(fit(g.path, c, g.stretch));
  }
  if (centred.length) {
    const ink = centred.map((i) => paths[i]!.computeTightBounds());
    const left = Math.min(...ink.map((b) => b[0])), right = Math.max(...ink.map((b) => b[2]));
    const x0 = Math.min(...centred.map((i) => cells[i][0])), x1 = Math.max(...centred.map((i) => cells[i][2]));
    const dx = (x0 + x1) / 2 - (left + right) / 2;
    for (const i of centred) paths[i] = moved(paths[i]!, 1, 1, dx, 0);
  }
  let scale = 1;
  const drawn = paths.filter((p): p is Path => p !== null);
  if (limit && drawn.length) {
    // every on-curve point of every outline, scaled about the centre, must lie inside the limit
    const pts: number[] = [];
    for (const p of drawn) {
      const c = p.toCmds();
      for (let i = 0; i < c.length; ) {
        const v = c[i++];
        const k = v === 0 || v === 1 ? 2 : v === 2 ? 4 : v === 3 ? 5 : v === 4 ? 6 : 0;
        if (k) pts.push(c[i + (v === 3 ? 2 : k - 2)], c[i + (v === 3 ? 3 : k - 1)]);
        i += k;
      }
    }
    const inside = (k: number) => {
      for (let j = 0; j < pts.length; j += 2) if (!limit.contains(centre[0] + (pts[j] - centre[0]) * k, centre[1] + (pts[j + 1] - centre[1]) * k)) return false;
      return true;
    };
    while (scale > 0.6 && !inside(scale)) scale -= 0.02;
    if (scale < 1) {
      const k = scale;
      return { paths: paths.map((p) => (p ? moved(p, k, k, centre[0] * (1 - k), centre[1] * (1 - k)) : null)), scale };
    }
  }
  return { paths, scale };
}

/** The placed characters `which` selects, unioned and given the stone's slightly soft cut. */
function chosen(paths: (Path | null)[], seed: number, which: (i: number) => boolean = () => true): Path | null {
  const parts = paths.filter((p, i): p is Path => p !== null && which(i));
  if (!parts.length) return null;
  return rough(union(parts), seed, 0.6, 90);
}

