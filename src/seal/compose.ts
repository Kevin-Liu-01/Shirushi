// A seal: characters laid out as a carver lays them, inside a border, cut from one red
// shape with a stone's edge. Generalises the three Byeonhwa seal studies (tools/seals.py):
//
//   白文 (bai), carved: the characters are cut out of a red field.
//   朱文 (zhu), red-line: the characters stand in red inside a red rule.
//
// Columns read top to bottom and right to left. The seal is y up, from (0, 0) to (W, H), and
// its long side is 1000 units.

import type { Path } from "canvaskit-wasm";
import { blob, chipsOn, fit, op, oval, pits, ring, rough, rrect, union, along, rng, setWalk, wear } from "./stone";

export type Carve = "bai" | "zhu";
export type Shape = "square" | "tall" | "round" | "oval";
export type Border = "single" | "double" | "worn";

export interface Spec {
  carve: Carve;
  shape: Shape;
  border: Border;
  seed: number;
  /** how coarsely the stone's edges are walked: 1 for a seal, 3 for a mark a few pixels wide */
  coarse?: number;
}

/** Draws one character for a cell of the given width over height, at any scale, and says how
 * far the seal may stretch it further to fill the cell. */
export type DrawChar = (index: number, aspect: number) => { path: Path; stretch: number } | null;

export type Cell = [number, number, number, number];

/** How many characters each column holds, right to left. Shorter columns come first, so a
 * three-character name puts the surname alone down the right, as carvers set it. */
export function columns(n: number, shape: Shape): number[] {
  if (n <= 0) return [];
  let cols: number;
  if (shape === "tall" || shape === "oval") cols = n <= 3 ? 1 : Math.ceil(n / 4);
  else if (shape === "round") cols = n <= 2 ? 1 : Math.ceil(Math.sqrt(n));
  else cols = n <= 3 ? Math.min(n, 2) : Math.ceil(Math.sqrt(n));
  const base = Math.floor(n / cols), extra = n % cols;
  return Array.from({ length: cols }, (_, i) => base + (i >= cols - extra ? 1 : 0));
}

/** The seal's width and height for n characters. */
export function size(n: number, shape: Shape): [number, number] {
  const cols = columns(Math.max(n, 1), shape);
  const rows = Math.max(...cols);
  if (shape === "tall") return [Math.round(1000 / Math.min(Math.max((rows * 0.85) / cols.length, 1.3), 2.4)), 1000];
  if (shape === "oval") return [Math.round(1000 / (cols.length === 1 && rows === 3 ? 1.5 : 1.28)), 1000];
  return [1000, 1000];
}

/** The cells of a grid inside (x0, y0, x1, y1): column 0 on the right, row 0 at the top. */
function grid(box: Cell, cols: number[], gut: number): Cell[] {
  const [x0, y0, x1, y1] = box;
  const cw = (x1 - x0 - gut * (cols.length - 1)) / cols.length;
  const out: Cell[] = [];
  cols.forEach((rows, c) => {
    const right = x1 - c * (cw + gut);
    const ch = (y1 - y0 - gut * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      const top = y1 - r * (ch + gut);
      out.push([right - cw, top - ch, right, top]);
    }
  });
  return out;
}

/** The box the characters fill inside an ellipse of half-axes a and b about (cx, cy): the
 * inscribed rectangle of the grid's proportions, let out a little, since a character's
 * corners are mostly paper. */
function inEllipse(cx: number, cy: number, a: number, b: number, cols: number[]): Cell {
  const want = cols.length / Math.max(...cols); // width over height, square cells
  // the corner (w, h) on the ellipse, (w/a)^2 + (h/b)^2 = 1, with w = want * h
  const k = 1.08;
  const h = 1 / Math.sqrt((want * want) / (a * a) + 1 / (b * b));
  const w = Math.min(want * h, a * 0.98);
  return [cx - w * k, cy - h * k, cx + w * k, cy + h * k];
}

function outline(shape: Shape, x0: number, y0: number, x1: number, y1: number, rad: number): Path {
  return shape === "round" || shape === "oval" ? oval(x0, y0, x1, y1) : rrect(x0, y0, x1, y1, Math.max(rad, 0));
}

