// A seal request to SVG path data. The page's worker and the build's still (tools/still.ts)
// both draw through here, so the first paint and every later seal come from the same code.

import type { Path } from "canvaskit-wasm";
import { CK } from "../byeonhwa/ck";
import { drawGlyph, type Style } from "../byeonhwa/render";
import { compose, type Spec } from "./compose";
import { lookup, stretched, type Medians } from "./medians";
import { MAX, sealable } from "../chars";
import { sweep, track } from "./stone";

export interface Face {
  name: string;
  weights: Record<string, Style>;
}

export type Faces = Record<string, Face>;

export interface Request extends Spec {
  text: string;
  face: string;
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

export async function drawSeal(req: Request, faces: Faces, base: string, fetcher: (url: string) => Promise<ArrayBuffer | null>): Promise<Drawn> {
  const typed = Array.from(req.text).filter(sealable).slice(0, MAX);
  const meds = await lookup(typed, KANA.test(req.text), base, fetcher);
  const chars = typed.filter((_, i) => meds[i]);
  const found = meds.filter((m) => m !== null);
  const face = faces[req.face] ?? faces.sans;
  const weights = Object.keys(face.weights).map(Number);
  // Carvers stretch hanzi to fill a long cell; kana and Hangul lose their shape when
  // stretched far, so they keep closer to their own proportions.
  const draw = (i: number, aspect: number) => {
    const m = found[i];
    const w = weightFor(m, req.carve, weights);
    const han = /\p{Script=Han}/u.test(chars[i]);
    const k = han ? clamp(aspect, 0.62, 1.6) : clamp(aspect, 0.8, 1.25);
    return { path: track(drawGlyph(stretched(m.strokes, k), face.weights[w], chars[i], m.adv)), stretch: han ? 1.25 : 1.08 };
  };
  let red: Path;
  let W: number, H: number;
  try {
    ({ red, W, H } = compose(chars.length, draw, req));
  } finally {
    sweep();
  }
  const out: Drawn = {
    d: svgPath(red, H, req.coarse && req.coarse > 1 ? 0 : 1),
    W,
    H,
    rule: red.getFillType() === CK().FillType.EvenOdd ? "evenodd" : "nonzero",
    chars: chars.join(""),
    missing: typed.filter((_, i) => !meds[i]),
  };
  red.delete();
  return out;
}

/** SVG path data, y down, to `digits` decimals of a unit. Conics become cubics. */
export function svgPath(p: Path, H: number, digits = 1): string {
  const c = p.toCmds();
  const q = 10 ** digits;
  const f = (v: number) => {
    const r = Math.round(v * q) / q;
    return Object.is(r, -0) ? "0" : String(r);
  };
  const X = (v: number) => f(v), Y = (v: number) => f(H - v);
  const out: string[] = [];
  let x = 0, y = 0;
  for (let i = 0; i < c.length; ) {
    const verb = c[i++];
    if (verb === 0) {
      x = c[i++];
      y = c[i++];
      out.push(`M${X(x)} ${Y(y)}`);
    } else if (verb === 1) {
      x = c[i++];
      y = c[i++];
      out.push(`L${X(x)} ${Y(y)}`);
    } else if (verb === 2) {
      out.push(`Q${X(c[i])} ${Y(c[i + 1])} ${X(c[i + 2])} ${Y(c[i + 3])}`);
      x = c[i + 2];
      y = c[i + 3];
      i += 4;
    } else if (verb === 3) {
      const [x1, y1, x2, y2, w] = [c[i], c[i + 1], c[i + 2], c[i + 3], c[i + 4]];
      const k = (4 * w) / (3 * (1 + w));
      out.push(`C${X(x + (x1 - x) * k)} ${Y(y + (y1 - y) * k)} ${X(x2 + (x1 - x2) * k)} ${Y(y2 + (y1 - y2) * k)} ${X(x2)} ${Y(y2)}`);
      x = x2;
      y = y2;
      i += 5;
    } else if (verb === 4) {
      out.push(`C${X(c[i])} ${Y(c[i + 1])} ${X(c[i + 2])} ${Y(c[i + 3])} ${X(c[i + 4])} ${Y(c[i + 5])}`);
      x = c[i + 4];
      y = c[i + 5];
      i += 6;
    } else if (verb === 5) {
      out.push("Z");
    }
  }
  return out.join("");
}

/** The seal as a standalone SVG file, red on nothing. */
export function svgFile(s: Pick<Drawn, "d" | "W" | "H" | "rule" | "chars">, red: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.W} ${s.H}" width="${s.W}" height="${s.H}"><title>${s.chars}</title><path fill="${red}" fill-rule="${s.rule}" d="${s.d}"/></svg>\n`;
}
