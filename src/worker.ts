/// <reference lib="webworker" />
// Draws seals off the main thread: CanvasKit, Byeonhwa's port of each character, the stone.

import CanvasKitInit from "canvaskit-wasm";
import wasm from "canvaskit-wasm/bin/canvaskit.wasm?url";
import { setCK } from "./byeonhwa/ck.js";
import { drawSeal, type Faces, type Request } from "./seal/draw.js";

const base = new URL("./", self.location.origin + import.meta.env.BASE_URL).href;
const get = async (url: string) => {
  const r = await fetch(new URL(url, base));
  return r.ok ? r.arrayBuffer() : null;
};

let faces: Faces = {};
const ready = (async () => {
  const [ck, f] = await Promise.all([CanvasKitInit({ locateFile: () => wasm }), fetch(new URL("faces.json", base)).then((r) => r.json())]);
  setCK(ck);
  faces = f;
})();

self.onmessage = async (e: MessageEvent) => {
  const msg = e.data;
  try {
    await ready;
    if (msg.type === "warm") return;
    if (msg.type === "seal") {
      const req = msg.req as Request;
      postMessage({ type: "seal", id: msg.id, ...(await drawSeal(req, faces, "", get)) });
    } else if (msg.type === "font") {
      const [{ measureFont }, source] = await Promise.all([import("./custom.js"), fetch(new URL("source.json", base)).then((r) => r.json())]);
      const { family, style, latin } = measureFont(new Uint8Array(msg.bytes), msg.name, source);
      faces.custom = { name: family, weights: { "400": style }, latin };
      postMessage({ type: "font", family });
    }
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    postMessage({ type: msg.type === "font" ? "font-error" : "error", error });
  }
};
