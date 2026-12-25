// The Reports — shared story lookup for share-preview endpoints
// (api/article.js injects Open Graph tags, api/og-image.js draws the
// headline graphic). Crawlers (WhatsApp/Facebook/X) do not run the
// page JavaScript, so the article's own headline/photo must be put
// into the HTML on the server for share previews to show them.
//
// Photo policy (editor, 2026-12-25): her own admin upload (Supabase
// Storage "story-images") OR a credited free-licensed headline photo
// (Wikimedia Commons/Openverse) she approved in admin counts as the
// article image. Other asset/stock/agency URLs never appear.

const ENV = typeof process !== "undefined" && process.env ? process.env : {};
export const SUPABASE_URL = (ENV.SUPABASE_URL ||
  "https://avmyhdzoemnpnmrrtfov.supabase.co").replace(/\/$/, "");
export const PUBLISHABLE_KEY = (ENV.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_0TCyluwNGkS0eiI5ChWIQA_xMZSaV2S").trim();

export const SITE = "https://www.thereports.co.in";

export function editorPhoto(url, caption) {
  const u = String(url || "").trim();
  if (/^https:\/\/[^\s"']+\/storage\/v1\/object\/public\/story-images\//i.test(u)) return u;
  const credited = /\/ (Wikimedia Commons|Openverse) \((CC0|Public domain|CC BY|CC BY-SA)/.test(String(caption || ""));
  if (credited && /^https:\/\/(upload|thumb)\.wikimedia\.org\//i.test(u)) return u;
  if (credited && /^https:\/\/live\.staticflickr\.com\//i.test(u)) return u;
  return "";
}

async function fetchDbStory(slug) {
  const q = SUPABASE_URL + "/rest/v1/stories?select=" +
    "slug,headline,summary,category,author,image_url,image_caption," +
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
  const slice = text.slice(idx, idx + 4000);
  const field = (name) => {
    const m = slice.match(new RegExp('"' + name + '":\\s*("(?:[^"\\\\]|\\\\.)*")'));
    if (!m) return "";
    try { return JSON.parse(m[1]); } catch { return ""; }
  };
  const headline = field("headline");
  if (!headline) return null;
  return {
    slug,
    headline,
    summary: field("summary"),
    category: field("category"),
    author: field("author") || "The Reports Desk",
    image: "", // static stories carry no editor-uploaded photo
    imageCaption: "",
    publishedAt: field("publishedAt"),
    updatedAt: field("updatedAt") || field("publishedAt"),
  };
}

export async function fetchStory(slug) {
  if (!slug || slug.length > 200) return null;
  try {
    return (await fetchDbStory(slug)) || (await fetchStaticStory(slug));
  } catch {
    return null;
  }
}
