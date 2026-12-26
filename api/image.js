// The Reports — story photo served under a headline filename.
// Editor decision 2026-12-26: the image LINK must carry the headline
// (Google Images reads filenames), e.g.
//   /images/makers-of-shah-rukh-khan-starrer-king--king-srk-film.webp
// The part after "--" is the story slug used for lookup; the headline
// part is descriptive. The original upload stays in Supabase Storage
// untouched (old links keep working); this endpoint streams the
// weserv-resized WebP with long CDN cache so Supabase egress is hit
// only on cache misses.

import { fetchStory } from "./_story.js";

export default async function handler(req, res) {
  const file = String((req.query && req.query.file) || "");
  const base = file.replace(/\.(webp|jpg|jpeg|png)$/i, "");
  const slug = base.includes("--") ? base.split("--").pop() : base;
  const width = Math.min(1600, Math.max(200,
    parseInt((req.query && req.query.w) || "900", 10) || 900));
  if (!slug || slug.length > 200 || !/^[a-z0-9-]+$/i.test(slug)) {
    res.statusCode = 404; res.end("Not found"); return;
  }
  const story = await fetchStory(slug);
  if (!story || !story.image) {
    res.statusCode = 404; res.end("Not found"); return;
  }
  const upstream = "https://images.weserv.nl/?url=" +
    encodeURIComponent(story.image.replace(/^https:\/\//, "")) +
    "&w=" + width + "&q=65&output=webp";
  try {
    const r = await fetch(upstream);
    if (!r.ok) throw new Error("upstream " + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = 200;
    res.setHeader("Content-Type", "image/webp");
    res.setHeader("Cache-Control",
      "public, max-age=31536000, s-maxage=31536000, immutable");
    res.end(buf);
  } catch {
    // Fall back to the original upload so the photo never breaks.
    res.writeHead(302, { Location: story.image });
    res.end();
  }
}
