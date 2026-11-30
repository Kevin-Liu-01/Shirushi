import { defineConfig } from "vite";

// One static page. The seals are drawn in a module worker on CanvasKit; the medians, faces
// and fonts are served from public/.
export default defineConfig({
  worker: { format: "es" },
  build: { target: "es2022", assetsInlineLimit: 0 },
  optimizeDeps: { include: ["canvaskit-wasm"] },
});
