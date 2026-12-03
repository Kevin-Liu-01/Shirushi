// What a shared address shows as a link preview: the seals its card draws, and its title and
// description. api/page.ts writes the tags and api/card.ts draws the card.

import { initials, MAX, nameRows, sealable, sealEnding } from "./chars.js";
import { ANCIENT, CAPITALS, describe, inkHex } from "./look.js";
import type { Request } from "./seal/draw.js";
import { CHOICES, KEYS, readAddress } from "./share.js";
import { LOOKS } from "./styles.js";
import { transliterate } from "./transliterate.js";

/** The gallery styles a gallery link's card shows: seal script carved, seal script ruled in a
 * cross, and Katagami Serif. A Latin name shows its reading in seal script, the name in
 * hieroglyphs in a cartouche, and in cuneiform on a cylinder seal. */
const GALLERY = [0, 3, 13];
const LATIN = [0, 24, 27];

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
  /** the colour the card's seals are pressed in */
  ink: string;
}

/** The preview of an address, or null when it carves nothing and the site's own card fits. */
export function preview(q: URLSearchParams): Preview | null {
  const a = readAddress(q);
  const keep = new URLSearchParams();
  for (const k of ["t", "y", "v", ...CHOICES.map((c) => KEYS[c]), "i", "p", "k"]) {
    const v = q.get(k);
    if (v !== null) keep.set(k, v);
  }
  const sealed = Array.from(a.text).filter(sealable).slice(0, MAX);
  const latin = sealed.length ? "" : initials(a.text);
  const read = latin ? transliterate(a.text) : "";
  // what a face carves: the characters, or for a Latin name its reading in seal script and its initials elsewhere;
  // hieroglyphs and cuneiform spell the name as typed, by its sounds
  const carve = (face: string) => (ANCIENT.includes(face) ? a.text : sealed.length ? a.text + (a.yin ? sealEnding(a.text) : "") : face === "seal" ? read + (a.yin ? sealEnding(read) : "") : a.text);
  const carved = sealed.length ? sealed.join("") + (a.yin ? sealEnding(a.text) : "") : read || latin;
  if (!carved) return null;
  const title = sealed.length ? carved : a.text.trim().slice(0, 60);
  if (a.open >= 0) {
    const look = { ...LOOKS[a.open], ...a.look };
    if (look.face === "seal" && !sealed.length && !read) return null;
    if ((ANCIENT.includes(look.face) && !latin && !sealed.length) || (CAPITALS.includes(look.face) && !latin)) return null;
    const seed = a.seed ?? a.open + 1;
    const said = describe(look);
    return { title, carved, description: `${said[0].toUpperCase()}${said.slice(1)}.`, seals: [{ req: { ...look, text: carve(look.face), seed }, paste: a.paste ? seed + 8 : null }], query: keep.toString(), ink: inkHex(a.ink) };
  }
  const picks = sealed.length ? GALLERY : read ? LATIN : [12, 13, 17];
  return {
    title,
    carved,
    description: sealed.length ? "Carved as a seal in two dozen styles." : read ? `Transliterated as ${read} for seal script, spelled in hieroglyphs and cuneiform, and carved as ${latin} or ${nameRows(a.text).words.join(" ")} in Katagami and in seal-script capitals.` : "Carved as a seal in the Katagami styles.",
    seals: picks.map((i) => ({ req: { ...LOOKS[i], text: carve(LOOKS[i].face), seed: i + 1, coarse: 2 }, paste: (i % 4) + 1 })),
    query: keep.toString(),
    ink: inkHex(a.ink),
  };
}
