// Names for a seal's choices, for accessible labels and the address, kept apart from the
// drawing code so the page's own script stays small.

import type { Look } from "./styles.js";

/** How coarsely gallery seals walk the stone's edge: they show a few hundred pixels wide. */
export const TILE_COARSE = 4;

const FACE: Record<string, string> = { seal: "seal script", sans: "Katagami Sans", serif: "Katagami Serif", round: "Katagami Round", text: "Katagami Text", mono: "Katagami Mono", hiero: "Egyptian hieroglyphs", cunei: "cuneiform", miu: "squared seal-script capitals", yuan: "rounded seal-script capitals" };

/** The faces that spell a Latin name in an ancient script's signs, and carve nothing else. */
export const ANCIENT = ["hiero", "cunei"];

/** The faces that carve a Latin name in seal script's own capitals, shown only for a Latin name. */
export const CAPITALS = ["miu", "yuan"];
const CARVE = { bai: "carved", zhu: "red-line", mix: "carved and red-line" };
const SHAPE = { square: "square", tall: "tall", round: "round", oval: "oval", cut: "cut-corner", diamond: "diamond", natural: "natural-edge", cartouche: "cartouche", cylinder: "cylinder seal" };
const BORDER = { single: "single border", double: "double border", thick: "thick border", worn: "worn border", none: "no border" };
const DIVIDE = { none: "", cross: ", ruled in a cross", rules: ", ruled in columns" };

const LETTERS = { initials: "initials", name: "the whole name" };

/** Every value the address may give each choice. */
export const VALUES: Record<keyof Look, Record<string, string>> = { face: FACE, carve: CARVE, shape: SHAPE, border: BORDER, divide: DIVIDE, letters: LETTERS };

export function describe(l: Look, custom = "your font"): string {
  return `${FACE[l.face] ?? custom}, ${CARVE[l.carve]}, ${SHAPE[l.shape]}, ${BORDER[l.border]}${DIVIDE[l.divide]}`;
}
