// The cut stone: paths whose edges wander, chip and pit, as a carved seal's do. A port of
// the stone helpers in Byeonhwa's seal studies (tools/seals.py), on CanvasKit. Every
// coordinate is in seal units, y up.

import type { Path } from "canvaskit-wasm";
import { CK } from "../byeonhwa/ck.js";

export type Pt = [number, number];

// ---- memory: CanvasKit paths live in WebAssembly and are freed by hand -------------------

let arena: Path[] = [];

/** Keep p until the next sweep. */
export function track<T extends Path>(p: T): T {
  arena.push(p);
  return p;
}

/** Free every tracked path except those kept. */
export function sweep(...keep: Path[]) {
  for (const p of arena) if (!keep.includes(p) && !p.isDeleted()) p.delete();
  arena = keep.slice();
}

// ---- randomness that a seed repeats ------------------------------------------------------

/** mulberry32: a small seeded generator in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (r: () => number, a: number, b: number) => a + (b - a) * r();

/** Smooth 1D noise, a few sines with fixed random phases, plus a fine grit. A slow envelope
 * lets some stretches of an edge run almost true and others wander, as a cut stone's do. */
class Noise {
  parts: [number, number, number][];
  env: [number, number];
  constructor(seed: number, wave: number, amp: number, grit = 0) {
    const r = rng(seed);
    const p = (a: number, f: number, k: number): [number, number, number] => [k * a, (2 * Math.PI) / (wave * f), between(r, 0, 2 * Math.PI)];
    this.parts = [p(0.6, 1.0, amp), p(0.3, 0.47, amp), p(0.25, 2.3, amp), p(0.6, 0.3, grit), p(0.4, 0.2, grit)];
    this.env = [(2 * Math.PI) / (wave * between(r, 3.5, 6)), between(r, 0, 2 * Math.PI)];
  }
  at(t: number) {
    let s = 0;
    for (const [a, w, ph] of this.parts) s += a * Math.sin(w * t + ph);
    const e = 0.5 + 0.5 * Math.sin(this.env[0] * t + this.env[1]);
    return s * (0.3 + 0.95 * e * e);
  }
}

// ---- path ops ----------------------------------------------------------------------------

type Op = "union" | "minus" | "and";

/** Skia's path op, or null when it fails. On a failure it tries again on simplified inputs,
 * then with b nudged by a hundredth of a unit one way and the other. */
export function tryOp(a: Path, b: Path, o: Op): Path | null {
  const ck = CK();
  const kind = o === "union" ? ck.PathOp.Union : o === "minus" ? ck.PathOp.Difference : ck.PathOp.Intersect;
  let r = ck.Path.MakeFromOp(a, b, kind);
  if (!r) {
    const a2 = track(a.copy()), b2 = track(b.copy());
    a2.simplify();
    b2.simplify();
    r = ck.Path.MakeFromOp(a2, b2, kind);
  }
  for (const [dx, dy] of [[0.013, 0.007], [-0.021, 0.017], [0.031, -0.027]]) {
    if (r) break;
    const b3 = track(b.copy());
    b3.offset(dx, dy);
    r = ck.Path.MakeFromOp(a, b3, kind);
  }
  return r ? track(r) : null;
}

export function op(a: Path, b: Path, o: Op): Path {
  const r = tryOp(a, b, o);
  if (!r) throw new Error("path op failed");
  return r;
}

/** a with the wear b cut from it; a as it was when the op cannot be done, since wear is
 * never worth a failed seal. */
export function wear(a: Path, b: Path): Path {
  return tryOp(a, b, "minus") ?? a;
}

export function union(paths: Path[]): Path {
  let out = track(new (CK().Path)());
  for (const p of paths) out = op(out, p, "union");
  return out;
}

export function moved(p: Path, sx: number, sy: number, tx: number, ty: number): Path {
  return track(p.copy().transform([sx, 0, tx, 0, sy, ty, 0, 0, 1]));
}

/** [left, bottom, right, top] of the ink, y up. */
export function bounds(p: Path): [number, number, number, number] {
  const b = p.computeTightBounds();
  return [b[0], b[1], b[2], b[3]];
}

/** p's ink scaled to fill the cell (x0, y0, x1, y1), the two scales at most `stretch` apart,
 * centred. */
