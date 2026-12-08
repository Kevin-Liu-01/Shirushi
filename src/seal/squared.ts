// Seal script squared from Byeonhwa's stroke medians, as carvers square characters for a seal
// (繆篆, 印篆): every stroke runs level or plumb and turns at a right angle, the strokes of a
// character spread evenly across its cell, and the outermost reach the cell's edges, so a
// sparse character leaves wide fields of red and a dense one packs its strokes tight.
//
// squareChar() works in a unit square and knows nothing of fonts; drawSquared() strokes it
// into a cell at one even width. Both are free of the page, so Byeonhwa can take them.

import type { Path } from "canvaskit-wasm";
import { CK } from "../byeonhwa/ck.js";
import type { Stroke } from "../byeonhwa/stroke.js";

type Pt = [number, number];

/** A character squared: polylines in [0, 1] squared, y up, how many distinct lines it holds
 * across and down, and the strength it was squared at. */
export interface Squared {
  lines: Pt[][];
  across: number;
  down: number;
  strength: number;
}

// At full strength (1) every stroke snaps level or plumb, diagonals fold into right angles and
// the lines spread toward even spacing. Weaker squaring keeps more of the median: fewer
// segments snap, diagonals and curves stay, and the source's own spacing holds. The
// legibility gate (tools/legible.ts) finds the strongest squaring each character can take.
const SNAP = 32; // source units at full strength: lines this close become one line
const LEVEL = 32; // degrees at full strength: a segment this near level or plumb snaps
const EVEN = 0.55; // at full strength, how far the lines move toward even spacing
const FOLD = 0.85; // diagonals fold into right angles only at this strength or more
const DOT = 140; // source units: a stroke whose ends lie closer than this is a dot or a tick
const TICK = 420; // source units: a diagonal shorter than this is a dot or a tick at full strength

function rdp(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy);
  let i = 0, best = -1;
  for (let j = 1; j < pts.length - 1; j++) {
    const p = pts[j];
    const d = L < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs(dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / L;
    if (d > best) {
      best = d;
      i = j;
    }
  }
  if (best > tol) return [...rdp(pts.slice(0, i + 1), tol).slice(0, -1), ...rdp(pts.slice(i), tol)];
  return [a, b];
}

/** One median squared: near-level and near-plumb segments snap, and at full strength a true
 * diagonal becomes a plumb drop from its upper end and a level run to its lower end. */
function orthogonal(stroke: Stroke, k: number): Pt[] {
  const pts = rdp(stroke.pts, 6 + 16 * k);
  const level = Math.tan((LEVEL * k * Math.PI) / 180);
  // a drawn stroke marked slant, such as the arms of a Latin K, keeps its diagonals, as seal script keeps those of 文 and 五
  if (stroke.kind === "slant") return pts;
  if (stroke.closed && pts.length >= 3 && k >= 0.6) {
    // a closed stroke (a loop) becomes its bounding box
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return [[l, t], [r, t], [r, b], [l, b], [l, t]];
  }
  const [p0, pn] = [pts[0], pts[pts.length - 1]];
  let reach = 0; // along the stroke: a hook's ends can lie close while the stroke runs long
  for (let i = 1; i < stroke.pts.length; i++) reach += Math.hypot(stroke.pts[i][0] - stroke.pts[i - 1][0], stroke.pts[i][1] - stroke.pts[i - 1][1]);
  const slope = Math.abs(Math.atan2(pn[1] - p0[1], pn[0] - p0[0]) * 180 / Math.PI) % 180;
  const diagonal = Math.min(Math.abs(slope - 45), Math.abs(slope - 135)) < 25;
  const free = stroke.ends.every((e) => e === "free"); // a dot or tick touches no other stroke
  if (!stroke.closed && k >= FOLD && diagonal && free && reach < TICK) {
    // a short free diagonal (氵's dots and tick, 冫, 心's dots): a level bar across its width, so the
    // radical keeps one stroke for each of its own rather than folding into a corner
    const y = (p0[1] + pn[1]) / 2, c = (p0[0] + pn[0]) / 2, half = 0.3 * Math.abs(pn[0] - p0[0]);
    const bar: Pt[] = [[c - half, y], [c + half, y]];
    BARS.add(bar);
    return bar;
  }
  if (!stroke.closed && reach < DOT) {
    // a dot or a short tick (氵's three strokes, 冫's two): a short level bar of its own, as
    // seal carvers cut them, rather than a fold that merges into its neighbours
    const c: Pt = [(p0[0] + pn[0]) / 2, (p0[1] + pn[1]) / 2];
    const half = Math.max(24, Math.abs(pn[0] - p0[0]) / 2);
    const bar: Pt[] = [[c[0] - half, c[1]], [c[0] + half, c[1]]];
    BARS.add(bar);
    return bar;
  }
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const p = out[out.length - 1], q = pts[i];
    const dx = q[0] - p[0], dy = q[1] - p[1];
    if (Math.abs(dy) <= level * Math.abs(dx)) out.push([q[0], p[1]]);
    else if (Math.abs(dx) <= level * Math.abs(dy)) out.push([p[0], q[1]]);
    else if (k >= FOLD) out.push(p[1] >= q[1] ? [p[0], q[1]] : [q[0], p[1]], q); // the corner sits under the upper end
    else out.push(q);
  }
  return out;
}

