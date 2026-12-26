// The Reports — dynamic sitemaps.
//
// The static sitemap.xml / news-sitemap.xml in the repo were frozen
// at the 19 Dec 2026 launch stories, so none of the hundreds of
// stories published since (Supabase `stories` table) were ever
// listed for Google and headline searches could not surface them.
// vercel.json now rewrites /sitemap.xml and /news-sitemap.xml to
// serverless functions (api/sitemap.js, api/news-sitemap.js) that
// build the XML from the live published-stories table on every
// request, so publishing a story is the only step needed for it to
// appear. scripts/build.mjs no longer copies the static XML files
// into dist/, otherwise Vercel would serve those before rewrites.
//
// If the database read fails, the sitemap still returns the static
// pages (homepage, sections, guides) with HTTP 200 — a sitemap must
// never 500, or Google may drop the whole list.

import { SITE, SUPABASE_URL, PUBLISHABLE_KEY } from "./_story.js";

export const SECTIONS = [
  "India",
  "Madhya Pradesh",
  "Politics",
  "World",
  "Business",
  "Technology",
  "Sports",
  "Entertainment",
  "Opinion",
];

// Opinion buying guides live in the static bundle, not Supabase.
export const GUIDE_SLUGS = [
  "best-phones-under-20000-india",
  "best-laptops-under-50000-india",
  "best-camera-phones-under-30000-india",
  "best-earbuds-under-2000-india",
  "best-smartwatches-under-5000-india",
];

const STATIC_PAGES = [
  { path: "/", priority: "1.0", changefreq: "hourly" },
  { path: "/about.html", priority: "0.5", changefreq: "monthly" },
  { path: "/contact.html", priority: "0.5", changefreq: "monthly" },
  { path: "/corrections.html", priority: "0.5", changefreq: "monthly" },
  { path: "/privacy.html", priority: "0.5", changefreq: "monthly" },
  { path: "/editorial-policy.html", priority: "0.5", changefreq: "monthly" },
  { path: "/author.html", priority: "0.5", changefreq: "monthly" },
];

export const MAX_SITEMAP_STORIES = 5000;
export const MAX_NEWS_STORIES = 1000;
export const NEWS_WINDOW_MS = 48 * 60 * 60 * 1000;

export function escapeXml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function articleUrl(slug) {
  return SITE + "/news/" + encodeURIComponent(slug);
}

// ISO timestamp in IST (+05:30), e.g. 2026-12-24T20:11:02+05:30.
export function formatIst(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const ist = new Date(d.getTime() + (5 * 60 + 30) * 60 * 1000);
  return ist.toISOString().replace(/\.\d{3}Z$/, "+05:30");
}

