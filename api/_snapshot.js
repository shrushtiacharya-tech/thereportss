// Static published-stories snapshot fallback (refreshed 2026-12-30).
//
// Supabase free-plan egress was exceeded and support refused a grace
// extension: from 30 Dec 2026 affected API requests may return 402
// until usage resets on 19 Jan 2027. This snapshot of every published
// story (refreshed 30 Dec 2026 while Supabase still worked, incl. that morning's utility stories) is served as
// a static file from the site itself, so homepage/section/article/
// search/sitemap/RSS keep showing readable stories during the
// restriction. Normal operation is unchanged: the snapshot is only
// read when a Supabase read fails or returns nothing. Publishing and
// the approval queue still need Supabase and pause during restriction.

export const SNAPSHOT_PATH = "/assets/data/stories-snapshot-20261230.json";

let cached = null;

export async function loadSnapshot(site) {
  if (cached) return cached;
  try {
    const r = await fetch(site + SNAPSHOT_PATH);
    if (!r.ok) return [];
    const data = await r.json().catch(() => null);
    const rows = data && Array.isArray(data.stories) ? data.stories : [];
    cached = rows.filter((s) => s && s.slug && s.headline);
    return cached;
  } catch {
    return [];
  }
}

/* Filter snapshot rows the way the Supabase queries they replace did:
   newest first (snapshot is stored that way), optional slug /
   category / since, capped at limit. */
export function snapshotSelect(rows, { slug = "", category = "", since = null, limit = 0 } = {}) {
  let out = rows || [];
  if (slug) out = out.filter((s) => s.slug === slug);
  if (category) out = out.filter((s) => s.category === category);
  if (since) {
    const t = since instanceof Date ? since.getTime() : Date.parse(since);
    if (Number.isFinite(t)) out = out.filter((s) => Date.parse(s.published_at || "") >= t);
  }
  if (limit > 0) out = out.slice(0, limit);
  return out;
}