/** The bars a dot or tick becomes. They are not lines of the character's grid: they keep their
 * own place between its lines, so they never snap onto a neighbouring stroke and vanish. */
const BARS = new WeakSet<Pt[]>();

/** v placed among the grid's lines: between two centres, as far along as it lies between them. */
function between(v: number, centres: number[], at: number[]): number {
  if (centres.length === 1) return at[0] + (v - centres[0]) / 1000;
  let i = 0;
  while (i < centres.length - 2 && v > centres[i + 1]) i++;
  const t = (v - centres[i]) / Math.max(centres[i + 1] - centres[i], 1e-6);
  return Math.min(1, Math.max(0, at[i] + t * (at[i + 1] - at[i])));
}

/** Values within SNAP of each other merged to their mean; returns the sorted centres and a
 * lookup from a value to its centre's index. */
function cluster(values: number[], snap: number): { centres: number[]; index: (v: number) => number } {
  const sorted = [...values].sort((a, b) => a - b);
  const groups: number[][] = [];
  for (const v of sorted) {
    const g = groups[groups.length - 1];
    if (g && v - g[g.length - 1] <= snap) g.push(v);
    else groups.push([v]);
  }
  const centres = groups.map((g) => g.reduce((a, b) => a + b, 0) / g.length);
  const bounds = groups.map((g) => [g[0], g[g.length - 1]]);
  return {
    centres,
    index(v) {
      for (let i = 0; i < bounds.length; i++) if (v >= bounds[i][0] - 1e-6 && v <= bounds[i][1] + 1e-6) return i;
      let best = 0;
      for (let i = 1; i < centres.length; i++) if (Math.abs(centres[i] - v) < Math.abs(centres[best] - v)) best = i;
      return best;
    },
  };
}

/** Positions in [0, 1] for sorted centres: part even spacing, part the source's own spacing. */
function spread(centres: number[], even: number): number[] {
  const n = centres.length;
  if (n === 1) return [0.5];
  const lo = centres[0], span = Math.max(centres[n - 1] - lo, 1);
  return centres.map((c, i) => even * (i / (n - 1)) + (1 - even) * ((c - lo) / span));
}

