// Records the page at phone width: the gallery, a new name, one style large, its choices, a
// press, the paste, and both downloads.
//
//   node tools/record.mjs http://localhost:5182/ ~/Library/Logs/tenkoku/record [latin-font.ttf]
//
// Writes tenkoku-390.webm, tenkoku-390.mp4 (libx264, yuv420p, crf 26, faststart, no audio)
// and the two files the page downloaded. A red dot marks each tap, for the recording only.

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, renameSync } from "node:fs";
import { chromium } from "playwright-core";

const [url = "http://localhost:5182/", out = "record", font] = process.argv.slice(2);
const W = 390, H = 844;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: 1,
  colorScheme: "light",
  hasTouch: false,
  recordVideo: { dir: out, size: { width: W, height: H } },
  acceptDownloads: true,
});
await context.addInitScript(() => {
  addEventListener("pointerdown", (e) => {
    const d = document.createElement("div");
    d.style.cssText = `position:fixed;left:${e.clientX - 14}px;top:${e.clientY - 14}px;width:28px;height:28px;border-radius:50%;background:rgba(204,51,40,.28);pointer-events:none;z-index:9;transition:transform .45s,opacity .45s`;
    document.body.append(d);
    requestAnimationFrame(() => { d.style.transform = "scale(1.8)"; d.style.opacity = "0"; });
    setTimeout(() => d.remove(), 500);
  }, true);
});
const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);
const tap = async (sel) => { await page.locator(sel).first().click(); await wait(900); };
// each new name replaces the selected old one, a character at a time
const type = async (text) => {
  await page.locator("#text").click();
  await page.keyboard.press("Meta+A");
  await wait(250);
  for (const ch of text) { await page.keyboard.insertText(ch); await wait(280); }
  await wait(900);
};

await page.goto(url, { waitUntil: "load" });
await wait(1500);
// the gallery: every style of the name at once
await page.mouse.wheel(0, 520);
await wait(1100);
await page.mouse.wheel(0, -520);
await wait(700);
// a new name redraws every style as it is typed
await type("王羲之");
await tap(".yin");
await wait(600);
await page.mouse.wheel(0, 300);
await wait(900);
// one style, large on paper
await tap('.tile[data-i="2"]');
await wait(500);
await tap('input[name="carve"][value="zhu"]');
await tap('input[name="divide"][value="cross"]');
await tap('input[name="shape"][value="round"]');
await tap('input[name="face"][value="serif"]');
await tap('input[name="face"][value="seal"]');
await tap('input[name="shape"][value="square"]');
await tap('input[name="carve"][value="mix"]');
await tap('input[name="divide"][value="none"]');
await tap(".sheet .seal");
await tap(".sheet .seal");
await tap(".paste");
await tap(".paste");
if (font) {
  // a Latin font of your own: measured on the device, and the seal takes its style
  await page.setInputFiles("#font", font);
  await page.waitForSelector("label.custom");
  await wait(1600);
  await tap('input[name="face"][value="seal"]');
}
for (const kind of ["svg", "png"]) {
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator(`[data-save="${kind}"]`).click()]);
  await dl.saveAs(`${out}/downloaded.${kind}`);
  await wait(800);
}
// the PNG as it downloaded, on a checkerboard: its background is transparent
const png = (await import("node:fs")).readFileSync(`${out}/downloaded.png`).toString("base64");
await page.evaluate((b64) => {
  const d = document.createElement("div");
  d.style.cssText = "position:fixed;inset:0;z-index:8;display:grid;place-items:center;opacity:0;transition:opacity .3s;background:repeating-conic-gradient(#d9d4ca 0 25%,#f3eee4 0 50%) 0 0/18px 18px";
  d.innerHTML = `<img src="data:image/png;base64,${b64}" style="width:300px;height:auto">`;
  document.body.append(d);
  requestAnimationFrame(() => (d.style.opacity = "1"));
}, png);
await wait(2400);
const video = page.video();
await context.close();
await browser.close();
const webm = await video.path();
renameSync(webm, `${out}/tenkoku-390.webm`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${out}/tenkoku-390.webm`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", "-movflags", "+faststart", "-an", `${out}/tenkoku-390.mp4`]);
console.log(readdirSync(out).join("\n"));
