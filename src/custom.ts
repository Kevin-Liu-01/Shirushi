// A dropped Latin font measured as Byeonhwa's converter measures it, into the Style a seal
// draws with, and its own capitals for Latin initials. Loaded only when someone drops a font,
// since it brings fontkit.

import { Font } from "./byeonhwa/font.js";
import { measure } from "./byeonhwa/measure.js";
import { styleFrom, type CJKWidths, type LatinMeasure, type Style } from "./byeonhwa/render.js";
import type { Latin } from "./seal/draw.js";

export function measureFont(bytes: Uint8Array, fileName: string, source: { measure: LatinMeasure; cjk: CJKWidths }): { family: string; style: Style; latin: Latin } {
  if (bytes.byteLength > 30e6) throw new Error(`${fileName} is ${Math.round(bytes.byteLength / 1e6)} MB. Seals read Latin fonts up to 30 MB.`);
  let font: Font;
  try {
    font = Font.fromBytes(bytes);
  } catch {
    throw new Error(`${fileName} is not a font this can read. It reads .ttf, .otf, .woff and .woff2 files.`);
  }
  if (font.italic) throw new Error(`${font.family} is italic. Drop the upright style of this family.`);
  if (font.symbol || font.latinCount < 20) throw new Error(`${font.family} has no Latin letters to measure.`);
  let m: LatinMeasure;
  try {
    m = measure(font);
  } catch (e) {
    throw new Error(`${font.family} cannot be measured. ${e instanceof Error ? e.message : ""}`.trim());
  }
  const caps: Record<string, string> = {};
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const id = font.glyph(ch);
    if (id !== null) caps[ch] = font.fk.getGlyph(id).path.toSVG();
  }
  const cap = font.fk.capHeight || 0.7 * font.fk.unitsPerEm;
  return { family: font.family, style: styleFrom(m, source.measure, source.cjk), latin: { cap, weights: { "400": caps } } };
}
