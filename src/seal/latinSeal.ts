// The capitals A to Z cut as seal script, for a Latin name carved in a seal's own letters. Each
// capital is drawn on a five by five grid with its strokes level or plumb, as Han seals square
// their characters (繆篆), and keeps a diagonal where the letter is made of one (K, M, N, V, W,
// X, Y, Z), as seal script keeps the diagonals of 文 and 五. A, O and Q cut their corners and
// C and S turn in at their ends, so that squeezed into a narrow cell they still read apart from
// H, D, L and 5. squareChar() then spreads the grid across the letter's cell, so a capital
// fills its cell as a character does.

import { makeStroke, type Pt, type Stroke } from "../byeonhwa/stroke.js";

/** squared (繆篆), or squared with round turns */
export type LatinSeal = "square" | "round";

const GRID: Record<string, Pt[][]> = {
  A: [[[0, 0], [0, 3], [2, 4], [4, 3], [4, 0]], [[0, 2], [4, 2]]],
  B: [[[0, 0], [0, 4], [3, 4], [3, 2]], [[0, 2], [4, 2], [4, 0], [0, 0]]],
  C: [[[4, 3], [4, 4], [0, 4], [0, 0], [4, 0], [4, 1]]],
  D: [[[0, 0], [0, 4]], [[0, 4], [3, 4], [4, 3], [4, 1], [3, 0], [0, 0]]],
  E: [[[4, 4], [0, 4], [0, 0], [4, 0]], [[0, 2], [3, 2]]],
  F: [[[4, 4], [0, 4], [0, 0]], [[0, 2], [3, 2]]],
  G: [[[4, 4], [0, 4], [0, 0], [4, 0], [4, 2], [2, 2]]],
  H: [[[0, 0], [0, 4]], [[4, 0], [4, 4]], [[0, 2], [4, 2]]],
  I: [[[2, 0], [2, 4]], [[0, 4], [4, 4]], [[0, 0], [4, 0]]],
  J: [[[2, 4], [4, 4], [4, 0], [0, 0], [0, 2]]],
  K: [[[0, 0], [0, 4]], [[4, 4], [0, 2], [4, 0]]],
  L: [[[0, 4], [0, 0], [4, 0]]],
  M: [[[0, 0], [0, 4], [2, 2], [4, 4], [4, 0]]],
  N: [[[0, 0], [0, 4], [4, 0], [4, 4]]],
  O: [[[1, 0], [0, 1], [0, 3], [1, 4], [3, 4], [4, 3], [4, 1], [3, 0], [1, 0]]],
  P: [[[0, 0], [0, 4], [4, 4], [4, 2], [0, 2]]],
  Q: [[[1, 1], [0, 2], [0, 3], [1, 4], [3, 4], [4, 3], [4, 2], [3, 1], [1, 1]], [[2, 2], [4, 0]]],
  // the leg leaves along the bar, so its end stays inside the bar
  R: [[[0, 0], [0, 4], [4, 4], [4, 2], [0, 2]], [[0, 2], [2, 2], [4, 0]]],
  // the ends turn in half a step, so they stand a clear gap off the middle bar
  S: [[[4, 3.5], [4, 4], [0, 4], [0, 2], [4, 2], [4, 0], [0, 0], [0, 0.5]]],
  T: [[[0, 4], [4, 4]], [[2, 4], [2, 0]]],
  U: [[[0, 4], [0, 0], [4, 0], [4, 4]]],
  V: [[[0, 4], [2, 0], [4, 4]]],
  W: [[[0, 4], [1, 0], [2, 2], [3, 0], [4, 4]]],
  X: [[[0, 4], [4, 0]], [[0, 0], [4, 4]]],
  Y: [[[0, 4], [2, 2], [4, 4]], [[2, 2], [2, 0]]],
  Z: [[[0, 4], [4, 4], [0, 0], [4, 0]]],
};

/** Cut round, S turns in a full step: a round end shortens a half-step return to a bump, and S reads as 5. */
const ROUND: Record<string, Pt[][]> = { ...GRID, S: [[[4, 3], [4, 4], [0, 4], [0, 2], [4, 2], [4, 0], [0, 0], [0, 1]]] };

const axis = (a: Pt, b: Pt) => a[0] === b[0] || a[1] === b[1];
const slanted = (pts: Pt[]) => pts.some((p, i) => i > 0 && !axis(pts[i - 1], p));

/** A capital's strokes in em units, y up, as squareChar() takes a character's medians; null for
 * any other letter. A stroke with a diagonal is marked slant, so squaring keeps it. */
export function sealLetter(ch: string, style: LatinSeal): Stroke[] | null {
  const grid = (style === "round" ? ROUND : GRID)[ch];
  if (!grid) return null;
  return grid.map((pts) => {
    const closed = pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
    return makeStroke(pts.map(([x, y]): Pt => [100 + 200 * x, 100 + 200 * y]), closed, closed ? ["closed", "closed"] : ["free", "free"], 1, slanted(pts) ? "slant" : "");
  });
}
