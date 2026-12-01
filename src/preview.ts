// What a shared address shows as a link preview: the seals its card draws, and its title and
// description. api/page.ts writes the tags and api/card.ts draws the card.

import { initials, MAX, sealable, sealEnding } from "./chars.js";
import { describe } from "./look.js";
import type { Request } from "./seal/draw.js";
import { CHOICES, KEYS, readAddress } from "./share.js";
import { LOOKS } from "./styles.js";

/** The gallery styles a gallery link's card shows: seal script carved, seal script ruled in a
 * cross, and Katagami Serif. A Latin name shows three Katagami styles. */
const GALLERY = [0, 3, 13];
const LATIN = [12, 13, 17];

export interface Preview {
  /** the carved characters, or a Latin name as typed */
  title: string;
  /** what the seal carves: the characters, or a Latin name's initials */
  carved: string;
  description: string;
  /** each seal the card draws, with its paste's seed, or null for no paste */
  seals: { req: Request; paste: number | null }[];
  /** the address with only the keys a seal reads, in one order */
  query: string;
}

/** The preview of an address, or null when it carves nothing and the site's own card fits. */
export function preview(q: URLSearchParams): Preview | null {
  const a = readAddress(q);
  const keep = new URLSearchParams();
  for (const k of ["t", "y", "v", ...CHOICES.map((c) => KEYS[c]), "i", "p"]) {
    const v = q.get(k);
    if (v !== null) keep.set(k, v);
  }
  const ending = a.yin ? sealEnding(a.text) : "";
  const sealed = Array.from(a.text).filter(sealable).slice(0, MAX);
  const carved = sealed.length ? sealed.join("") + ending : initials(a.text);
  if (!carved) return null;
  const title = sealed.length ? carved : a.text.trim().slice(0, 60);
  const text = a.text + ending;
  if (a.open >= 0) {
    const look = { ...LOOKS[a.open], ...a.look };
    if (!sealed.length && look.face === "seal") return null;
    const seed = a.seed ?? a.open + 1;
    const said = describe(look);
    return { title, carved, description: `${said[0].toUpperCase()}${said.slice(1)}.`, seals: [{ req: { ...look, text, seed }, paste: a.paste ? seed + 8 : null }], query: keep.toString() };
  }
  return {
    title,
    carved,
    description: sealed.length ? "Carved as a seal in two dozen styles." : "Carved as a seal in the Katagami styles.",
    seals: (sealed.length ? GALLERY : LATIN).map((i) => ({ req: { ...LOOKS[i], text, seed: i + 1, coarse: 2 }, paste: (i % 4) + 1 })),
    query: keep.toString(),
  };
}