/** The seal as one red path, even-odd, with its width and height. */
export function compose(n: number, draw: DrawChar, spec: Spec): { red: Path; W: number; H: number } {
  const { carve, shape, border, seed } = spec;
  setWalk(6 * (spec.coarse ?? 1));
  const [W, H] = size(n, shape);
  const cols = columns(Math.max(n, 1), shape);
  const curved = shape === "round" || shape === "oval";
  const worn = border === "worn";
  const s = (k: number) => seed * 1009 + k; // one seed, many independent streams
  const R = 18; // the corner radius of a square stone
  const edge = outline(shape, 0, 0, W, H, R);
  const r = rng(s(1));

  let cellBox: Cell;
  let gut: number;
  let red: Path;

  if (carve === "bai") {
    // 白文: a red field, the characters carved out of it
    const field = rough(edge, s(2), worn ? 6 : 3.5, worn ? 110 : 140, worn ? 1.2 : 0.5);
    const m = curved ? 70 : 84;
    gut = 30;
    cellBox = curved ? inEllipse(W / 2, H / 2, W / 2 - m, H / 2 - m, cols) : [m, m, W - m, H - m];
    red = field;
    if (border === "double") {
      // a carved frame line inside the field, broken once
      const f0 = curved ? 34 : 38, fl = 11;
      const frame = rough(ring(outline(shape, f0, f0, W - f0, H - f0, R - 8), outline(shape, f0 + fl, f0 + fl, W - f0 - fl, H - f0 - fl, R - 12)), s(3), 0.8, 90);
      red = op(red, frame, "minus");
      const [bx, by] = along(outline(shape, f0, f0, W - f0, H - f0, R - 8), r());
      red = wear(red, blob(bx, by, 22, s(4), 7));
    }
    const chars = carved(n, draw, grid(cellBox, cols, gut), s(5));
    if (chars) red = op(red, chars, "minus");
  } else {
    // 朱文: a red rule, the characters in red inside it
    const o = worn ? 54 : border === "double" ? 46 : 40;
    const rule = ring(rough(edge, s(2), worn ? 5 : 3, worn ? 110 : 140, worn ? 1 : 0.4), rough(outline(shape, o, o, W - o, H - o, R - 10), s(3), worn ? 2.2 : 1.2, 90));
    let inner = o;
    const parts = [rule];
    if (border === "double") {
      const gap = 24, fine = 13;
      const i0 = o + gap;
      parts.push(rough(ring(outline(shape, i0, i0, W - i0, H - i0, R - 14), outline(shape, i0 + fine, i0 + fine, W - i0 - fine, H - i0 - fine, R - 16)), s(6), 0.9, 80));
      inner = i0 + fine;
    }
    gut = 18;
    const pad = border === "double" ? -4 : 14; // strokes meet a fine rule; a heavy one gets air
    const c0 = inner + pad;
    cellBox = curved ? inEllipse(W / 2, H / 2, W / 2 - c0, H / 2 - c0, cols) : [c0, c0, W - c0, H - c0];
    const chars = carved(n, draw, grid(cellBox, cols, gut), s(5));
    if (chars) parts.push(chars);
    red = union(parts);
  }

  // the stone's wear: chips on the edge, a break, a worn corner, pits in the red
  red = wear(red, chipsOn(edge, worn ? 18 : 10, worn ? [8, 34] : [5, 22], s(7)));
  const breaks = worn ? 3 : 1;
  for (let i = 0; i < breaks; i++) {
    const [bx, by] = along(edge, r());
    red = wear(red, blob(bx, by, worn ? 30 + 22 * r() : 26 + 8 * r(), s(8 + i), 7));
  }
  if (!curved) {
    const corners: [number, number][] = [[0, 0], [W, 0], [0, H], [W, H]];
    const [cx, cy] = corners[Math.floor(r() * 4)];
    red = wear(red, blob(cx + (cx ? -8 : 8), cy + (cy ? -8 : 8), worn ? 64 : 42, s(12), 8));
  }
  red = wear(red, pits(red, worn ? 26 : 15, [2.5, worn ? 9 : 6.5], s(13)));
  const out = red.copy();
  out.simplify();
  return { red: out, W, H };
}

/** Every character fitted to its cell, unioned and given the stone's slightly soft cut. */
function carved(n: number, draw: DrawChar, cells: Cell[], seed: number): Path | null {
  const parts: Path[] = [];
  for (let i = 0; i < n && i < cells.length; i++) {
    const c = cells[i];
    const g = draw(i, (c[2] - c[0]) / (c[3] - c[1]));
    if (!g || g.path.isEmpty()) continue;
    parts.push(fit(g.path, c, g.stretch));
  }
  if (!parts.length) return null;
  return rough(union(parts), seed, 0.6, 90);
}