/** The character squared at strength k, from 1 (fully squared) toward 0 (its median's shape). */
export function squareChar(strokes: Stroke[], k = 1): Squared {
  const polys = strokes.map((s) => orthogonal(s, k)).filter((p) => p.length >= 2);
  const xs: number[] = [], ys: number[] = [];
  for (const p of polys) if (!BARS.has(p)) for (const [x, y] of p) xs.push(x), ys.push(y);
  if (!xs.length) for (const p of polys) for (const [x, y] of p) xs.push(x), ys.push(y); // only dots: they are the grid
  const snap = 6 + (SNAP - 6) * k;
  const cx = cluster(xs, snap), cy = cluster(ys, snap);
  // bars beyond the grid's outer lines (氵 left of 尼) widen it: their outer ends become its edges
  const widen = (centres: number[], values: number[]) => {
    const out = centres.slice();
    let shift = 0;
    if (values.length && Math.min(...values) < out[0] - snap) out.unshift(Math.min(...values)), (shift = 1);
    if (values.length && Math.max(...values) > out[out.length - 1] + snap) out.push(Math.max(...values));
    return { centres: out, shift };
  };
  const bars = polys.filter((p) => BARS.has(p));
  const gx = widen(cx.centres, bars.flatMap((p) => p.map((q) => q[0])));
  const gy = widen(cy.centres, bars.flatMap((p) => p.map((q) => q[1])));
  const px = spread(gx.centres, EVEN * k), py = spread(gy.centres, EVEN * k);
  const lines: Pt[][] = [];
  for (const p of polys) {
    const q: Pt[] = [];
    const bar = BARS.has(p) && xs.length < polys.reduce((n, q) => n + q.length, 0);
    for (const [x, y] of p) {
      const pt: Pt = bar ? [between(x, gx.centres, px), between(y, gy.centres, py)] : [px[cx.index(x) + gx.shift], py[cy.index(y) + gy.shift]];
      const last = q[q.length - 1];
      if (!last || last[0] !== pt[0] || last[1] !== pt[1]) q.push(pt);
    }
    if (q.length === 1) q.push([q[0][0] + 1e-3, q[0][1]]); // collapsed to a point: a square dot
    lines.push(q);
  }
  return { lines, across: gx.centres.length, down: gy.centres.length, strength: k };
}

/** The width a squared character wants, as a share of its cell's shorter side: the gaps
 * between its lines about as wide as its strokes, and never heavier than a sixth. */
export function idealWidth(s: Squared): number {
  const gap = (n: number) => (n <= 1 ? 1 : 1 / (n - 1));
  return Math.min(gap(s.across) / 1.85, gap(s.down) / 1.85, 0.16);
}

/** A squared character set into a cell r times as tall as it is wide, as a carver lengthens a
 * lone character down its column: the bands of it that one long stroke runs through, such as the
 * top of 李's 木 and the hook of its 子, take the extra height, and every other band keeps the
 * height it would have in a square cell, so the parts stay together and the character reads as
 * one tall character, not as two stacked ones. A character with no such stroke lengthens the
 * bands that two or more strokes run through, so 呂's boxes grow tall while the band between
 * them stays tight. A band one short stroke ties across, as between 呂's boxes, keeps its plain
 * stretch, so the tie that sets 呂 apart from 吕 still shows. A character with none of these
 * stretches evenly. */
