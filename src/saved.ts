// The styles you changed in an open seal, kept on this device so the gallery shows each as you
// left it: its choices as changed and its impression, written as a shared address writes them
// and read back the same way. Reset in the sheet returns a style to the gallery's own.

import { changes, readAddress } from "./share.js";
import { LOOKS, type Look } from "./styles.js";

const KEY = "shirushi:styles";

function load(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}
const saved = load();

/** Style i as you left it, or as the gallery has it when you never changed it. */
export function styleOf(i: number): { look: Look; seed: number } {
  const a = readAddress(new URLSearchParams(typeof saved[i] === "string" ? saved[i] : ""));
  return { look: { ...LOOKS[i], ...a.look }, seed: a.seed ?? i + 1 };
}

/** Keeps style i as changed, or forgets it when it matches the gallery's own again. */
export function keepStyle(i: number, look: Look, seed: number): void {
  const q = changes(i, look, seed).toString();
  if (q) saved[i] = q;
  else delete saved[i];
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // private browsing or full storage: the change still shows until the page is left
  }
}

/** The styles you changed. */
export const keptStyles = (): number[] => Object.keys(saved).map(Number).filter((i) => i >= 0 && i < LOOKS.length);
