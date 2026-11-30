// The seal the page opens with. tools/still.ts draws it into index.html; main.ts starts from it.

import type { Request } from "./seal/draw";

export const FIRST: Request = { text: "長樂未央", carve: "bai", shape: "square", border: "double", face: "sans", seed: 1 };
