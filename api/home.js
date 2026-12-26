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
    /* One light list query (no bodies) also fills Top Stories and
       every section block below, so the raw homepage links into
       each section's stories, not only the newest nine. The page
       is CDN-cached 5 min, so this is not a per-visitor query. */
    fetchLatestStories({ limit: 50 }),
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
    /* Mirror site.js take() order: fresh 4 + lead/secondary 5 are
       used, Top Stories takes the next 5, then each section block
       takes its next 4 — real <a href="/news/..."> links in the
       raw HTML for every section, replaced identically by JS. */
    const used = new Set(latest.slice(0, 9).map((s) => s.slug));
    const take = (list, count) => {
      const out = [];
      for (const s of list) {
        if (out.length >= count) break;
        if (used.has(s.slug)) continue;
        used.add(s.slug);
        out.push(s);
      }
      return out;
    };
    const top = take(latest, 5);
    if (top.length) {
      html = html.replace(
        '<ol class="most-read" id="most-read"></ol>',
        '<ol class="most-read" id="most-read">' + top.map((s) =>
          '<li><div><a href="' + articleUrl(s.slug) + '">' + esc(s.headline) + "</a>" +
          (s.publishedAt
            ? '<p class="timestamp"><time datetime="' + esc(s.publishedAt) + '">' +
              esc(fmtIst(s.publishedAt)) + "</time></p>"
            : "") + "</div></li>").join("") + "</ol>");
    }
    const SECTIONS = ["India", "Madhya Pradesh", "Politics", "World",
      "Business", "Technology", "Sports", "Entertainment", "Opinion"];
    for (const section of SECTIONS) {
      const id = "section-" + section.toLowerCase().replace(/\s+/g, "-");
      const inSection = take(latest.filter((s) => s.category === section), 4);
      if (inSection.length) {
        html = html.replace(
          '<section class="section-block" id="' + id + '-block" hidden>',
          '<section class="section-block" id="' + id + '-block">');
        html = html.replace(
          '<div class="cards" id="' + id + '"></div>',
          '<div class="cards" id="' + id + '">' + renderCards(inSection) + "</div>");
      } else {
        /* No story for this section in the SSR list: hide the empty
           heading for crawlers; site.js unhides it if its wider
           client list finds stories. */
        html = html.replace(
          '<section class="section-block" id="' + id + '-block">',
          '<section class="section-block" id="' + id + '-block" hidden>');
      }
    }
  }
  sendHtml(res, 200, html, "public, s-maxage=300, stale-while-revalidate=86400");
}
