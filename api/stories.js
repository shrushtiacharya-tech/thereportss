// Cached public-stories proxy: browsers used to query Supabase REST
// directly on every page view (homepage 80 rows, article + related),
// so every visitor/bot cost Supabase egress. This endpoint serves the
// same light rows through Vercel's CDN cache (30s fresh, brief stale while
// revalidate), so Supabase is hit at most once per cache window per
// query variant. Only whitelisted params; published stories only
// (same public read the browser had). Falls back to [] on error and
// the client then tries Supabase directly.
import { SUPABASE_URL, PUBLISHABLE_KEY, SITE } from "./_story.js";
import { loadSnapshot, snapshotSelect } from "./_snapshot.js";

const LIGHT = "slug,headline,summary,category,author,image_url,image_caption,published_at,updated_at,tags";
const CATEGORIES = new Set(["India","Madhya Pradesh","Politics","World","Business","Technology","Sports","Entertainment","Opinion"]);

export default async function handler(req, res) {
  const url = new URL(req.url, "https://www.thereports.co.in");
  const slug = (url.searchParams.get("slug") || "").trim();
  const category = (url.searchParams.get("category") || "").trim();
  let limit = parseInt(url.searchParams.get("limit") || "80", 10);
  if (!Number.isFinite(limit)) limit = 80;
  limit = Math.min(500, Math.max(1, limit));
  let q;
  if (slug) {
    if (slug.length > 200) { res.status(400).json([]); return; }
    q = "stories?select=" + LIGHT + ",body,sources,meta_title,meta_description" +
      "&slug=eq." + encodeURIComponent(slug) + "&limit=1";
  } else {
    q = "stories?select=" + LIGHT + "&order=published_at.desc&limit=" + limit;
    if (category && CATEGORIES.has(category)) q += "&category=eq." + encodeURIComponent(category);
  }
  try {
    const r = await fetch(SUPABASE_URL + "/rest/v1/" + q, {
      headers: { apikey: PUBLISHABLE_KEY, Authorization: "Bearer " + PUBLISHABLE_KEY },
    });
    if (!r.ok) throw new Error("stories read failed: " + r.status);
    const rows = await r.json();
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate, s-maxage=30, stale-while-revalidate=30");
    res.setHeader("CDN-Cache-Control", "public, s-maxage=30, stale-while-revalidate=30");
    res.setHeader("Vercel-CDN-Cache-Control", "public, s-maxage=30, stale-while-revalidate=30");
    res.status(200).json(Array.isArray(rows) ? rows : []);
  } catch {
    const snap = snapshotSelect(await loadSnapshot(SITE),
      { slug, category: slug ? "" : category, limit: slug ? 1 : limit });
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate, s-maxage=30, stale-while-revalidate=30");
    res.status(200).json(snap);
  }
}
