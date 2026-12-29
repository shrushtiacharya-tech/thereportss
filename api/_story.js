// The Reports — shared story lookup for share-preview endpoints
// (api/article.js injects Open Graph tags, api/og-image.js draws the
// headline graphic). Crawlers (WhatsApp/Facebook/X) do not run the
// page JavaScript, so the article's own headline/photo must be put
// into the HTML on the server for share previews to show them.
//
// Photo policy (editor, 2026-12-25): her own admin upload (Supabase
// (Wikimedia Commons/Openverse) she approved in admin counts as the
// article image. Other asset/stock/agency URLs never appear.

import { loadSnapshot, snapshotSelect } from "./_snapshot.js";

const ENV = typeof process !== "undefined" && process.env ? process.env : {};
export const SUPABASE_URL = (ENV.SUPABASE_URL ||
  "https://avmyhdzoemnpnmrrtfov.supabase.co").replace(/\/$/, "");
export const PUBLISHABLE_KEY = (ENV.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_0TCyluwNGkS0eiI5ChWIQA_xMZSaV2S").trim();

export const SITE = "https://www.thereports.co.in";

export function editorPhoto(url, caption) {
  const u = String(url || "").trim();
  if (/^https:\/\/[^\s"']+\/storage\/v1\/object\/public\/story-images\//i.test(u)) return u;
  return "";
}

async function fetchDbStory(slug) {
  const q = SUPABASE_URL + "/rest/v1/stories?select=" +
    "slug,headline,summary,body,sources,tags,category,author,image_url,image_caption," +
    "meta_title,meta_description,published_at,updated_at" +
    "&slug=eq." + encodeURIComponent(slug) + "&limit=1";
  const r = await fetch(q, {
    headers: {
      apikey: PUBLISHABLE_KEY,
      Authorization: "Bearer " + PUBLISHABLE_KEY,
    },
  });
  if (!r.ok) return null;
  const rows = await r.json().catch(() => []);
  const s = Array.isArray(rows) ? rows[0] : null;
  if (!s || !s.headline) return null;
  return {
    slug: s.slug,
    headline: s.headline,
    summary: s.meta_description || s.summary || "",
    summaryRaw: s.summary || "",
    body: s.body || [],
    sources: s.sources || [],
    tags: Array.isArray(s.tags) ? s.tags : [],
    category: s.category || "",
    author: s.author || "The Reports Desk",
    image: editorPhoto(s.image_url, s.image_caption),
    imageCaption: s.image_caption || "",
    publishedAt: s.published_at || "",
    updatedAt: s.updated_at || s.published_at || "",
  };
}

/* A few published stories live only in the static bundle
   (assets/js/data.js). Find the story object by id/slug and read its
   headline/summary/category out of the bundle text. */
async function fetchStaticStory(slug) {
  const r = await fetch(SITE + "/assets/js/data.js");
  if (!r.ok) return null;
  const text = await r.text();
  const needle = '"' + slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"';
  let idx = text.indexOf('"id": ' + needle);
  if (idx < 0) idx = text.indexOf('"slug": ' + needle);
  if (idx < 0) return null;
  const slice = text.slice(idx, idx + 60000);
  const field = (name) => {
    const m = slice.match(new RegExp('"' + name + '":\\s*("(?:[^"\\\\]|\\\\.)*")'));
    if (!m) return "";
    try { return JSON.parse(m[1]); } catch { return ""; }
  };
  const headline = field("headline");
  if (!headline) return null;
  let body = [];
  const bodyAt = slice.indexOf('"body":');
  if (bodyAt >= 0) {
    const start = slice.indexOf("[", bodyAt);
    if (start >= 0) {
      let depth = 0, inStr = false, escNext = false;
      for (let i = start; i < slice.length; i++) {
        const c = slice[i];
        if (escNext) { escNext = false; continue; }
        if (c === "\\") { escNext = true; continue; }
        if (c === '"') inStr = !inStr;
        if (inStr) continue;
        if (c === "[") depth++;
        if (c === "]" && --depth === 0) {
          try { body = JSON.parse(slice.slice(start, i + 1)); } catch { body = []; }
          break;
        }
      }
    }
  }
  return {
    slug,
    headline,
    summary: field("summary"),
    summaryRaw: field("summary"),
    body,
    sources: [],
    tags: [],
    category: field("category"),
    author: field("author") || "The Reports Desk",
    image: "", // static stories carry no editor-uploaded photo
    imageCaption: "",
    publishedAt: field("publishedAt"),
    updatedAt: field("updatedAt") || field("publishedAt"),
  };
}

/* Slim lookup for the image proxy: slug/headline/photo only, never the
   article body (egress fix 2026-12-28). */
export async function fetchStoryImage(slug) {
  if (!slug || slug.length > 200) return null;
  try {
    const q = SUPABASE_URL + "/rest/v1/stories?select=slug,headline,image_url" +
      "&slug=eq." + encodeURIComponent(slug) + "&limit=1";
    const r = await fetch(q, {
      headers: { apikey: PUBLISHABLE_KEY, Authorization: "Bearer " + PUBLISHABLE_KEY },
    });
    if (r.ok) {
      const rows = await r.json().catch(() => []);
      const s = Array.isArray(rows) ? rows[0] : null;
      if (s) return { slug: s.slug, headline: s.headline, image: editorPhoto(s.image_url) };
    }
  } catch { /* fall through to snapshot */ }
  const snap = snapshotSelect(await loadSnapshot(SITE), { slug })[0];
  return snap ? { slug: snap.slug, headline: snap.headline, image: editorPhoto(snap.image_url) } : null;
}

function mapSnapshotStory(s) {
  return {
    slug: s.slug,
    headline: s.headline,
    summary: s.meta_description || s.summary || "",
    summaryRaw: s.summary || "",
    body: s.body || [],
    sources: s.sources || [],
    tags: Array.isArray(s.tags) ? s.tags : [],
    category: s.category || "",
    author: s.author || "The Reports Desk",
    image: editorPhoto(s.image_url, s.image_caption),
    imageCaption: s.image_caption || "",
    publishedAt: s.published_at || "",
    updatedAt: s.updated_at || s.published_at || "",
  };
}

export async function fetchStory(slug) {
  if (!slug || slug.length > 200) return null;
  try {
    const db = await fetchDbStory(slug).catch(() => null);
    if (db) return db;
    const snap = snapshotSelect(await loadSnapshot(SITE), { slug })[0];
    if (snap) return mapSnapshotStory(snap);
    return await fetchStaticStory(slug);
  } catch {
    return null;
  }
}

export function topicSlug(tag) {
  return String(tag || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, 80);
}
/* Topic hub stories: match a tag slug against recent published tags. */
function topicFromRows(rows, slug, limit) {
  let tag = "";
  const stories = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const tags = Array.isArray(row.tags) ? row.tags : [];
    const hit = tags.find((t) => topicSlug(t) === slug);
    if (!hit || !row.slug || !row.headline) continue;
    if (!tag) tag = String(hit);
    stories.push({ slug: row.slug, headline: row.headline, summary: row.summary || "",
      summaryRaw: row.summary || "", category: row.category || "",
      author: row.author || "The Reports Desk", tags,
      image: editorPhoto(row.image_url, row.image_caption),
      imageCaption: row.image_caption || "",
      publishedAt: row.published_at || "", updatedAt: row.updated_at || row.published_at || "" });
    if (stories.length >= limit) break;
  }
  return { tag, stories };
}

export async function fetchTopicStories(slug, limit = 24) {
  try {
    const q = SUPABASE_URL + "/rest/v1/stories?select=" +
      "slug,headline,summary,category,author,tags,image_url,image_caption,published_at,updated_at" +
      "&order=published_at.desc&limit=300";
    const r = await fetch(q, { headers: { apikey: PUBLISHABLE_KEY, Authorization: "Bearer " + PUBLISHABLE_KEY } });
    if (r.ok) {
      const out = topicFromRows(await r.json().catch(() => []), slug, limit);
      if (out.stories.length) return out;
    }
  } catch { /* fall through to snapshot */ }
  return topicFromRows(await loadSnapshot(SITE), slug, limit);
}

/* Latest published stories for server-rendered homepage/section/
   related link blocks. Optional category filter and slug exclusion. */
function mapLatestRow(s) {
  return {
    slug: s.slug,
    headline: s.headline,
    summary: s.summary || "",
    summaryRaw: s.summary || "",
    category: s.category || "",
    author: s.author || "The Reports Desk",
    image: editorPhoto(s.image_url, s.image_caption),
    imageCaption: s.image_caption || "",
    publishedAt: s.published_at || "",
    updatedAt: s.updated_at || s.published_at || "",
  };
}

export async function fetchLatestStories({ limit = 12, category = "", excludeSlug = "" } = {}) {
  try {
    let q = SUPABASE_URL + "/rest/v1/stories?select=" +
      "slug,headline,summary,category,author,image_url,image_caption,published_at,updated_at" +
      "&order=published_at.desc&limit=" + Math.min(50, limit + (excludeSlug ? 4 : 0));
    if (category) q += "&category=eq." + encodeURIComponent(category);
    const r = await fetch(q, {
      headers: { apikey: PUBLISHABLE_KEY, Authorization: "Bearer " + PUBLISHABLE_KEY },
    });
    if (r.ok) {
      const rows = await r.json().catch(() => []);
      const out = (Array.isArray(rows) ? rows : [])
        .filter((s) => s && s.slug && s.headline && s.slug !== excludeSlug)
        .slice(0, limit).map(mapLatestRow);
      if (out.length) return out;
    }
  } catch { /* fall through to snapshot */ }
  return snapshotSelect(await loadSnapshot(SITE), { category })
    .filter((s) => s.slug !== excludeSlug)
    .slice(0, limit).map(mapLatestRow);
}
