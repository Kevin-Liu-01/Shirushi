// Sends a link expander that asks for a shared seal to api/page.ts, whose tags name the seal and
// show its card. Everyone else gets the page. Middleware runs before Vercel serves index.html,
// which a rewrite in vercel.json cannot do.

import { next, rewrite } from "@vercel/functions/middleware";

export const config = { matcher: "/" };

/** The link expanders of Slack, X, iMessage, Facebook, Discord, LinkedIn, Telegram, WhatsApp,
 * Teams, Mastodon, Bluesky and the services that unfurl for others. */
const EXPANDERS = /Slackbot|Twitterbot|facebookexternalhit|Discordbot|LinkedInBot|TelegramBot|WhatsApp|SkypeUriPreview|MicrosoftPreview|Mastodon|Cardyb|Iframely|Embedly|redditbot|Pinterest|vkShare|Applebot|Googlebot|bingbot/;

export default function middleware(request: Request): Response {
  const url = new URL(request.url);
  const shared = url.searchParams.has("t") || url.searchParams.has("v");
  if (!shared || !EXPANDERS.test(request.headers.get("user-agent") ?? "")) return next();
  url.pathname = "/api/page";
  return rewrite(url);
}
