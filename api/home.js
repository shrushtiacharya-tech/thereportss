// The Reports — homepage with server-rendered latest-news links.
// Cards used to render only in page JavaScript, so Google's crawl
// of / found zero article links. This injects the latest stories
// into the raw HTML; site.js replaces them with its live render.

import { fetchLatestStories, SITE } from "./_story.js";
import { renderCards, fetchShell, sendHtml } from "./_ssr.js";

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  const [shell, latest] = await Promise.all([
    fetchShell(SITE, "home-shell.html"),
    fetchLatestStories({ limit: 12 }),
  ]);
  if (!shell) {
    res.writeHead(302, { Location: "/home-shell.html" });
    res.end();
    return;
  }
  let html = shell;
  if (latest.length) {
    html = html.replace(
      '<section class="section-block" id="published-section" hidden>',
      '<section class="section-block" id="published-section">');
    html = html.replace(
      '<div class="cards" id="published-cards"></div>',
      '<div class="cards" id="published-cards">' + renderCards(latest) + "</div>");
  }
  sendHtml(res, 200, html, "public, s-maxage=300, stale-while-revalidate=86400");
}
