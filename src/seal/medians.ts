// The stroke medians each character is drawn from, sixteen code points a file in public/m/,
// as tools/medians.py packs them. A seal fetches only the files its characters fall in.

import type { EndKind, Stroke } from "../byeonhwa/stroke.js";

export interface Medians {
  adv: number;
  strokes: Stroke[];
  /** how hard seal script may square it and still be read, 0 to 1 (tools/squares.ts) */
  square: number;
}

const ENDS: EndKind[] = ["free", "joined", "junction", "closed"];
const shards = new Map<number, Promise<Map<string, Medians>>>();

export function parse(buf: ArrayBuffer): Map<string, Medians> {
  const v = new DataView(buf);
  const out = new Map<string, Medians>();
  let o = 0;
  const n = v.getUint16(o, true);
  o += 2;
  for (let g = 0; g < n; g++) {
    const code = v.getUint32(o, true);
    const adv = v.getFloat32(o + 4, true);
    const count = v.getUint8(o + 8);
    const square = v.getUint8(o + 9) / 100;
    o += 10;
    const strokes: Stroke[] = [];
    for (let s = 0; s < count; s++) {
      const flags = v.getUint8(o);
      const heavy = v.getFloat32(o + 1, true);
      const npts = v.getUint16(o + 5, true);
      o += 7;
      const pts: [number, number][] = [];
      for (let i = 0; i < npts; i++, o += 4) pts.push([v.getInt16(o, true) / 16, v.getInt16(o + 2, true) / 16]);
      strokes.push({ pts, closed: (flags & 1) === 1, ends: [ENDS[(flags >> 1) & 3], ENDS[(flags >> 3) & 3]], heavy, kind: "", hook: null });
    }
    const ch = String.fromCodePoint(code & 0x7fffffff);
    out.set(code & 0x80000000 ? "ja:" + ch : ch, { adv, strokes, square });
  }
  return out;
}

function shard(cp: number, base: string, fetcher: (url: string) => Promise<ArrayBuffer | null>) {
  const k = cp >> 4;
  let p = shards.get(k);
  if (!p) {
    p = fetcher(`${base}m/${k.toString(16)}.bin`).then((b) => (b ? parse(b) : new Map()));
    shards.set(k, p);
  }
  return p;
}

/** The medians of each character, its Japanese form where `japanese` and Noto has one, or
 * null where the set has no such character. */
export async function lookup(chars: string[], japanese: boolean, base: string, fetcher: (url: string) => Promise<ArrayBuffer | null>): Promise<(Medians | null)[]> {
  return Promise.all(
    chars.map(async (ch) => {
      const m = await shard(ch.codePointAt(0)!, base, fetcher);
      return (japanese && m.get("ja:" + ch)) || m.get(ch) || null;
    }),
  );
}

/** Copies of the strokes stretched about the em's centre, by k across and 1 / k down. */
export function stretched(strokes: Stroke[], k: number): Stroke[] {
  const cx = 500, cy = 380;
  const kx = Math.sqrt(k), ky = 1 / Math.sqrt(k);
  return strokes.map((s) => ({ ...s, ends: s.ends.slice(), pts: s.pts.map(([x, y]) => [cx + (x - cx) * kx, cy + (y - cy) * ky] as [number, number]) }));
}