function validDate(value) {
  const d = new Date(value || "");
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function fetchPublishedStories({ since = null, cap = MAX_SITEMAP_STORIES } = {}) {
  const stories = [];
  const pageSize = 1000;
  for (let offset = 0; offset < cap; offset += pageSize) {
    const params = new URLSearchParams({
      select: "slug,headline,published_at,updated_at,image_url",
      order: "published_at.desc",
      limit: String(Math.min(pageSize, cap - offset)),
      offset: String(offset),
    });
    if (since) params.set("published_at", "gte." + since.toISOString());
    const r = await fetch(SUPABASE_URL + "/rest/v1/stories?" + params, {
      headers: {
        apikey: PUBLISHABLE_KEY,
        Authorization: "Bearer " + PUBLISHABLE_KEY,
      },
    });
    if (!r.ok) throw new Error("stories read failed: " + r.status);
    const rows = await r.json();
    if (!Array.isArray(rows) || rows.length === 0) break;
    for (const row of rows) {
      if (row && row.slug && row.headline) stories.push(row);
    }
    if (rows.length < pageSize) break;
  }
  return stories;
}

/* Photo link carries the headline (editor, 2026-12-26) so Google
   Images ties the photo to the headline; caption = headline too.
   Only the editor's own uploads (story-images) are listed. */
export function headlineSlug(headline) {
  return String(headline || "story-photo").toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 100).replace(/-+$/g, "") || "story-photo";
}
export function storyImage(story) {
  const url = String((story && story.image_url) || "").trim();
  if (!/^https:\/\/[^\s"']+\/storage\/v1\/object\/public\/story-images\//i.test(url)) return null;
  return {
    loc: SITE + "/images/" + headlineSlug(story.headline) + "--" + story.slug + ".webp?w=1200",
    caption: String(story.headline || "").trim(),
  };
}

export function buildSitemapXml(stories = [], now = new Date()) {
  const seen = new Set();
  const entries = [];
  const newest = stories
    .map((s) => validDate(s.updated_at || s.published_at))
    .filter(Boolean)
    .sort((a, b) => b - a)[0];
  const siteLastmod = formatIst(newest || now);

  const add = (loc, lastmod, changefreq, priority, image, news) => {
    if (seen.has(loc)) return;
    seen.add(loc);
    entries.push(
      "  <url>\n" +
      "    <loc>" + escapeXml(loc) + "</loc>\n" +
      (lastmod ? "    <lastmod>" + escapeXml(lastmod) + "</lastmod>\n" : "") +
      (changefreq ? "    <changefreq>" + changefreq + "</changefreq>\n" : "") +
      (priority ? "    <priority>" + priority + "</priority>\n" : "") +
      (image ? "    <image:image>\n      <image:loc>" + escapeXml(image.loc) + "</image:loc>\n" +
        "      <image:caption>" + escapeXml(image.caption) + "</image:caption>\n    </image:image>\n" : "") +
      (news ? "    <news:news>\n      <news:publication>\n" +
        "        <news:name>The Reports</news:name>\n" +
        "        <news:language>en</news:language>\n" +
        "      </news:publication>\n" +
        "      <news:publication_date>" + escapeXml(news.date) + "</news:publication_date>\n" +
        "      <news:title>" + escapeXml(news.title) + "</news:title>\n    </news:news>\n" : "") +
      "  </url>"
    );
  };

  for (const page of STATIC_PAGES) {
    add(SITE + page.path, page.path === "/" ? siteLastmod : "", page.changefreq, page.priority);
  }
  for (const section of SECTIONS) {
    add(
      SITE + "/section/" + section.toLowerCase().replace(/\s+/g, "-"),
      siteLastmod,
      "hourly",
      "0.8"
    );
  }
  for (const slug of GUIDE_SLUGS) {
    add(articleUrl(slug), "", "weekly", "0.7");
  }
  /* One merged sitemap (editor, 2026-12-26): every story, with
     Google News tags inline for stories from the last 48 hours, so
     there is a single sitemap.xml to submit and read. */
  const newsCutoff = now.getTime() - NEWS_WINDOW_MS;
  for (const story of stories.slice(0, MAX_SITEMAP_STORIES)) {
    const modified = validDate(story.updated_at || story.published_at);
    const published = validDate(story.published_at);
    const news = published && published.getTime() >= newsCutoff &&
      published.getTime() <= now.getTime()
      ? { date: formatIst(published), title: story.headline } : null;
    add(articleUrl(story.slug), modified ? formatIst(modified) : "", "daily", "0.8",
      storyImage(story), news);
  }

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
    '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"\n' +
    '        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' +
    entries.join("\n") +
    "\n</urlset>\n"
  );
}

export function buildNewsSitemapXml(stories = [], now = new Date()) {
  const cutoff = now.getTime() - NEWS_WINDOW_MS;
  const fresh = stories
    .map((s) => ({ story: s, published: validDate(s.published_at) }))
    .filter(({ published }) =>
      published && published.getTime() >= cutoff && published.getTime() <= now.getTime())
    .sort((a, b) => b.published - a.published)
    .slice(0, MAX_NEWS_STORIES);

  const entries = fresh.map(({ story, published }) =>
    "  <url>\n" +
    "    <loc>" + escapeXml(articleUrl(story.slug)) + "</loc>\n" +
    "    <news:news>\n" +
    "      <news:publication>\n" +
    "        <news:name>The Reports</news:name>\n" +
    "        <news:language>en</news:language>\n" +
    "      </news:publication>\n" +
    "      <news:publication_date>" + formatIst(published) + "</news:publication_date>\n" +
    "      <news:title>" + escapeXml(story.headline) + "</news:title>\n" +
    "    </news:news>\n" +
    "  </url>"
  );

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
    '        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' +
    (entries.length ? entries.join("\n") + "\n" : "") +
    "</urlset>\n"
  );
}

export async function serveSitemap(kind, res) {
  const now = new Date();
  let stories = [];
  try {
    stories = await fetchPublishedStories();
  } catch {
    stories = []; // fall back to static pages; never 500 a sitemap
  }
  const xml = buildSitemapXml(stories, now);
  res.writeHead(200, {
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": "public, s-maxage=900, stale-while-revalidate=86400",
  });
  res.end(xml);
}
