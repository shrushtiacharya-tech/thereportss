// The Reports — section page with per-section title/canonical and
// server-rendered story links. Every section used to serve the same
// generic title and a canonical stripped of ?section=, telling
// Google all nine sections were one page with no article links.

import { fetchLatestStories, fetchTopicStories, SITE } from "./_story.js";
import { esc, renderCards, setMeta, fetchShell, sendHtml } from "./_ssr.js";

export const config = { maxDuration: 30 };

const SECTIONS = {
  "India": "India Reports",
  "Madhya Pradesh": "MP Reports",
  "Politics": "Political Reports",
  "World": "World Reports",
  "Business": "Business Reports",
  "Technology": "Tech Reports",
  "Sports": "Sports Reports",
  "Entertainment": "Entertainment Reports",
  "Opinion": "Opinion Reports",
};

export default async function handler(req, res) {
  const topicSlug = String((req.query && req.query.topic) || "").trim().toLowerCase();
  if (topicSlug) {
    const [shell, hub] = await Promise.all([
      fetchShell(SITE, "section-shell.html"),
      fetchTopicStories(topicSlug),
    ]);
    if (!shell) { res.writeHead(302, { Location: "/section-shell.html" }); res.end(); return; }
    if (!hub.stories.length) {
      sendHtml(res, 404, "<!DOCTYPE html><html lang=\"en-IN\"><head><meta charset=\"utf-8\"><meta name=\"robots\" content=\"noindex\"><title>Topic not found | The Reports</title></head><body><h1>Topic not found</h1><p><a href=\"/\">The Reports home</a></p></body></html>", "no-store");
      return;
    }
    const name = hub.tag || topicSlug.replace(/-/g, " ");
    const canonical = SITE + "/topic/" + topicSlug;
    const title = name + " — Latest News & Updates | The Reports";
    const description = "Latest " + name + " news, updates and related stories from The Reports.";
    let html = shell;
    html = html.replace(/<title>[^<]*<\/title>/i, "<title>" + esc(title) + "</title>");
    html = html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, "$1" + canonical + "$2");
    html = setMeta(html, "name", "description", description);
    html = setMeta(html, "property", "og:title", title);
    html = setMeta(html, "property", "og:description", description);
    html = setMeta(html, "property", "og:url", canonical);
    html = html.replace('<h1 id="browse-heading">Section</h1>',
      '<h1 id="browse-heading">' + esc(name) + "</h1>");
    html = html.replace('<div class="cards browse-results" id="browse-results"></div>',
      '<div class="cards browse-results" id="browse-results">' + renderCards(hub.stories) + "</div>");
    const ld = { "@context": "https://schema.org", "@type": "CollectionPage",
      name: title, description, url: canonical, inLanguage: "en-IN",
      isPartOf: { "@type": "WebSite", name: "The Reports", url: SITE + "/" },
      mainEntity: { "@type": "ItemList", itemListElement: hub.stories.slice(0, 24).map((st, i) => ({
        "@type": "ListItem", position: i + 1, url: SITE + "/news/" + encodeURIComponent(st.slug),
        name: st.headline })) } };
    html = html.replace("</head>", '<script type="application/ld+json">' +
      JSON.stringify(ld).replace(/</g, "\\u003c") + "</script>\n</head>");
    sendHtml(res, 200, html, "public, s-maxage=60, stale-while-revalidate=60");
    return;
  }
  const slugMap = {"india":"India","madhya-pradesh":"Madhya Pradesh","politics":"Politics","world":"World","business":"Business","technology":"Technology","tech":"Technology","sports":"Sports","entertainment":"Entertainment","opinion":"Opinion"};
  const rawSection = String((req.query && req.query.section) || "").trim();
  /* Legacy /section.html?section=World redirects here with the
     query preserved; canonical section names (capitalised) only
     arrive that way, clean rewrites pass the lowercase slug. */
  let urlSections = [];
  try { urlSections = new URL(req.url || "", SITE).searchParams.getAll("section"); } catch { /* ignore */ }
  const legacySection = [].concat((req.query && req.query.section) || [], urlSections)
    .map(String).find((v) => SECTIONS[v.trim()]) ||
    ((req.query && req.query.from === "legacy") ? slugMap[rawSection.toLowerCase().split(",")[0]] : "");
  if (legacySection) {
    res.writeHead(301, { Location: "/section/" +
      legacySection.trim().toLowerCase().replace(/\s+/g, "-") });
    res.end(); return;
  }
  const sectionEarly = slugMap[rawSection.toLowerCase().split(",")[0]] || rawSection;
  const [shell, earlyStories] = await Promise.all([
    fetchShell(SITE, "section-shell.html"),
    SECTIONS[sectionEarly] ? fetchLatestStories({ limit: 12, category: sectionEarly }) : Promise.resolve([]),
  ]);
  if (!shell) {
    res.writeHead(302, { Location: "/section-shell.html" });
    res.end();
    return;
  }
  const section = sectionEarly;
  const brand = SECTIONS[section];
  if (!brand) { sendHtml(res, 404, "<!DOCTYPE html><html lang=\"en-IN\"><head><meta charset=\"utf-8\"><meta name=\"robots\" content=\"noindex\"><title>Section not found | The Reports</title></head><body><h1>Section not found</h1><p><a href=\"/\">The Reports home</a></p></body></html>", "no-store"); return; }
  let html = shell;
  if (brand) {
    const canonical = SITE + "/section/" + section.toLowerCase().replace(/\s+/g, "-");
    /* MP is the hyper-local sub-brand: name its main cities in the
       title/meta so Indore/Bhopal/Gwalior searches can match it. */
    const title = section === "Madhya Pradesh"
      ? "MP Reports — Latest Madhya Pradesh, Indore, Bhopal & Gwalior News | The Reports"
      : brand + " — Latest " + section + " News | The Reports";
    const description = section === "Madhya Pradesh"
      ? "Latest Madhya Pradesh news from The Reports — Indore, Bhopal, Gwalior, Jabalpur and Ujjain updates through the day."
      : "Latest " + section + " news from The Reports, updated through the day.";
    html = html.replace(/<title>[^<]*<\/title>/i, "<title>" + esc(title) + "</title>");
    html = html.replace(
      /(<link\s+rel="canonical"\s+href=")[^"]*(")/i, "$1" + canonical + "$2");
    html = setMeta(html, "name", "description", description);
    html = setMeta(html, "property", "og:title", title);
    html = setMeta(html, "property", "og:description", description);
    html = setMeta(html, "property", "og:url", canonical);
    html = setMeta(html, "name", "twitter:title", title);
    html = setMeta(html, "name", "twitter:description", description);
    html = html.replace('href="https://www.thereports.co.in/rss.xml"',
      'href="https://www.thereports.co.in/section/' +
      section.toLowerCase().replace(/\s+/g, "-") + '/rss.xml"');
    html = html.replace(
      '<h1 id="browse-heading">Section</h1>',
      '<h1 id="browse-heading">' + esc(brand) + "</h1>");
    const stories = earlyStories;
    if (stories.length) {
      html = html.replace(
        '<div class="cards browse-results" id="browse-results"></div>',
        '<div class="cards browse-results" id="browse-results">' +
        renderCards(stories) + "</div>");
    }
  }
  sendHtml(res, 200, html, "public, s-maxage=60, stale-while-revalidate=60");
}
