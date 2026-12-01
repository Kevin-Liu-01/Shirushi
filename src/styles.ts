// The styles the gallery shows, each a seal shop's choice: the script, the carving, the
// shape, the border and the dividers, and for a Latin name in a Katagami face, its initials or
// the whole name. The last six spell a Latin name in Egyptian hieroglyphs and in cuneiform. The first twelve are seal script squared from
// Byeonhwa's medians; the rest are Katagami faces drawn by Byeonhwa, starting from the
// three Byeonhwa seal studies.

import type { Border, Carve, Divide, Letters, Shape } from "./seal/compose.js";

export interface Look {
  face: string;
  carve: Carve;
  shape: Shape;
  border: Border;
  divide: Divide;
  /** how a Latin name is carved when the face is not seal script */
  letters: Letters;
}

const L = (face: string, carve: Carve, shape: Shape, border: Border, divide: Divide = "none", letters: Letters = "initials"): Look => ({ face, carve, shape, border, divide, letters });

export const LOOKS: Look[] = [
  L("seal", "bai", "square", "none"), // 滿白文: strokes squared to fill the stone
  L("seal", "zhu", "square", "double"), // 細朱文 inside a double rule
  L("seal", "mix", "square", "single"), // 朱白相間
  L("seal", "zhu", "square", "single", "cross"), // 田字格, as Qin seals rule their cells
  L("seal", "bai", "round", "single"),
  L("seal", "zhu", "cut", "thick"),
  L("seal", "bai", "square", "worn"), // 殘破: the border broken in places
  L("seal", "zhu", "diamond", "single"),
  L("seal", "bai", "square", "single", "cross"),
  L("seal", "zhu", "oval", "thick"),
  L("seal", "bai", "cut", "double"),
  L("seal", "zhu", "tall", "single", "rules"),
  L("sans", "bai", "square", "double", "none", "name"), // Byeonhwa's seal A
  L("serif", "zhu", "tall", "double"), // Byeonhwa's seal B
  L("sans", "zhu", "oval", "double"), // Byeonhwa's seal C
  L("serif", "bai", "square", "thick", "none", "name"),
  L("serif", "zhu", "square", "single", "rules", "name"),
  L("serif", "mix", "round", "single"),
  L("round", "bai", "round", "single"),
  L("round", "zhu", "square", "worn", "none", "name"),
  L("text", "zhu", "cut", "double", "none", "name"),
  L("text", "bai", "tall", "single"),
  L("mono", "zhu", "square", "single", "cross", "name"),
  L("seal", "zhu", "natural", "thick"), // 閑章 on a natural-edge stone
  // a Latin name spelled in hieroglyphs, in a cartouche or a square, and in cuneiform, rolled
  // from a cylinder seal or set on a tablet a word a line
  L("hiero", "zhu", "cartouche", "single"),
  L("hiero", "bai", "cartouche", "none"),
  L("hiero", "zhu", "square", "double"),
  L("cunei", "bai", "cylinder", "single"),
  L("cunei", "zhu", "square", "single", "cross"),
  L("cunei", "zhu", "cylinder", "double"),
];

/** The order the gallery shows the styles in, so each row mixes seal script, Katagami, and for a
 * Latin name, hieroglyphs and cuneiform. LOOKS keeps its own order, since a shared address names
 * a style by its place there. */
export const SHOWN = [
  0, 12, 24, 1, 13, 2,
  14, 3, 27, 15, 4, 16,
  5, 25, 17, 6, 18, 28,
  7, 19, 8, 26, 20, 9,
  21, 10, 29, 22, 11, 23,
];