export function fit(p: Path, cell: [number, number, number, number], stretch = 1.25): Path {
  const [l, b, r, t] = bounds(p);
  const [x0, y0, x1, y1] = cell;
  const w = Math.max(r - l, 1), h = Math.max(t - b, 1);
  let sx = (x1 - x0) / w, sy = (y1 - y0) / h;
  if (sx > sy * stretch) sx = sy * stretch;
  if (sy > sx * stretch) sy = sx * stretch;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return moved(p, sx, sy, cx - ((l + r) / 2) * sx, cy - ((b + t) / 2) * sy);
}

// ---- shapes ------------------------------------------------------------------------------

export function rrect(x0: number, y0: number, x1: number, y1: number, rad: number): Path {
  const ck = CK();
  return track(new ck.Path().addRRect(ck.RRectXY(ck.LTRBRect(x0, y0, x1, y1), rad, rad)));
}

export function oval(x0: number, y0: number, x1: number, y1: number): Path {
  const ck = CK();
  return track(new ck.Path().addOval(ck.LTRBRect(x0, y0, x1, y1)));
}

export function ring(outer: Path, inner: Path): Path {
  return op(outer, inner, "minus");
}

/** A closed curve through the midpoints of pts, each point a quad's control. */
export function smoothClosed(pts: Pt[]): Path {
  const p = track(new (CK().Path)());
  const n = pts.length;
  const mid = (i: number): Pt => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
  p.moveTo(...mid(n - 1));
  for (let i = 0; i < n; i++) p.quadTo(pts[i][0], pts[i][1], ...mid(i));
  p.close();
  return p;
}

let walk = 5;

/** How far apart rough() samples an edge, in seal units: 5 for a full seal, more for a mark
 * that shows at a few pixels. */
export function setWalk(step: number) {
  walk = step;
}

/** Every contour of path walked and moved along its normal by noise: a cut edge. */
export function rough(path: Path, seed: number, amp: number, wave: number, grit = 0, step = walk): Path {
  const ck = CK();
  const out = track(new ck.Path());
  if (path.isEmpty()) return out;
  const it = new ck.ContourMeasureIter(path, true, 1);
  const pt = new Float32Array(4);
  let k = 0;
  for (let c = it.next(); c; c = it.next()) {
    const n = new Noise(seed * 101 + k++, wave, amp, grit);
    const L = c.length();
    const m = Math.max(8, Math.floor(L / step));
    const pts: Pt[] = [];
    for (let i = 0; i < m; i++) {
      const d = (L * i) / m;
      c.getPosTan(d, pt);
      const off = n.at(d);
      pts.push([pt[0] - pt[3] * off, pt[1] + pt[2] * off]);
    }
    c.delete();
    if (pts.length >= 3) out.addPath(smoothClosed(pts));
  }
  it.delete();
  out.setFillType(path.getFillType()); // holes keep their rule
  const s = track(out.copy());
  return s.simplify() ? s : out; // the walk can cross itself at tight corners
}

/** An irregular chip: a smooth closed curve through corners at random radii. */
export function blob(cx: number, cy: number, r: number, seed: number, sides = 7): Path {
  const rr = rng(seed);
  const a0 = between(rr, 0, 2 * Math.PI);
  const pts: Pt[] = [];
  for (let i = 0; i < sides; i++) {
    const a = a0 + (2 * Math.PI * i) / sides + between(rr, -0.25, 0.25);
    const q = r * between(rr, 0.55, 1.1);
    pts.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]);
  }
  return smoothClosed(pts);
}

/** A point at a share of the way round the first contour of outline. */
export function along(outline: Path, share: number): Pt {
  const it = new (CK().ContourMeasureIter)(outline, true, 1);
  const c = it.next();
  const pt = new Float32Array(4);
  if (c) {
    c.getPosTan(c.length() * (((share % 1) + 1) % 1), pt);
    c.delete();
  }
  it.delete();
  return [pt[0], pt[1]];
}

/** n chips centred on the outline at random points. */
export function chipsOn(outline: Path, n: number, r: [number, number], seed: number): Path {
  const rr = rng(seed);
  const out: Path[] = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = along(outline, rr());
    out.push(blob(x, y, between(rr, r[0], r[1]), seed * 7 + i));
  }
  return union(out);
}

/** n small pits at random points inside area: the stone's grain in the red. */
export function pits(area: Path, n: number, r: [number, number], seed: number): Path {
  const [l, b, rt, t] = bounds(area);
  const rr = rng(seed);
  const out: Path[] = [];
  let tries = 0;
  while (out.length < n && tries < n * 50) {
    tries++;
    const x = between(rr, l, rt), y = between(rr, b, t);
    if (area.contains(x, y)) out.push(blob(x, y, between(rr, r[0], r[1]), seed * 13 + out.length, 6));
  }
  return union(out);
}