export function closeUp(s: Squared, r: number): Squared {
  if (r <= 1) return s;
  const E = 1e-4;
  const levels: number[] = [];
  for (const y of s.lines.flatMap((l) => l.map((p) => p[1])).sort((a, b) => a - b)) if (!levels.length || y - levels[levels.length - 1] > E) levels.push(y);
  if (levels.length < 3) return s;
  // the strokes as runs: a plumb run along a line is one run, every other segment its own
  const runs: { key: string; x: number | null; lo: number; hi: number }[] = [];
  const level: [number, number, number][] = []; // the level segments: y, left, right
  s.lines.forEach((line, n) => {
    for (let i = 0; i < line.length - 1; ) {
      let j = i + 1;
      const plumb = Math.abs(line[j][0] - line[i][0]) < E;
      if (plumb) while (j + 1 < line.length && Math.abs(line[j + 1][0] - line[i][0]) < E) j++;
      const ys = line.slice(i, j + 1).map((p) => p[1]);
      runs.push({ key: plumb ? line[i][0].toFixed(4) : `${n}:${i}`, x: plumb ? line[i][0] : null, lo: Math.min(...ys), hi: Math.max(...ys) });
      if (j === i + 1 && Math.abs(line[j][1] - line[i][1]) < E) level.push([line[i][1], Math.min(line[i][0], line[j][0]), Math.max(line[i][0], line[j][0])]);
      i = j;
    }
  });
  // a stem is a plumb stroke that a level stroke crosses partway along, as 木's trunk crosses its
  // bar and 子's hook its bar; a box's side or a dot is crossed by none
  const stem = (u: (typeof runs)[number]) => u.x !== null && level.some(([y, l, r]) => y > u.lo + E && y < u.hi - E && l < u.x! - E && r > u.x! + E);
  const bands = levels.slice(1).map((top, k) => {
    const bottom = levels[k];
    const over = runs.filter((u) => u.lo <= bottom + E && u.hi >= top - E);
    const strokes = new Set(over.map((u) => u.key)).size;
    // a tie: one short stroke joining two parts, as between 呂's boxes, which must stay visible
    return { d: top - bottom, stem: strokes === 1 && stem(over[0]), many: strokes >= 2, tie: strokes === 1 && !stem(over[0]) };
  });
  type Band = (typeof bands)[number];
  const grows = bands.some((b) => b.stem) ? (b: Band) => b.stem : (b: Band) => b.many;
  // what each band becomes, as a share of its own height: a band that grows takes k, a tie keeps
  // its plain stretch, and every other band keeps its square-cell height
  const sum = (f: (b: Band) => boolean) => bands.filter(f).reduce((a, b) => a + b.d, 0);
  const grown = sum(grows), ties = sum((b) => !grows(b) && b.tie), kept = sum((b) => !grows(b) && !b.tie);
  if (grown < E || kept < E) return s;
  const k = (levels[levels.length - 1] - levels[0] - ties - kept / r) / grown;
  const at = [levels[0]];
  bands.forEach((b, i) => at.push(at[i] + (grows(b) ? b.d * k : b.tie ? b.d : b.d / r)));
  const move = (y: number) => {
    let i = 0;
    while (i < levels.length - 2 && y > levels[i + 1]) i++;
    const t = (y - levels[i]) / Math.max(levels[i + 1] - levels[i], E);
    return at[i] + t * (at[i + 1] - at[i]);
  };
  return { ...s, lines: s.lines.map((l) => l.map(([x, y]) => [x, move(y)] as Pt)) };
}

/** The squared character stroked at width `share` of the cell's shorter side into a cell of
 * w by h, y up, its outermost strokes on the cell's edges; with `round`, every stroke turns and
 * ends round. The caller deletes the path. */
export function drawSquared(s: Squared, w: number, h: number, share: number, round = false): Path {
  const ck = CK();
  const sw = share * Math.min(w, h);
  const ix = sw / 2, iy = sw / 2;
  const out = new ck.Path();
  for (const line of s.lines) {
    const p = new ck.Path();
    line.forEach(([x, y], i) => {
      const X = ix + x * (w - 2 * ix), Y = iy + y * (h - 2 * iy);
      if (i === 0) p.moveTo(X, Y);
      else p.lineTo(X, Y);
    });
    // a loop turns at the point it starts from, where two ends would overlap in a tooth
    const [a, b] = [line[0], line[line.length - 1]];
    if (line.length > 3 && a[0] === b[0] && a[1] === b[1]) p.close();
    // every stroke ends blunt, as a knife leaves it. Squared strokes end and turn square; strokes
    // that keep their curves turn round and end flat at their last point, since a square cap
    // there reaches into the gaps of a character such as 如.
    const square = s.strength >= FOLD && !round;
    const ok = p.stroke({ width: sw, cap: round ? ck.StrokeCap.Round : square ? ck.StrokeCap.Square : ck.StrokeCap.Butt, join: square ? ck.StrokeJoin.Miter : ck.StrokeJoin.Round, miter_limit: 4 });
    if (ok) out.addPath(p);
    p.delete();
  }
  out.simplify();
  return out;
}
