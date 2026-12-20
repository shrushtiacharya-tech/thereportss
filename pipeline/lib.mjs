// The Reports pipeline — shared helpers (no external dependencies).
import { createHash } from "node:crypto";

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "story";
}

/** Stable dedupe key from normalised title + URL host/path. */
export function storyHash(title, url) {
  const normTitle = String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  let normUrl = "";
  try {
    const u = new URL(url);
    normUrl = u.hostname.replace(/^www\./, "") + u.pathname.replace(/\/$/, "");
  } catch { normUrl = String(url || ""); }
  return createHash("sha256").update(normTitle + "|" + normUrl).digest("hex").slice(0, 24);
}

const CATEGORY_KEYWORDS = {
  "Madhya Pradesh": ["madhya pradesh", "indore", "bhopal", "jabalpur", "gwalior", "ujjain", "mohan yadav"],
  Politics: ["politics", "election", "parliament", "bjp", "congress", "lok sabha", "rajya sabha", "chief minister", "mla", "mp election", "voting", "campaign"],
  India: ["india", "delhi", "mumbai", "parliament", "modi", "supreme court", "lok sabha", "rupee"],
  World: ["united nations", "washington", "beijing", "london", "election", "summit", "war", "climate"],
  Business: ["market", "sensex", "nifty", "stock", "economy", "inflation", "rbi", "earnings", "startup"],
  Technology: ["ai", "artificial intelligence", "smartphone", "software", "cyber", "semiconductor", "app"],
  Sports: ["cricket", "match", "tournament", "olympic", "football", "tennis", "ipl", "world cup"],
  Entertainment: ["film", "movie", "box office", "actor", "music", "streaming", "festival"]
};

export function guessCategory(text, fallback = "India") {
  const hay = " " + String(text || "").toLowerCase() + " ";
  let best = fallback, bestHits = 0;
  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
    const hits = words.filter((w) => hay.includes(w)).length;
    if (hits > bestHits) { best = cat; bestHits = hits; }
  }
  return best;
}

/**
 * Editorial score 0–100. Deliberately simple and explainable:
 * recency + source count (cross-check) + category keyword strength.
 * The editor, not the score, decides publication.
 */
export function scoreStory({ publishedAt, sourceCount = 1, text = "" }) {
  let score = 30;
  const ageHours = publishedAt ? (Date.now() - new Date(publishedAt).getTime()) / 3.6e6 : 24;
  if (ageHours <= 1) score += 30;
  else if (ageHours <= 3) score += 22;
  else if (ageHours <= 6) score += 14;
  else if (ageHours <= 12) score += 7;
  score += Math.min(24, Math.max(0, sourceCount - 1) * 12); // 2nd/3rd source = cross-check value
  const hay = String(text).toLowerCase();
  const urgent = ["breaking", "announces", "approves", "launches", "wins", "dies", "resigns", "verdict"];
  if (urgent.some((w) => hay.includes(w))) score += 8;
  return Math.max(0, Math.min(100, Math.round(score)));
}

/** Normalise responses from Currents / NewsAPI / GNews-shaped APIs. */
export function normaliseItems(payload) {
  const items = payload?.news || payload?.articles || payload?.results || payload?.data || [];
  return items.map((it) => ({
    title: (it.title || "").trim(),
    summary: (it.description || it.summary || it.snippet || "").trim(),
    url: it.url || it.link || "",
    sourceName: it.author || it.source?.name || it.source || "News API source",
    publishedAt: it.published || it.publishedAt || it.pubDate || null,
    categoryHint: Array.isArray(it.category) ? it.category[0] : it.category || null
  })).filter((it) => it.title && it.url);
}
