// The Reports — story photo served under a headline filename.
// Editor decision 2026-12-26: the image LINK must carry the headline
// (Google Images reads filenames), e.g.
//   /images/makers-of-shah-rukh-khan-starrer-king--king-srk-film.webp
// The part after "--" is the story slug used for lookup; the headline
// part is descriptive. The original upload stays in Supabase Storage
// untouched (old links keep working); this endpoint streams the
// weserv-resized WebP with long CDN cache so Supabase egress is hit
// only on cache misses.

import { fetchStoryImage } from "./_story.js";

export default async function handler(req, res) {
  const file = String((req.query && req.query.file) || "");
  const base = file.replace(/\.(webp|jpg|jpeg|png)$/i, "");
  const slug = base.includes("--") ? base.split("--").pop() : base;
  const width = Math.min(1600, Math.max(200,
    parseInt((req.query && req.query.w) || "900", 10) || 900));
  if (!slug || slug.length > 200 || !/^[a-z0-9-]+$/i.test(slug)) {
    res.statusCode = 404; res.end("Not found"); return;
  }
  const story = await fetchStoryImage(slug);
  if (!story || !story.image) {
    res.statusCode = 404; res.end("Not found"); return;
  }
  const upstream = "https://images.weserv.nl/?url=" +
    encodeURIComponent(story.image.replace(/^https:\/\//, "")) +
    "&w=" + width + "&q=65&output=webp";
  /* Download/open filename = headline slug, served from our own
     domain only — no weserv/storage URL ever visible (editor,
     2026-12-26, ESPN-style own-CDN image links). */
  const filename = base.replace(/[^a-z0-9-]+/gi, "-") + ".webp";
  try {
    const r = await fetch(upstream);
    if (!r.ok) throw new Error("upstream " + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = 200;
    res.setHeader("Content-Type", "image/webp");
    res.setHeader("Content-Disposition",
      'inline; filename="' + filename + '"');
    res.setHeader("Cache-Control",
      "public, max-age=31536000, s-maxage=31536000, immutable");
    res.end(buf);
  } catch {
    /* Fall back to the original upload, streamed through our own
       domain so the visible link stays thereports.co.in/images/... */
    try {
      const r = await fetch(story.image);
      if (!r.ok) throw new Error("original " + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      res.statusCode = 200;
      res.setHeader("Content-Type",
        r.headers.get("content-type") || "image/jpeg");
      res.setHeader("Content-Disposition",
        'inline; filename="' + filename + '"');
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.end(buf);
    } catch {
      res.statusCode = 404; res.end("Not found");
    }
  }
}
