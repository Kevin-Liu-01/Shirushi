import { defineConfig } from "vite";

// One static page. The seals are drawn in a module worker on CanvasKit; the medians, faces
// and fonts are served from public/.

/** The worker's entry and the modules only a dropped font loads. */
const LAZY = ["/src/worker.ts", "/src/custom.ts", "/src/byeonhwa/font.ts", "/src/byeonhwa/measure.ts"];

export default defineConfig({
  worker: {
    format: "es",
    // The drawing code the worker shares with the font chunk it loads on a drop sits in a chunk
    // of its own. Imported from the worker's entry instead, WebKit runs a second copy of the
    // entry, whose CanvasKit was never set, and a dropped font cannot be measured. The font
    // chunk keeps its own modules, so fontkit still loads only on a drop.
    rollupOptions: {
      output: {
        manualChunks: (id) => ((id.includes("/src/") && !LAZY.some((m) => id.endsWith(m))) || id.includes("commonjsHelpers") ? "draw" : undefined),
      },
    },
  },
  build: { target: "es2022", assetsInlineLimit: 0 },
  optimizeDeps: { include: ["canvaskit-wasm"] },
});
