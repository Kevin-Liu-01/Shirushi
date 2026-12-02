// The address a seal is shared by, read the same way by the page and by the link preview.

import { FIRST_TEXT } from "./first.js";
import { readInk, VALUES } from "./look.js";
import { LOOKS, type Look } from "./styles.js";

/** The address key of each choice the sheet changes. A choice is written only where it
 * differs from the gallery style the sheet opened. */
export const KEYS = { carve: "c", shape: "s", border: "b", divide: "d", face: "f", letters: "l" } as const;
export const CHOICES = Object.keys(KEYS) as (keyof typeof KEYS)[];

export interface Address {
  text: string;
  /** whether 之印 completes the name */
  yin: boolean;
  /** the gallery style the sheet opens, or -1 for the gallery */
  open: number;
  /** the sheet's choices as changed from its style */
  look: Partial<Look>;
  seed?: number;
  paste: boolean;
  /** the paste's colour: a name in INKS or #rrggbb */
  ink: string;
}

export function readAddress(q: URLSearchParams): Address {
  const v = Number(q.get("v"));
  const look: Partial<Look> = {};
  for (const name of CHOICES) {
    const value = q.get(KEYS[name]);
    if (value && Object.hasOwn(VALUES[name], value)) (look as Record<string, string>)[name] = value;
  }
  const n = Number(q.get("i"));
  return {
    text: q.get("t") ?? FIRST_TEXT,
    yin: q.get("y") === "1",
    open: q.has("v") && Number.isInteger(v) && v >= 0 && v < LOOKS.length ? v : -1,
    look,
    seed: Number.isInteger(n) && n > 0 && n <= 10069 ? n : undefined,
    paste: q.get("p") !== "0",
    ink: readInk(q.get("k")),
  };
}
