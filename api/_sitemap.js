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
import { loadSnapshot, snapshotSelect } from "./_snapshot.js";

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

export async function fetchPublishedStories({ since = null, cap = MAX_SITEMAP_STORIES,
  fields = "slug,headline,category,tags,published_at,updated_at,image_url" } = {}) {
  try {
    const stories = await fetchPublishedStoriesDb({ since, cap, fields });
    if (stories.length) return stories;
  } catch { /* fall through to snapshot */ }
  return snapshotSelect(await loadSnapshot(SITE), { since, limit: cap });
}

async function fetchPublishedStoriesDb({ since = null, cap = MAX_SITEMAP_STORIES,
  fields = "slug,headline,category,tags,published_at,updated_at,image_url" } = {}) {
  const stories = [];
  const pageSize = 1000;
  for (let offset = 0; offset < cap; offset += pageSize) {
    const params = new URLSearchParams({
      select: fields,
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
  const topics = new Map();
  for (const story of stories) {
    for (const t of Array.isArray(story.tags) ? story.tags : []) {
      const slug = String(t).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
      if (!slug) continue;
      const cur = topics.get(slug) || { count: 0, lastmod: "" };
      cur.count++;
      const m = validDate(story.updated_at || story.published_at);
      if (m && (!cur.lastmod || m > new Date(cur.lastmod))) cur.lastmod = formatIst(m);
      topics.set(slug, cur);
    }
  }
  for (const [slug, info] of [...topics.entries()].filter(([, v]) => v.count >= 2).sort((a, b) => b[1].count - a[1].count).slice(0, 100)) {
    add(SITE + "/topic/" + slug, info.lastmod, "daily", "0.6");
  }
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
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    "CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  });
  res.end(xml);
}

/* RSS 2.0 feeds (main + per-section), folded into the sitemap
   function to stay under the free-plan function limit. */
export function buildRssXml(stories = [], { title, link, description } = {}, now = new Date()) {
  const items = stories.filter((s) => s && s.slug && s.headline).slice(0, 50).map((s) => {
    const url = articleUrl(s.slug);
    const pub = validDate(s.published_at);
    const img = storyImage(s);
    return "    <item>\n" +
      "      <title>" + escapeXml(s.headline) + "</title>\n" +
      "      <link>" + escapeXml(url) + "</link>\n" +
      '      <guid isPermaLink="true">' + escapeXml(url) + "</guid>\n" +
      (pub ? "      <pubDate>" + pub.toUTCString() + "</pubDate>\n" : "") +
      (s.author ? "      <dc:creator>" + escapeXml(s.author) + "</dc:creator>\n" : "") +
      (s.category ? "      <category>" + escapeXml(s.category) + "</category>\n" : "") +
      "      <description>" + escapeXml(String(s.summary || "").slice(0, 500)) + "</description>\n" +
      (img ? '      <media:content url="' + escapeXml(img.loc) + '" medium="image"/>\n' : "") +
      "    </item>";
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" ' +
    'xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">\n' +
    "  <channel>\n" +
    "    <title>" + escapeXml(title || "The Reports — Latest News") + "</title>\n" +
    "    <link>" + escapeXml(link || SITE + "/") + "</link>\n" +
    "    <description>" + escapeXml(description || "Latest news from The Reports.") + "</description>\n" +
    "    <language>en-IN</language>\n" +
    "    <lastBuildDate>" + now.toUTCString() + "</lastBuildDate>\n" +
    items.join("\n") + (items.length ? "\n" : "") +
    "  </channel>\n</rss>\n";
}
export async function serveFeed(res, sectionSlug = "") {
  const section = SECTIONS.find((x) => x.toLowerCase().replace(/\s+/g, "-") === sectionSlug) || "";
  let stories = [];
  try { stories = await fetchPublishedStories({ cap: section ? 200 : 60,
    fields: "slug,headline,summary,category,author,published_at,updated_at,image_url" }); } catch { stories = []; }
  if (section) stories = stories.filter((s) => s.category === section);
  const xml = buildRssXml(stories, section ? {
    title: section + " News | The Reports",
    link: SITE + "/section/" + sectionSlug,
    description: "Latest " + section + " news from The Reports.",
  } : {});
  res.writeHead(200, {
    "Content-Type": "application/rss+xml; charset=utf-8",
    "Cache-Control": "public, s-maxage=900, stale-while-revalidate=86400",
    "CDN-Cache-Control": "public, s-maxage=900, stale-while-revalidate=86400",
    "Last-Modified": new Date().toUTCString(),
  });
  res.end(xml);
}

/* CDN-cached public story JSON (egress fix 2026-12-28): browsers used
   to read Supabase REST directly on every page view (~76KB homepage
   list, uncached). This route serves the same light rows through
   Vercel's CDN (s-maxage=300 + SWR), so Supabase is hit at most once
   per cache window per variant instead of once per visitor/bot. */
const LIGHT_FIELDS = "slug,headline,summary,category,author,image_url,image_caption,published_at,updated_at,tags";
export async function serveStoriesJson(req, res) {
  const q = (req && req.query) || {};
  const slug = String(q.slug || "").trim();
  const category = String(q.category || "").trim();
  const limit = Math.min(80, Math.max(1, parseInt(q.limit || "80", 10) || 80));
  const params = new URLSearchParams({
    select: slug ? LIGHT_FIELDS + ",body,sources,meta_title,meta_description" : LIGHT_FIELDS,
    order: "published_at.desc",
    limit: String(slug ? 1 : limit),
  });
  if (slug) params.set("slug", "eq." + slug);
  if (category && !slug) params.set("category", "eq." + category);
  let rows = [];
  try {
    const r = await fetch(SUPABASE_URL + "/rest/v1/stories?" + params, {
      headers: { apikey: PUBLISHABLE_KEY, Authorization: "Bearer " + PUBLISHABLE_KEY },
    });
    if (r.ok) rows = await r.json();
  } catch { rows = []; }
  if (!Array.isArray(rows) || rows.length === 0) {
    // Supabase restricted/down: serve the static snapshot instead so
    // homepage/section/search/article stay readable.
    const snap = snapshotSelect(await loadSnapshot(SITE),
      { slug, category: slug ? "" : category, limit: slug ? 1 : limit });
    const keep = slug
      ? LIGHT_FIELDS.split(",").concat(["body", "sources", "meta_title", "meta_description"])
      : LIGHT_FIELDS.split(",");
    rows = snap.map((s) => {
      const o = {};
      for (const k of keep) o[k] = s[k] === undefined ? null : s[k];
      return o;
    });
  }
  const cache = "public, max-age=0, must-revalidate, s-maxage=30, stale-while-revalidate=30";
  res.writeHead(200, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": cache,
    "CDN-Cache-Control": cache,
    "Vercel-CDN-Cache-Control": cache,
  });
  res.end(JSON.stringify(Array.isArray(rows) ? rows : []));
}
