// Node's side of the drawing: CanvasKit, the faces and the medians read from public/.

import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import CanvasKitInit from "canvaskit-wasm";
import type { CanvasKit } from "canvaskit-wasm";
import { setCK } from "../src/byeonhwa/ck.js";
import type { Faces } from "../src/seal/draw.js";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));

export async function boot(): Promise<{ ck: CanvasKit; faces: Faces; fetcher: (url: string) => Promise<ArrayBuffer | null> }> {
  // named here so a function bundle traces the wasm along with the script that loads it
  const wasm = createRequire(import.meta.url).resolve("canvaskit-wasm/bin/canvaskit.wasm");
  const ck = await CanvasKitInit({ locateFile: () => wasm });
  setCK(ck);
  const faces = JSON.parse(await readFile(`${ROOT}public/faces.json`, "utf8")) as Faces;
  const fetcher = async (url: string) => {
    try {
      const b = await readFile(`${ROOT}public/${url}`);
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    } catch {
      return null;
    }
  };
  return { ck, faces, fetcher };
}
