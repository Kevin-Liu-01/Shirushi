// The page a link preview reads for a shared seal: the site's tags, with the seal's own title
// and card. vercel.json sends link expanders here; people get the page itself.

import { preview } from "../src/preview.js";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export function GET(request: Request): Response {
  const url = new URL(request.url);
  const p = preview(url.searchParams);
  const page = p ? `${url.origin}/?${p.query}` : `${url.origin}/`;
  const title = p ? p.title : "Shirushi";
  const description = p ? p.description : "Type a name in hanzi, kana, Hangul or Latin letters and see it carved as a seal in two dozen styles at once. Download SVG or PNG.";
  const image = p ? `${url.origin}/api/card?${p.query}` : `${url.origin}/og.png`;
  const tags: [string, string, string][] = [
    ["property", "og:type", "website"],
    ["property", "og:site_name", "Shirushi"],
    ["property", "og:title", title],
    ["property", "og:description", description],
    ["property", "og:url", page],
    ["property", "og:image", image],
    ["property", "og:image:width", "1200"],
    ["property", "og:image:height", "630"],
    ["property", "og:image:alt", p ? `${p.carved} carved as a seal` : "印泥 carved in seal script"],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:image", image],
    ["name", "description", description],
  ];
  const html =
    `<!doctype html><html><head><meta charset="utf-8"><title>${esc(p ? `${title} · Shirushi` : title)}</title>` +
    tags.map(([k, n, v]) => `<meta ${k}="${n}" content="${esc(v)}">`).join("") +
    `<link rel="icon" href="/favicon.ico" sizes="16x16 32x32"><link rel="canonical" href="${esc(page)}"></head><body><a href="${esc(page)}">${esc(title)}</a></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=86400" } });
}
