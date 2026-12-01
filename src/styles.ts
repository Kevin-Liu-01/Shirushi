// The styles the gallery shows, each a seal shop's choice: the script, the carving, the
// shape, the border and the dividers. The first twelve are seal script squared from
// Byeonhwa's medians; the rest are Katagami faces drawn by Byeonhwa, starting from the
// three Byeonhwa seal studies.

import type { Border, Carve, Divide, Shape } from "./seal/compose.js";

export interface Look {
  face: string;
  carve: Carve;
  shape: Shape;
  border: Border;
  divide: Divide;
}

const L = (face: string, carve: Carve, shape: Shape, border: Border, divide: Divide = "none"): Look => ({ face, carve, shape, border, divide });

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
  L("sans", "bai", "square", "double"), // Byeonhwa's seal A
  L("serif", "zhu", "tall", "double"), // Byeonhwa's seal B
  L("sans", "zhu", "oval", "double"), // Byeonhwa's seal C
  L("serif", "bai", "square", "thick"),
  L("serif", "zhu", "square", "single", "rules"),
  L("serif", "mix", "round", "single"),
  L("round", "bai", "round", "single"),
  L("round", "zhu", "square", "worn"),
  L("text", "zhu", "cut", "double"),
  L("text", "bai", "tall", "single"),
  L("mono", "zhu", "square", "single", "cross"),
  L("seal", "zhu", "natural", "thick"), // 閑章 on a natural-edge stone
];
