// The Reports — homepage with server-rendered latest-news links.
// Cards used to render only in page JavaScript, so Google's crawl
// of / found zero article links. This injects the latest stories
// into the raw HTML; site.js replaces them with its live render.

import { fetchLatestStories, SITE } from "./_story.js";
import { renderCards, fetchShell, sendHtml, esc, photoFigure, articleUrl, fmtIst } from "./_ssr.js";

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
  const istDate = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  html = html.replace('<span id="today-line">New Delhi</span>', '<span id="today-line">' + istDate + " | New Delhi</span>");
  if (latest.length) {
    /* Match site.js render order (fresh 4, then lead + secondary) so
       the first paint already shows the latest lead story instead of
       the frozen static bundle, and the client re-render does not
       shuffle the front page. */
    const fresh = latest.slice(0, 4);
    const lead = latest[4] || latest[0];
    const secondary = latest.slice(5, 9);
    html = html.replace(
      '<section class="section-block" id="published-section" hidden>',
      '<section class="section-block" id="published-section">');
    html = html.replace(
      '<div class="cards" id="published-cards"></div>',
      '<div class="cards" id="published-cards">' + renderCards(fresh) + "</div>");
    html = html.replace(
      '<div class="items" id="ticker-items"></div>',
      '<div class="items" id="ticker-items">' + latest.slice(0, 6).map((s) =>
        '<a href="' + articleUrl(s.slug) + '">' + esc(s.headline) + "</a>").join("") + "</div>");
    html = html.replace(
      '<div class="col lead" id="lead-story"></div>',
      '<div class="col lead" id="lead-story">' + photoFigure(lead, "lead-photo", true) +
      '<p class="eyebrow">' + esc(lead.category || "News") + "</p>" +
      '<h2><a href="' + articleUrl(lead.slug) + '">' + esc(lead.headline) + "</a></h2>" +
      '<p class="standfirst">' + esc(lead.summary || "") + "</p>" +
      '<p class="byline">' + esc(lead.author || "The Reports Desk") + "</p>" +
      (lead.publishedAt ? '<p class="timestamp"><time datetime="' + esc(lead.publishedAt) + '">' +
        esc(fmtIst(lead.publishedAt)) + "</time></p>" : "") + "</div>");
    if (secondary.length) {
      html = html.replace(
        '<div class="col" id="secondary-stories"></div>',
        '<div class="col" id="secondary-stories">' + renderCards(secondary) + "</div>");
    }
  }
  sendHtml(res, 200, html, "public, s-maxage=300, stale-while-revalidate=86400");
}
