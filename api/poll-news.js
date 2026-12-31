// The Reports — scheduled news-discovery endpoint (Vercel serverless function).
//
// POST/GET /api/poll-news            (Authorization: Bearer $CRON_SECRET)
// POST/GET /api/poll-news?dry=1      (same auth; returns clusters, writes nothing)
//
// Flow: Currents API + publisher RSS feeds (+ optional GNews/NewsData keys
// if configured) are used for story DISCOVERY/metadata only (headline,
// link, date — article text is never stored or republished). Headlines are
// deduped, clustered across sources and scored; Gemini writes an ORIGINAL
// draft from the headline-level facts with source attribution; the draft is
// inserted into Supabase as status='pending'. Nothing here publishes — the
// editor approval queue is the only publishing gate.
import { createHash, timingSafeEqual } from "node:crypto";
import { slugify, storyHash, guessCategory, scoreStory } from "../pipeline/lib.mjs";

export const config = { maxDuration: 60 };

const CATEGORIES = ["India", "Madhya Pradesh", "Politics", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"];
// Editor instruction 28 Dec 2026: only top, recent, publishable news in
// the draft queue and one news only once (no same-event repeats under a
// different newspaper's wording, even days later). Fewer, better drafts:
// max 5/run, drafted in parallel inside the 60s limit.
export const MAX_DRAFTS_PER_RUN = 5;
export const DRAFT_CONCURRENCY = 5;
const INDIA_KEYWORDS = [
  "india", "indian", "delhi", "mumbai", "bengaluru", "chennai", "kolkata",
  "hyderabad", "parliament", "modi", "lok sabha", "rajya sabha", "supreme court",
  "rbi", "sensex", "nifty", "rupee", "isro", "cricket", "ipl",
];
// MP Reports sub-brand: local Madhya Pradesh stories get a scoring boost
// and are categorised under Madhya Pradesh.
const MP_KEYWORDS = [
  "madhya pradesh", "indore", "bhopal", "jabalpur", "gwalior", "ujjain",
  "mohan yadav", "mp police", "mp board",
  // More MP cities/districts so hyper-local stories are recognised as
  // MP (31 Dec 2026). Whole-word matched in categorySignals, so short
  // names like "guna"/"dhar" cannot fire inside other words there.
  "satna", "rewa", "sagar", "ratlam", "dewas", "khandwa", "burhanpur",
  "chhindwara", "betul", "seoni", "mandla", "shahdol", "sidhi",
  "singrauli", "damoh", "panna", "chhatarpur", "tikamgarh", "datia",
  "shivpuri", "guna", "ashoknagar", "mandsaur", "neemuch", "jhabua",
  "alirajpur", "barwani", "khargone", "dhar", "sehore", "raisen",
  "vidisha", "rajgarh", "narmadapuram", "hoshangabad", "itarsi",
  "omkareshwar", "maheshwar", "pachmarhi", "orchha", "khajuraho",
];
const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "after", "over",
  "into", "says", "said", "will", "has", "have", "are", "was", "were",
  "its", "his", "her", "their", "than", "more", "new", "amid", "ahead",
  "live", "latest", "update", "updates", "news", "report", "reports",
  "watch", "video", "photos", "explained", "full", "list", "check",
]);

/* ---------------- auth ---------------- */

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

export function isAuthorized(req, secret) {
  if (!secret) return false;
  const headers = req.headers || {};
  const auth = headers.authorization || headers.Authorization || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const alt = headers["x-cron-secret"] || headers["X-Cron-Secret"] || "";
  return safeEqual(bearer, secret) || safeEqual(alt, secret);
}

/* ---------------- fetch with timeout ---------------- */

async function fetchJson(url, options = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
    if (!res.ok) {
      // Google APIs nest the detail: {error:{code,message,status}} — pull the
      // message/status out instead of stringifying the object.
      const gErr = data?.error && typeof data.error === "object" ? data.error : null;
      const message = gErr?.message || data?.message || data?.msg ||
        data?.error_description || (typeof data?.error === "string" ? data.error : "");
      const statusName = gErr?.status || data?.status || "";
      const detail = [statusName, message].filter(Boolean).join(": ");
      const host = (() => { try { return new URL(url).host; } catch { return ""; } })();
      const err = new Error(`HTTP ${res.status} from ${host}${detail ? `: ${String(detail).slice(0, 300)}` : ""}`);
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err?.name === "AbortError") {
      const host = (() => { try { return new URL(url).host; } catch { return ""; } })();
      const timeoutErr = new Error(`Timeout after ${timeoutMs}ms fetching ${host}`);
      timeoutErr.code = "ETIMEDOUT";
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, options = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const text = await res.text();
    if (!res.ok) {
      const host = (() => { try { return new URL(url).host; } catch { return ""; } })();
      const err = new Error(`HTTP ${res.status} from ${host}`);
      err.status = res.status;
      throw err;
    }
    return text;
  } catch (err) {
    if (err?.name === "AbortError") {
      const host = (() => { try { return new URL(url).host; } catch { return ""; } })();
      const timeoutErr = new Error(`Timeout after ${timeoutMs}ms fetching ${host}`);
      timeoutErr.code = "ETIMEDOUT";
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------------- Currents normalisation / dedupe / cluster ---------------- */

export function normaliseCurrents(payload) {
  const items = payload?.news || [];
  return items
    .map((it) => ({
      title: String(it.title || "").trim(),
      // Description is used transiently as drafting input only; it is never
      // stored in Supabase or republished (Currents free-terms constraint).
      description: String(it.description || "").trim().slice(0, 600),
      url: String(it.url || "").trim(),
      sourceName: String(it.author || "Currents source").trim(),
      publishedAt: it.published || null,
      categoryHint: Array.isArray(it.category) ? it.category[0] : it.category || null,
    }))
    .filter((it) => it.title && /^https?:\/\//.test(it.url))
    .map((it) => ({ ...it, hash: storyHash(it.title, it.url) }));
}

/* ---------------- RSS discovery sources (free, no key) ----------------
   Publisher RSS feeds verified returning XML on 20 Dec 2026. Discovery
   only: headline/link/date are taken; feed descriptions are used
   transiently as drafting input and never stored or republished, same
   rule as Currents. Each item carries its source domain (via the article
   URL) so cross-source clustering/cross-check works across feeds. */
export const RSS_FEEDS = [
  { id: "rss-pib", name: "PIB", url: "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3", categoryHint: "India" },
  { id: "rss-the-hindu", name: "The Hindu", url: "https://www.thehindu.com/news/national/feeder/default.rss", categoryHint: "India" },
  { id: "rss-indian-express", name: "The Indian Express", url: "https://indianexpress.com/section/india/feed/", categoryHint: "India" },
  { id: "rss-ndtv", name: "NDTV", url: "https://feeds.feedburner.com/ndtvnews-top-stories", categoryHint: "India" },
  { id: "rss-times-of-india", name: "Times of India", url: "https://timesofindia.indiatimes.com/rssfeedstopstories.cms", categoryHint: "India" },
  { id: "rss-bbc-world", name: "BBC News", url: "https://feeds.bbci.co.uk/news/world/rss.xml", categoryHint: "World" },
  { id: "rss-al-jazeera", name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", categoryHint: "World" },
  // MP Reports: verified live 20 Dec 2026 (200 XML, MP/Indore headlines).
  // Hindi headlines are fine — Gemini translates the facts into English.
  // (Patrika/Nai Dunia/News18/Zee/HT-city/TOI-city feeds were dead/blocked.)
  { id: "rss-amarujala-mp", name: "Amar Ujala", url: "https://www.amarujala.com/rss/madhya-pradesh.xml", forceCategory: "Madhya Pradesh", itemsPerFeed: 10 },
  { id: "rss-amarujala-indore", name: "Amar Ujala Indore", url: "https://www.amarujala.com/rss/indore.xml", forceCategory: "Madhya Pradesh", itemsPerFeed: 10 },
  { id: "rss-ibc24-mp", name: "IBC24", url: "https://www.ibc24.in/madhya-pradesh/feed", forceCategory: "Madhya Pradesh", itemsPerFeed: 10 },
  // Per-section sub-brand feeds, verified live 20 Dec 2026, capped 10/feed.
  { id: "rss-bollywood-hungama", name: "Bollywood Hungama", url: "https://www.bollywoodhungama.com/feed/", forceCategory: "Entertainment", itemsPerFeed: 10 },
  { id: "rss-ie-entertainment", name: "The Indian Express", url: "https://indianexpress.com/section/entertainment/feed/", forceCategory: "Entertainment", itemsPerFeed: 10 },
  { id: "rss-ie-technology", name: "The Indian Express", url: "https://indianexpress.com/section/technology/feed/", forceCategory: "Technology", itemsPerFeed: 10 },
  { id: "rss-toi-gadgets", name: "Times of India Gadgets", url: "https://timesofindia.indiatimes.com/rssfeeds/66949542.cms", forceCategory: "Technology", itemsPerFeed: 10 },
  { id: "rss-mint", name: "Mint", url: "https://www.livemint.com/rss/news", forceCategory: "Business", itemsPerFeed: 10 },
  { id: "rss-economic-times", name: "Economic Times", url: "https://economictimes.indiatimes.com/rssfeedstopstories.cms", forceCategory: "Business", itemsPerFeed: 10 },
  { id: "rss-ie-business", name: "The Indian Express", url: "https://indianexpress.com/section/business/feed/", forceCategory: "Business", itemsPerFeed: 10 },
  { id: "rss-ie-political-pulse", name: "The Indian Express", url: "https://indianexpress.com/section/political-pulse/feed/", forceCategory: "Politics", itemsPerFeed: 10 },
  { id: "rss-espncricinfo", name: "ESPNcricinfo", url: "https://www.espncricinfo.com/rss/content/story/feeds/0.xml", forceCategory: "Sports", itemsPerFeed: 10 },
  { id: "rss-toi-sports", name: "Times of India Sports", url: "https://timesofindia.indiatimes.com/rssfeeds/4719148.cms", forceCategory: "Sports", itemsPerFeed: 10 },
];
const RSS_ITEMS_PER_FEED = 15;
const MAX_CANDIDATE_POOL = 320;

function decodeXmlEntities(text) {
  return String(text || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}

function xmlTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? decodeXmlEntities(m[1]).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "";
}

function xmlLink(block) {
  const plain = xmlTag(block, "link");
  if (/^https?:\/\//.test(plain)) return plain;
  // Atom: <link href="..." rel="alternate"/>
  const links = [...block.matchAll(/<link\b([^>]*)\/?>/gi)];
  for (const [, attrs] of links) {
    const href = attrs.match(/href="([^"]+)"/i)?.[1] || "";
    const rel = attrs.match(/rel="([^"]+)"/i)?.[1] || "alternate";
    if (href && rel === "alternate") return decodeXmlEntities(href);
  }
  return plain;
}

// Minimal RSS 2.0 / Atom parser: item/entry blocks, title/link/date only
// (description kept transiently, capped, for drafting context).
export function parseRssFeed(xml, feed) {
  const text = String(xml || "").replace(/^\uFEFF/, "");
  const blocks = text.match(/<item\b[\s\S]*?<\/item>/gi) ||
    text.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  return blocks.slice(0, feed.itemsPerFeed || RSS_ITEMS_PER_FEED)
    .map((block) => {
      const title = xmlTag(block, "title");
      const url = xmlLink(block);
      const dateRaw = xmlTag(block, "pubDate") || xmlTag(block, "published") ||
        xmlTag(block, "updated") || xmlTag(block, "dc:date");
      const parsed = dateRaw ? Date.parse(dateRaw) : NaN;
      return {
        title,
        description: xmlTag(block, "description").slice(0, 600),
        url,
        sourceName: feed.name,
        publishedAt: Number.isFinite(parsed) ? new Date(parsed).toISOString() : null,
        categoryHint: feed.forceCategory || feed.categoryHint || null,
        forceCategory: feed.forceCategory || null,
      };
    })
    .filter((it) => it.title && /^https?:\/\//.test(it.url))
    .map((it) => ({ ...it, hash: storyHash(it.title, it.url) }));
}

/* -------- optional extra APIs (only if keys are configured) -------- */
export function normaliseGNews(payload) {
  return (payload?.articles || [])
    .map((it) => ({
      title: String(it.title || "").trim(),
      description: String(it.description || "").trim().slice(0, 600),
      url: String(it.url || "").trim(),
      sourceName: String(it.source?.name || "GNews source").trim(),
      publishedAt: it.publishedAt || null,
      categoryHint: null,
    }))
    .filter((it) => it.title && /^https?:\/\//.test(it.url))
    .map((it) => ({ ...it, hash: storyHash(it.title, it.url) }));
}

export function normaliseNewsData(payload) {
  return (payload?.results || [])
    .map((it) => ({
      title: String(it.title || "").trim(),
      description: String(it.description || "").trim().slice(0, 600),
      url: String(it.link || "").trim(),
      sourceName: String(it.source_name || it.source_id || "NewsData source").trim(),
      publishedAt: it.pubDate ? it.pubDate.replace(" ", "T") + "Z" : null,
      categoryHint: Array.isArray(it.category) ? it.category[0] : null,
    }))
    .filter((it) => it.title && /^https?:\/\//.test(it.url))
    .map((it) => ({ ...it, hash: storyHash(it.title, it.url) }));
}

export function dedupeItems(items, seenHashes = new Set()) {
  const seen = new Set(seenHashes);
  const out = [];
  for (const item of items) {
    if (seen.has(item.hash)) continue;
    seen.add(item.hash);
    out.push(item);
  }
  return out;
}

// Light stemming + synonyms so the same event worded differently still
// matches: summons/summoned -> summon, diplomats -> diplomat,
// Pakistani -> pakistan, envoy -> diplomat. Without this the India-
// Pakistan border story re-entered the queue under a fresh headline
// every run (exact-word overlap was only "india" + "border").
const TOKEN_SYNONYMS = {
  pakistani: "pakistan", pak: "pakistan", indian: "india",
  envoy: "diplomat", envoys: "diplomat",
  killed: "dead", dies: "dead", death: "dead", toll: "dead",
  demise: "dead", deceased: "dead", fatal: "dead",
  clash: "clash", clashes: "clash",
  won: "win", beat: "win", beaten: "win", defeat: "win",
  defeated: "win", victory: "win", triumph: "win",
  arrested: "arrest", nabbed: "arrest", detained: "arrest",
  custody: "arrest", jailed: "arrest",
  resigns: "resign", resigned: "resign", quit: "resign",
  launches: "launch", launched: "launch", unveils: "launch",
  unveiled: "launch", introduces: "launch",
  approves: "approve", approved: "approve", clears: "approve",
  cleared: "approve", sanctions: "approve",
  bans: "ban", banned: "ban", barred: "ban", prohibits: "ban",
  suspends: "suspend", suspended: "suspend",
  elected: "elect", elects: "elect", appointed: "appoint",
  appoints: "appoint", charges: "charge", charged: "charge",
  convicted: "convict", acquitted: "acquit", released: "release",
  blaze: "fire", inferno: "fire",
  collision: "crash", collided: "crash", derailed: "crash",
  flooding: "flood", floods: "flood", inundated: "flood",
  earthquake: "quake", tremors: "quake", tremor: "quake",
  explosion: "blast", exploded: "blast",
  attack: "attack", attacked: "attack", assault: "attack",
  inaugurates: "inaugurate", inaugurated: "inaugurate",
  agreement: "agree", agreed: "agree", pact: "agree", deal: "agree",
  rejects: "reject", rejected: "reject",
  dismissed: "dismiss", sacked: "dismiss", removed: "dismiss",
  joins: "join", joined: "join",
  crore: "crore", crores: "crore", lakh: "lakh", lakhs: "lakh",
  rs: "rupee", rupees: "rupee", inr: "rupee",
  govt: "government", centre: "center",
  cm: "chiefminister", pm: "primeminister",
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6",
  seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11",
  twelve: "12", thirteen: "13", fourteen: "14", fifteen: "15",
  sixteen: "16", seventeen: "17", eighteen: "18", nineteen: "19",
  twenty: "20",
};

function stemToken(word) {
  let w = TOKEN_SYNONYMS[word] || word;
  if (w.length > 7 && (w.endsWith("isation") || w.endsWith("ization"))) w = w.slice(0, -7);
  else if (w.length > 5 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length > 6 && w.endsWith("ing")) w = w.slice(0, -3).replace(/(.)\1$/, "$1");
  else if (w.length > 5 && w.endsWith("ed")) w = w.slice(0, -2).replace(/(.)\1$/, "$1");
  else if (w.length > 4 && w.endsWith("es")) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  return TOKEN_SYNONYMS[w] || w;
}

// Acronym <-> full-name wording is a classic same-event miss across
// newspapers ("joins RLD" vs "joins Rashtriya Lok Dal").
const ACRONYM_EXPANSIONS = [
  [/\brld\b/g, "rashtriya lok dal"],
  [/\bbjp\b/g, "bharatiya janata party"],
  [/\baap\b/g, "aam aadmi party"],
  [/\btmc\b/g, "trinamool congress"],
  [/\bnda\b/g, "national democratic alliance"],
  [/\bupa\b/g, "united progressive alliance"],
  [/\bisro\b/g, "indian space research organisation"],
  [/\brbi\b/g, "reserve bank india"],
  [/\bsebi\b/g, "securities exchange board india"],
  [/\bimd\b/g, "india meteorological department"],
  [/\bbsf\b/g, "border security force"],
  [/\bcbi\b/g, "central bureau investigation"],
  [/\bncb\b/g, "narcotics control bureau"],
  [/\bipl\b/g, "indian premier league"],
  [/\bicc\b/g, "international cricket council"],
];

export function titleTokens(title) {
  let text = String(title).toLowerCase();
  for (const [re, full] of ACRONYM_EXPANSIONS) text = text.replace(re, full);
  return new Set(
    text
      .replace(/(\d),(\d)/g, "$1$2").replace(/(\d),(\d)/g, "$1$2")
      // Keep Devanagari so Hindi MP headlines tokenise at all (they used
      // to produce an empty set and could never dedupe against anything).
      .replace(/[^a-z0-9\u0900-\u097F ]/g, " ").split(/\s+/)
      .filter((w) => (w.length > 2 || /^\d+$/.test(w)) && !STOPWORDS.has(w))
      .map(stemToken)
      .filter((w) => (w.length > 2 || /^\d+$/.test(w)) && !STOPWORDS.has(w)),
  );
}

// Event-action tokens: two headlines about the same person/place but
// different actions (arrested vs sentenced, wins vs loses the next
// match) are different developments, not duplicates.
const EVENT_TOKENS = new Set([
  "arrest", "sentenc", "win", "lose", "lost", "dead", "resign",
  "launch", "approve", "ban", "suspend", "elect", "appoint", "charge",
  "convict", "acquit", "release", "bail", "strike", "protest", "crash",
  "flood", "quake", "blast", "attack", "rescue", "inaugurate", "sign",
  "agree", "reject", "dismiss", "join", "return", "visit", "announce",
  "warn", "order", "summon", "clash", "fire", "collapse", "seize",
  "raid", "probe", "inquiry", "verdict", "hearing", "plea",
]);

function eventNumbers(tokens) {
  // Years and small date/day numbers are not event identity; prices,
  // scores, tolls, amounts and ages are. Two headlines whose event
  // numbers are completely disjoint are a new development (tomorrow's
  // gold rate, the next match score), not a repeat.
  return new Set([...tokens].filter((t) =>
    /^\d+$/.test(t) && !(Number(t) >= 2020 && Number(t) <= 2030)));
}

// Same-event test on stemmed token sets. Overlap coefficient (shared /
// smaller set) rather than Jaccard: a short headline fully contained in
// a longer one is the same story even if the longer adds detail.
// Guards keep genuinely new developments out of the duplicate bucket:
// disjoint event numbers or disjoint event actions => not the same.
export function sameEventTokens(a, b) {
  if (!a.size || !b.size) return false;
  const shared = [...a].filter((t) => b.has(t));
  const overlap = shared.length;
  const coeff = overlap / Math.min(a.size, b.size);
  const numsA = eventNumbers(a); const numsB = eventNumbers(b);
  // Neither number set containing the other = different figures
  // (108690 vs 109240 gold, 17 runs vs 5 wickets), even if a measure
  // number like "10 grams" is shared. A subset (6 dead -> 6 dead,
  // 3 injured) is the same event with extra detail.
  if (numsA.size && numsB.size &&
      ![...numsA].every((n) => numsB.has(n)) &&
      ![...numsB].every((n) => numsA.has(n))) {
    return false;
  }
  const evA = shared.length ? [...a].filter((t) => EVENT_TOKENS.has(t)) : [];
  const evB = [...b].filter((t) => EVENT_TOKENS.has(t));
  if (evA.length && evB.length && !evA.some((t) => evB.includes(t))) {
    return false;
  }
  // Long shared tokens are usually entities/places (srinagar, parliament,
  // sooryavanshi): three shared with two long ones is the same event even
  // when both headlines pad with different detail words.
  const sharedLong = shared.filter((t) => t.length >= 7).length;
  return (overlap >= 3 && coeff >= 0.45) ||
    (overlap >= 4 && coeff >= 0.35) ||
    (overlap >= 5 && coeff >= 0.3) ||
    (overlap >= 3 && coeff >= 0.38 && sharedLong >= 2) ||
    (overlap >= 2 && coeff >= 0.8);
}

/* ---------------- category signals / forceCategory sanity ----------------
   Section feeds (forceCategory) are mostly trustworthy, but their top-
   stories mixes leak other sections: a Priyanka Gandhi story arrived via
   the Technology feed and a Serbian explosives story via Business, and
   both were force-labelled wrong. So a forced category now has to survive
   a headline check:
   - plausible section keywords in the headline -> force stands;
   - no section keywords but also no strong contrary signal -> force
     stands (the feed is section-specific; e.g. Hindi MP headlines match
     no English keyword list at all);
   - a strong contrary signal (weighted hits >= 2 in another category,
     with named politicians / foreign places counting double) and no
     supporting keywords for the forced category -> the contrary
     category wins;
   - strong Politics signals override any forced category except
     Madhya Pradesh (an MP political story belongs to MP Reports).
   Matching is on whole words/phrases, not substrings, so "ai" does not
   fire inside "said" and "app" does not fire inside "approval". */
const CATEGORY_SIGNALS = {
  "Madhya Pradesh": [
    ...MP_KEYWORDS,
    "मध्य प्रदेश", "इंदौर", "भोपाल", "जबलपुर", "ग्वालियर", "उज्जैन",
  ],
  Politics: [
    ["priyanka gandhi", 2], ["rahul gandhi", 2], ["sonia gandhi", 2],
    ["narendra modi", 2], ["amit shah", 2], ["yogi adityanath", 2],
    ["arvind kejriwal", 2], ["mamata banerjee", 2], ["mohan yadav", 2],
    "politics", "political", "election", "elections", "bypoll", "parliament",
    "lok sabha", "rajya sabha", "bjp", "congress", "aap", "tmc",
    "chief minister", "prime minister", "minister", "ministers", "mla",
    "voting", "voters", "campaign", "manifesto", "opposition",
    "ruling party", "assembly session", "constituency",
    ["delimitation", 2], "panchayat", "municipal election", "governor",
    "cabinet", "ordinance", "diplomat", "diplomats", "diplomacy",
    "impeachment", "no-confidence", "floor test", "rajya sabha mp",
  ],
  India: [
    "india", "indian", "delhi", "mumbai", "bengaluru", "chennai", "kolkata",
    "hyderabad", "supreme court", "high court", "bsf", "army", "isro",
    ["goa",2], "cab", "cabs", "taxi", "transport", "tourists", "visitors", "airport", "railway", "train", "flight", "flights",
    // Indian states/cities + national institutions (audit 31 Dec 2026:
    // Jaipur/Bengal/Meghalaya stories were landing in World/Tech/Business).
    "jaipur", "lucknow", "patna", "guwahati", "pune", "ahmedabad",
    "surat", "kochi", "bhubaneswar", "ranchi", "raipur", "dehradun",
    "shimla", "srinagar", "jammu", "kashmir", "ladakh", "punjab",
    "haryana", "rajasthan", "gujarat", "maharashtra", "karnataka",
    "kerala", "tamil nadu", "telangana", "andhra pradesh", "west bengal",
    "bihar", "uttar pradesh", "bengal", "asansol", "assam", "meghalaya", "manipur", "mizoram",
    "nagaland", "tripura", "arunachal pradesh", "sikkim", "uttarakhand",
    "himachal pradesh", "jharkhand", "chhattisgarh", "odisha",
    ["mea", 2], ["foreign secretary", 2], "external affairs", "cbi", "ncb",
    "imd", "weather", "arrested", "drug seizure", "rainfall", "dense fog", "heatwave", "monsoon",
  ],
  World: [
    ["serbia", 2], ["serbian", 2], ["ukraine", 2], ["russia", 2],
    ["israel", 2], ["gaza", 2], ["iran", 2], ["china", 2],
    ["united states", 2], ["washington", 2], ["beijing", 2],
    ["london", 2], ["nato", 2], ["united nations", 2],
    "explosives", "blast", "bomb", "missile", "airstrike", "ceasefire",
    "summit", "climate", "europe", "european", "america", "american",
    ["britain", 2], ["france", 2], ["germany", 2], ["japan", 2],
    ["australia", 2], ["canada", 2],
    ["bangladesh", 2], ["nepal", 2], ["sri lanka", 2], ["afghanistan", 2],
    // Wider country list (audit: Cameroon/Nigeria/Egypt/Cuba/Maldives/
    // South Korea stories missed World entirely). Foreign place names
    // count double, same as the original list.
    ["pakistan", 2], ["cameroon", 2], ["nigeria", 2], ["egypt", 2],
    ["cuba", 2], ["maldives", 2], ["south korea", 2], ["north korea", 2],
    ["turkey", 2], ["saudi arabia", 2], ["qatar", 2], ["kuwait", 2],
    ["iraq", 2], ["syria", 2], ["lebanon", 2], ["yemen", 2],
    ["venezuela", 2], ["brazil", 2], ["mexico", 2], ["argentina", 2],
    ["spain", 2], ["italy", 2], ["portugal", 2], ["netherlands", 2],
    ["sweden", 2], ["norway", 2], ["denmark", 2], ["finland", 2],
    ["poland", 2], ["greece", 2], ["myanmar", 2], ["thailand", 2],
    ["vietnam", 2], ["indonesia", 2], ["malaysia", 2], ["singapore", 2],
    ["philippines", 2], ["new zealand", 2], ["south africa", 2],
    ["kenya", 2], ["ethiopia", 2], ["sudan", 2], ["libya", 2],
    ["algeria", 2], ["morocco", 2], ["tunisia", 2], ["ghana", 2],
    ["zimbabwe", 2], ["tanzania", 2], ["uganda", 2], ["somalia", 2],
    ["bhutan", 2], ["embassy", 1], ["ambassador", 1],
  ],
  Business: [
    "sensex", "nifty", "stock", "stocks", "shares", "market", "markets",
    "rupee", "inflation", "rbi", "earnings", "profit", "profits",
    "revenue", "startup", "economy", "gdp", "bank", "banks", "loan",
    "tax", "gst", "trade", "export", "exports", "import", "imports",
    "oil prices", "gold price", "merger", "ipo", "investors",
    "quarterly", "interest rate", "interest rates", "tariff", "tariffs",
    // Searched-topic + company signals (audit: gold/silver, dividend,
    // lease and airline stories missed Business). "gold medal" is
    // weighted in Sports so a medal story does not become Business.
    "gold", "silver", "petrol", "diesel", "lpg", ["dividend", 2], ["dividends", 2],
    "lease", "shareholders", ["agm", 2], "acquisition", "acquires", "stake",
    "valuation", "funding", ["automaker", 2], ["automakers", 2], "airline",
    "airlines", "dollar", "crude oil", "brent", "income tax",
    "customs duty", "net profit", "board meeting",
  ],
  Technology: [
    "ai", "artificial intelligence", "smartphone", "iphone", "android",
    "app", "apps", "software", "cyber", "semiconductor", "chip", "chips",
    "google", "microsoft", "apple", "meta", "openai", "chatgpt",
    "internet", "5g", "gadget", "gadgets", "laptop", "satellite",
    "rocket", "spacecraft", "whatsapp", "instagram", "youtube",
    ["nasa", 2], "scientist", "scientists", "video game", "gaming", ["gta", 2],
    "playstation", "xbox", "nintendo", "research",
    "esports", "robot", "robotics", "drone", "drones", "quantum",
    "cybersecurity", "hacker", "data breach", "foldable", "processor",
    "gpu", "nvidia", "intel", "samsung", "xiaomi", "oneplus", "6g",
  ],
  Sports: [
    ["cricket", 2], "ipl", "match", "tournament", "olympic", "olympics",
    "football", "tennis", "world cup", "wicket", "wickets", "century",
    "odi", "test match", "badminton", "hockey", "kabaddi", "medal",
    "athlete", "stadium", "goal", "goals",
    ["gold medal", 2], ["silver medal", 2], ["bronze medal", 2],
    "batsman", "batter", "bowler", "bowling", "batting", "innings",
    "t20", "t20i", "asia cup", "champions trophy", "ranji", "test series",
    "squad", "playing xi", "wicketkeeper", "all-rounder", "footballer",
    "fifa", "afc", "asian cup", "uefa", "premier league", "la liga", ["nba", 2], ["f1", 2],
    ["mcg", 2], "eden gardens", "wankhede",
    "formula 1", "grand prix", "chess", "wrestling", "wrestler",
    "boxer", "boxing", "weightlifting", "archery", "table tennis",
    "squash", "golf", "golfer", "marathon", "sprinter", "anti-doping",
    "goalkeeper", "striker", "ipl auction", "cricketer", "cricketers",
  ],
  Entertainment: [
    "film", "films", "movie", "movies", "box office", "actor", "actress",
    "trailer", "bollywood", "music", "song", "songs", "streaming", "ott",
    "netflix", "cinema", "director", "celebrity", "tv show", "serial",
    "web series", "album",
    ["singer", 2], "singers", "rapper", ["bigg boss", 2], ["reality show", 2],
    "comedian", "comedy", "concert", "concerts", "daily soap",
  ],
  Opinion: ["opinion", "editorial", "comment", "viewpoint"],
};

function normaliseForSignals(text) {
  return ` ${String(text || "").toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097F]+/g, " ").replace(/\s+/g, " ")} `;
}

// Weighted keyword hits per category for a headline (or joined headlines).
export function categorySignals(text) {
  const hay = normaliseForSignals(text);
  const hits = {};
  for (const [cat, words] of Object.entries(CATEGORY_SIGNALS)) {
    let score = 0;
    for (const entry of words) {
      const [phrase, weight] = Array.isArray(entry) ? entry : [entry, 1];
      if (hay.includes(` ${phrase} `)) score += weight;
    }
    hits[cat] = score;
  }
  return hits;
}

const STRONG_CONTRARY_HITS = 2;

// Tie-break order when two categories score equally: a subject section
// (Sports/Entertainment/Business/Technology) beats the generic India
// signal, so "India cricketer scores century" is Sports, not India
// (audit 31 Dec 2026). MP and Politics stay ahead: local/political
// subject matter is the sub-brand / Political Reports core.
const CATEGORY_PRIORITY = [
  "Madhya Pradesh", "Politics", "Sports", "Entertainment",
  "Business", "Technology", "World", "India", "Opinion",
];
function rankSignals(signals, exclude = null) {
  return Object.entries(signals)
    .filter(([cat]) => cat !== exclude)
    .sort((a, b) => b[1] - a[1] ||
      CATEGORY_PRIORITY.indexOf(a[0]) - CATEGORY_PRIORITY.indexOf(b[0]));
}

// Resolve a cluster's category from its forced feed category (if any),
// MP keywords, headline signals and the source hint, per the rules above.
export function resolveCategory({ text, forced = null, hint = "India" }) {
  const signals = categorySignals(text);
  const mpSignal = signals["Madhya Pradesh"] > 0;
  // MP geography beats almost everything: MP feeds are genuinely local
  // (Hindi headlines match no English list), and an MP political story
  // is an MP Reports story first. Two audit-proven exceptions
  // (31 Dec 2026):
  // - an MP-feed item with NO MP place signal but a strong other-place
  //   signal is not MP news (Rajasthan panchayat elections and a
  //   Rajasthan drug seizure arrived via MP feeds labelled MP);
  // - a section-feed story whose own subject signal is strong and
  //   whose only MP signal is a passing city mention stays in its
  //   section (an Indore-born cricketer's IPL century is Sports).
  if (forced === "Madhya Pradesh" && !mpSignal) {
    const contrary = rankSignals(signals, "Madhya Pradesh")[0];
    if (contrary && contrary[1] >= STRONG_CONTRARY_HITS) return contrary[0];
    return "Madhya Pradesh";
  }
  if (mpSignal) {
    const subjectSections = ["Sports", "Entertainment", "Business", "Technology"];
    if (forced && subjectSections.includes(forced) &&
        (signals[forced] || 0) >= 3 && signals["Madhya Pradesh"] <= 1) {
      return forced;
    }
    return "Madhya Pradesh";
  }
  // Strong politics signal overrides a section feed's forced label
  // (Priyanka Gandhi via the Technology feed is Politics, not Tech).
  if (forced !== "Politics" &&
      signals.Politics >= STRONG_CONTRARY_HITS &&
      signals.Politics > (forced ? signals[forced] || 0 : 0)) {
    return "Politics";
  }
  if (forced && CATEGORIES.includes(forced)) {
    // A strong contrary signal overrules the section feed when it
    // outweighs the forced category's own supporting keywords
    // (Serbian explosives via Business; a dividend story via World).
    // An equal-or-weaker contrary signal does not: the feed is
    // section-specific and its label stands.
    const contrary = rankSignals(signals, forced)[0];
    if (contrary && contrary[1] >= STRONG_CONTRARY_HITS &&
        contrary[1] > (signals[forced] || 0)) return contrary[0];
    return forced;
  }
  const best = rankSignals(signals)[0];
  if (best && best[1] > 0) return best[0];
  return guessCategory(text, CATEGORIES.includes(hint) ? hint : "India");
}

// Last category guardrail, applied to the drafted English headline
// before a draft enters the queue (31 Dec 2026). The cluster category
// stays authoritative unless the headline itself clearly belongs to
// another section: no supporting signal for its own category plus a
// strong contrary signal, or a contrary signal that overwhelms its
// own. MP geography in the headline protects an MP label, and a
// headline with a clear MP place signal is pulled into MP unless its
// own subject signal is strong. Borderline cases keep the cluster
// category for the editor to judge — this only fixes clear misses.
export function validateDraftCategory(headline, category) {
  if (!CATEGORIES.includes(category)) {
    const anySignal = Object.values(categorySignals(headline)).some((v) => v > 0);
    return anySignal ? resolveCategory({ text: headline, hint: "India" }) : "India";
  }
  const signals = categorySignals(headline);
  const own = signals[category] || 0;
  if (category === "Madhya Pradesh" && signals["Madhya Pradesh"] > 0) {
    return category;
  }
  if (category !== "Madhya Pradesh" &&
      ((signals["Madhya Pradesh"] >= 2 && own < 3) ||
       (signals["Madhya Pradesh"] >= 1 && own < 2))) {
    return "Madhya Pradesh";
  }
  const contrary = rankSignals(signals, category)[0];
  if (!contrary) return category;
  if (own === 0 && contrary[1] >= 2) return contrary[0];
  if (contrary[1] >= 4 && contrary[1] > own + 2) return contrary[0];
  return category;
}

export function clusterItems(items) {
  const clusters = [];
  for (const item of items) {
    const tokens = titleTokens(item.title);
    // Match against every headline already in the cluster, not just the
    // lead: outlets word the same event very differently, and a later
    // headline often bridges two phrasings the lead alone would miss.
    const match = clusters.find((c) =>
      c.items.some((other) => sameEventTokens(tokens, titleTokens(other.title))));
    if (match) match.items.push(item);
    else clusters.push({ lead: item, items: [item] });
  }
  return clusters.map((c) => {
    const byUrl = new Map();
    for (const it of c.items) {
      if (!byUrl.has(it.url)) byUrl.set(it.url, { name: it.sourceName, url: it.url });
    }
    const sources = [...byUrl.values()];
    const domains = new Set(sources.map((s) => {
      try { return new URL(s.url).hostname.replace(/^www\./, ""); } catch { return s.url; }
    }));
    const text = c.items.map((i) => i.title).join(" ");
    const hint = c.lead.categoryHint
      ? c.lead.categoryHint[0].toUpperCase() + c.lead.categoryHint.slice(1).toLowerCase()
      : "India";
    const lowerText = ` ${text.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, " ")} `;
    const mpHits = MP_KEYWORDS.filter((k) => lowerText.includes(` ${k} `)).length;
    const indoreLocal = /\bindore\b/.test(text.toLowerCase()) ||
      text.includes("इंदौर");
    const forced = c.items.find((i) => i.forceCategory)?.forceCategory || null;
    const category = resolveCategory({ text, forced, hint });
    const indiaHits = INDIA_KEYWORDS.filter((k) => text.toLowerCase().includes(k)).length;
    const base = scoreStory({
      publishedAt: c.lead.publishedAt,
      sourceCount: domains.size,
      text,
    });
    const score = Math.max(0, Math.min(100,
      base + Math.min(15, indiaHits * 5) + Math.min(15, mpHits * 8) +
      // Hyper-local boost (31 Dec 2026): an Indore story is the MP
      // sub-brand's home turf, so it ranks ahead of a generic MP item
      // of the same base score. Quality floor / max-5 / dedupe are
      // untouched — this only orders eligible clusters.
      (indoreLocal && category === "Madhya Pradesh" ? 6 : 0) +
      // Section-feed boost only when the forced label survived the
      // headline check; a corrected mislabel earns no boost.
      (forced && category === forced ? 10 : 0)));
    // Hindi (MP feed) headlines slugify to the bare fallback "story",
    // which would collide across clusters and with seen slugs; make the
    // cluster slug unique per story instead.
    const baseSlug = slugify(c.lead.title);
    return {
      lead: c.lead,
      items: c.items,
      sources,
      sourceCount: domains.size,
      crossChecked: domains.size >= 2,
      category,
      score,
      slug: baseSlug === "story" ? `story-${c.lead.hash.slice(-8)}` : baseSlug,
    };
  }).sort((a, b) => b.score - a.score);
}


/* ---------------- quality gate (28 Dec 2026) ----------------
   Only top + recent + publishable news reaches the draft queue.
   Returns { ok, reason } with a stable reason code so run summaries and
   the queue-cleanup script can report why items were skipped. */
const JUNK_PATTERNS = [
  ["tutorial", /\bhow to\b|\btutorial\b|step[- ]by[- ]step|\btips (to|for)\b|\bguide to\b/i],
  ["listicle", /\btop \d+\b|\bbest [^.]{0,40}\bunder\b|\b\d+ (best|ways|things|reasons)\b/i],
  ["astrology", /horoscope|astrology|zodiac|rashifal|numerology/i],
  ["shopping", /\bdeal of the day\b|\bprice drop\b|\bdiscount(ed)? (price|offer)\b|\bbuy (now|online)\b/i],
];
const MINOR_ENTERTAINMENT = /\b(poster|teaser|first look|trailer|birthday wishes|wishes .* on (his|her) birthday|looks stunning|stuns in|shares (a )?(photo|picture|selfie)|spotted at)\b/i;
const OBITUARY = /\b(passes away|passed away|dies|died|death|demise|no more|breathes his last|breathes her last)\b/i;

export function assessQuality(cluster, nowMs = Date.now()) {
  const titles = (cluster.items?.length ? cluster.items : [cluster.lead])
    .map((i) => i.title || i.headline || "").join(" | ");
  const lower = titles.toLowerCase();
  const indiaRelevant = INDIA_KEYWORDS.some((k) => lower.includes(k)) ||
    MP_KEYWORDS.some((k) => lower.includes(k)) ||
    cluster.category === "Madhya Pradesh";
  // Recency: source publishedAt where available. News older than ~2 days
  // is not "recent" for a fresh-news queue, however good it once was.
  const times = (cluster.items?.length ? cluster.items : [cluster.lead])
    .map((i) => Date.parse(i.publishedAt || "")).filter(Number.isFinite);
  const newest = times.length ? Math.max(...times) : null;
  const ageHours = newest ? (nowMs - newest) / 3.6e6 : null;
  if (ageHours !== null && ageHours > 48) return { ok: false, reason: "stale-source" };
  if (ageHours !== null && ageHours > 30 && !cluster.crossChecked) {
    return { ok: false, reason: "old-single-source" };
  }
  for (const [reason, re] of JUNK_PATTERNS) {
    if (re.test(titles)) return { ok: false, reason };
  }
  if (/\[?explainer\]?|\bexplained\b/i.test(titles) && !indiaRelevant) {
    return { ok: false, reason: "foreign-explainer" };
  }
  // Foreign obituaries / minor foreign local news filled the queue
  // (Serbian politics, Paraguay floods, Korean explainers). A major
  // world story is cross-checked or scores high; a single-source minor
  // one does not enter.
  if (OBITUARY.test(titles) && !indiaRelevant && !cluster.crossChecked) {
    return { ok: false, reason: "foreign-obituary" };
  }
  if (cluster.category === "World" && !indiaRelevant &&
      !cluster.crossChecked && (cluster.score || 0) < 75) {
    return { ok: false, reason: "minor-foreign" };
  }
  if (cluster.category === "Entertainment" && MINOR_ENTERTAINMENT.test(titles) &&
      !cluster.crossChecked && (cluster.score || 0) < 80) {
    return { ok: false, reason: "minor-entertainment" };
  }
  // Score floor: MP local news and cross-checked stories get a lower
  // floor (they are the sub-brand / verified core); everything else
  // must be genuinely top-of-the-hour material.
  const floor = cluster.category === "Madhya Pradesh" ? 52
    : cluster.crossChecked ? 55 : 62;
  if ((cluster.score || 0) < floor) return { ok: false, reason: "below-score-floor" };
  if (ageHours === null && !cluster.crossChecked && (cluster.score || 0) < 68) {
    return { ok: false, reason: "undated-weak" };
  }
  return { ok: true, reason: "ok" };
}

export function applyQualityGate(clusters, nowMs = Date.now()) {
  const kept = [];
  const reasons = {};
  for (const cluster of clusters) {
    const verdict = assessQuality(cluster, nowMs);
    if (verdict.ok) kept.push(cluster);
    else reasons[verdict.reason] = (reasons[verdict.reason] || 0) + 1;
  }
  return { kept, qualitySkipped: clusters.length - kept.length, reasons };
}

// Pick the run's drafts as DISTINCT events, and keep events already in
// the queue/published from re-entering under a new headline.
//
// Cross-run memory without a schema change: poll_seen already returns
// recent draft+story slugs, and a slug is just the headline's tokens
// ("india-pakistan-summon-diplomats-border-gunfire"), so token-comparing
// candidates against slug tokens catches reworded repeats. Recent
// published headlines (public REST read) are compared the same way.
// ALL returned slugs/headlines are compared (published + pending +
// rejected drafts), so a story already posted or queued never re-enters
// under another newspaper's wording on a later day. The numeric/action
// guards in sameEventTokens keep genuinely new developments eligible.
const SEEN_SLUG_LIMIT = 4000; // all published + pending + rejected slugs/headlines poll_seen returns

export function selectDistinctClusters(clusters, {
  seenSlugs = new Set(),
  seenHeadlines = [],
  max = MAX_DRAFTS_PER_RUN,
} = {}) {
  const seenTokenSets = [
    ...[...seenSlugs].slice(0, SEEN_SLUG_LIMIT)
      .map((slug) => titleTokens(String(slug).replace(/-/g, " "))),
    ...seenHeadlines.map((h) => titleTokens(h)),
  ].filter((s) => s.size >= 3);
  // First pass: eligible = distinct events not already queued/published,
  // in score order (clusters arrive sorted by score).
  const eligible = [];
  const eligibleTokenSets = [];
  let duplicatesSkipped = 0;
  for (const cluster of clusters) {
    if (seenSlugs.has(cluster.slug)) { duplicatesSkipped += 1; continue; }
    const itemTokenSets = cluster.items.map((i) => titleTokens(i.title));
    const isDuplicate = itemTokenSets.some((tokens) =>
      seenTokenSets.some((seen) => sameEventTokens(tokens, seen)) ||
      eligibleTokenSets.some((chosen) => sameEventTokens(tokens, chosen)));
    if (isDuplicate) { duplicatesSkipped += 1; continue; }
    eligible.push(cluster);
    eligibleTokenSets.push(...itemTokenSets);
  }
  // Category diversity guarantee. Pure top-by-score selection starved
  // MP Reports: MP feeds fetch ~30 items a run, but single-source local
  // stories never outscore cross-checked national ones, so MP had zero
  // stories.
  const selected = [];
  // Reserve 1 slot for the best fresh Madhya Pradesh cluster (of max 5;
  // round-robin below can still add a second MP story on merit).
  for (const cluster of eligible) {
    if (selected.length >= Math.min(1, max)) break;
    if (cluster.category === "Madhya Pradesh") selected.push(cluster);
  }
  // Fill the rest round-robin by category: one story per section first
  // (in score order), then a second per section, and so on — so the
  // editor's queue spreads across sub-brands instead of 10 India stories.
  const rest = eligible.filter((c) => !selected.includes(c));
  const perCategory = new Map();
  for (const c of selected) perCategory.set(c.category, (perCategory.get(c.category) || 0) + 1);
  while (selected.length < max) {
    const round = Math.min(...rest.filter((c) => !selected.includes(c)).map((c) => perCategory.get(c.category) || 0));
    let progressed = false;
    for (const cluster of rest) {
      if (selected.length >= max) break;
      if (selected.includes(cluster)) continue;
      if ((perCategory.get(cluster.category) || 0) <= round) {
        selected.push(cluster);
        perCategory.set(cluster.category, (perCategory.get(cluster.category) || 0) + 1);
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  // Report/draft in score order regardless of reservation order.
  selected.sort((a, b) => b.score - a.score);
  return { selected, duplicatesSkipped };
}

/* ---------------- Supabase RPC ----------------
   DB access goes through SECURITY DEFINER functions (pipeline/poll-rpc.sql)
   called with the publishable key — public by design, same key as
   assets/js/config.js. The cron secret is verified inside the functions
   against its stored sha256 hash, so no service-role/secret key is needed
   in Vercel. */

const DEFAULT_SUPABASE_URL = "https://nkmyiszaxslfbiomquic.supabase.co";
const DEFAULT_PUBLISHABLE_KEY = "sb_publishable_qFomC65d3orSqw38NN9KLw_c_-umWAQ";

function supabaseRpc(env) {
  const url = (env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/$/, "");
  const key = (env.SUPABASE_PUBLISHABLE_KEY || DEFAULT_PUBLISHABLE_KEY).trim();
  const secret = env.CRON_SECRET || "";
  const headers = { apikey: key, "Content-Type": "application/json" };
  async function rpc(fn, args) {
    return fetchJson(`${url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers,
      body: JSON.stringify(args),
    }, 10000);
  }
  return {
    configured: Boolean(url && key && secret),
    async loadSeen() {
      // Recent published headlines via the public REST read (RLS allows
      // reading published stories) for same-event dedupe. Fail-soft:
      // slug-token comparison still applies if this read fails.
      /* Egress fix 2026-12-28: poll_seen already returns published +
         draft headlines; the extra REST read of 1000 headlines every
         30 min (~92KB x 48/day) was pure duplicate egress. */
      const data = await rpc("poll_seen", { p_secret: secret });
      // Newer poll_seen also returns pending+rejected draft headlines;
      // older deployments return none, so merge fail-soft. ALL of them
      // are compared — no last-50 slice (that slice let already-posted
      // stories re-enter days later under new wording).
      const rpcHeadlines = Array.isArray(data?.headlines) ? data.headlines : [];
      return {
        hashes: new Set(data?.hashes || []),
        slugs: new Set(data?.slugs || []),
        headlines: [...new Set(rpcHeadlines)],
      };
    },
    async insertCandidateDraft(candidate, draft) {
      return rpc("poll_insert", {
        p_secret: secret,
        p_candidate: candidate,
        p_draft: draft,
      });
    },
  };
}


/* ---------------- Gemini drafting ---------------- */

const DRAFT_PROMPT = `You are a newsroom drafting assistant for The Reports, an Indian digital news portal.
Write an ORIGINAL pending-editor-review news draft using ONLY the headline-level facts supplied.
Strict rules:
- Never copy sentences or phrasing from the supplied material; write entirely in your own words.
- Never invent facts, quotes, numbers, names, dates or outcomes. If the facts are thin or uncertain, say what is not yet known and attribute claims ("according to reports", naming the outlet where given).
- Neutral, serious newspaper tone. No sensationalism, no clickbait.
- Source headlines may be in Hindi (e.g. Madhya Pradesh local feeds): translate the facts faithfully and write the article in English. Use the supplied category_hint as the category.
- Write a FULL news article: 5-6 substantial body paragraphs (at least 1000 characters of body text in total), structured as: (1) lead paragraph with the key development, (2-3) the reported details with attribution, (4) background/context from the supplied facts, (5) reactions, significance or what happens next / what is not yet known. Never submit a 2-3 line summary as the body. Where facts are thin, expand with attributed context and clearly flagged uncertainty — never invented detail.
- Do NOT add any note about verification status, drafting process or sources at the end; end with the news itself.
- image_prompt: an editorial ILLUSTRATION concept only, no real people, no recognisable faces, no text, never a fake photograph of a real event.
Reply with ONLY valid JSON in exactly this shape:
{"headline":"...","summary":"2-3 sentences","body":["para1","para2","para3","para4","para5","para6"],"category":"India|Madhya Pradesh|Politics|World|Business|Technology|Sports|Entertainment|Opinion","slug":"kebab-case","meta_title":"<=60 chars","meta_description":"<=155 chars","tags":["..."],"image_prompt":"..."}`;

export function validateDraft(raw, cluster) {
  if (!raw || typeof raw !== "object") throw new Error("Gemini returned no draft object");
  const headline = String(raw.headline || "").trim();
  const summary = String(raw.summary || "").trim();
  const rawBody = typeof raw.body === "string" ? raw.body.split(/\n\s*\n/) : (Array.isArray(raw.body) ? raw.body : []);
  const body = rawBody
    .map((p) => String((p && typeof p === "object" ? (p.p ?? p.text ?? "") : p) || "").trim())
    .filter(Boolean)
    .filter((p) => !/(pending (editor|formal editor) verification|based on the linked sources|compiled (directly )?from external media sources|drafted with AI assistance)/i.test(p))
    .slice(0, 8);
  if (!headline || !summary || !body.length) throw new Error("Gemini draft missing headline/summary/body");
  const bodyChars = body.reduce((n, p) => n + p.length, 0);
  if (body.length < 5 || bodyChars < 1000) {
    const err = new Error(
      `Gemini draft body too short (${body.length} paragraphs, ${bodyChars} chars; need >=5 paragraphs and >=1000 chars)`);
    err.code = "DRAFT_TOO_SHORT";
    throw err;
  }
  // The cluster category is authoritative: it comes from the feed/
  // headline-signal resolution above (incl. the reserved MP slot), and
  // letting Gemini relabel would reintroduce exactly the mislabels that
  // resolution fixes. Gemini is told the same category as category_hint.
  const clusterCategory = CATEGORIES.includes(cluster.category) ? cluster.category
    : (CATEGORIES.includes(raw.category) ? raw.category : "India");
  // Clear-miss guardrail on the drafted headline (see
  // validateDraftCategory); borderline drafts keep the cluster label.
  const category = validateDraftCategory(headline, clusterCategory);
  const tags = (Array.isArray(raw.tags) ? raw.tags : [])
    .map((t) => String(t).trim()).filter(Boolean).slice(0, 8);
  return {
    headline: headline.slice(0, 220),
    summary: summary.slice(0, 600),
    body,
    category,
    slug: slugify(raw.slug || headline),
    meta_title: String(raw.meta_title || `${headline} | The Reports`).slice(0, 60),
    meta_description: String(raw.meta_description || summary).slice(0, 155),
    tags: tags.length ? tags : [category, "The Reports"],
    image_prompt: String(raw.image_prompt ||
      "Editorial illustration related to the story topic, muted newspaper ink tones, no text, no real people").slice(0, 500),
  };
}

// Model availability varies by API key/project (newer keys can 404 on a
// model name that works elsewhere) and the working model can return 503
// UNAVAILABLE under high demand or simply time out, so on 404/503/timeout
// walk this fallback list of current free-tier models. (gemini-1.5-flash
// was removed 19 Dec 2026: it 404s on v1beta for this key/project, and as
// the last fallback its error masked the real per-model failures. On
// 20 Dec 2026 Google reported the 2.5/2.0 families are no longer available
// to new users and recommended gemini-3.5-flash-lite / gemini-3.8-flash,
// so those lead the list, with the rolling -latest aliases behind them.)
// Other errors (auth, quota, bad request) would fail identically on every
// model, so they surface immediately — but still with earlier models'
// errors attached, so one failure never masks another.
const GEMINI_FALLBACK_MODELS = [
  "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
];

export function geminiModels(env) {
  const configured = (env.GEMINI_MODEL || "").trim();
  // Ignore stale overrides from retired families: 1.5 is gone from v1beta
  // and 2.5/2.0 are no longer available to new users (Google, 20 Dec 2026).
  const retired = /^gemini-(1\.5|2\.0|2\.5)/.test(configured);
  const primary = configured && !retired
    ? configured
    : "gemini-3.5-flash-lite";
  return [...new Set([primary, ...GEMINI_FALLBACK_MODELS])];
}

// Per-call Gemini timeouts: 25s for the first model tried (gemini-flash-
// latest timed out at 12s on 20 Dec 2026, so the lead model gets real
// headroom), 12s for each fallback, all capped by the 45s run budget
// below so a run stays inside the 60s function limit even when several
// drafts are generated in parallel and models are overloaded. Env
// overrides exist for tests/tuning only.
const GEMINI_TIMEOUT_MS = 18000;
const GEMINI_FALLBACK_TIMEOUT_MS = 8000;
// A 503 is often transient high demand, so the same model gets one retry
// after a short pause — but only while the run's time budget (well inside
// the 60s function limit, leaving room for the DB insert) still allows a
// meaningful attempt. Env overrides exist for tests/tuning only.
const GEMINI_503_RETRY_DELAY_MS = 1500;
const GEMINI_BUDGET_MS = 30000;
const GEMINI_MIN_RETRY_MS = 5000;

function timeoutFromEnv(env, name, fallback) {
  const n = Number.parseInt(env[name] || "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function delayFromEnv(env, name, fallback) {
  const n = Number.parseInt(env[name] || "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// "gemini-3.5-flash-lite: HTTP 503 ...; gemini-3.8-flash: HTTP 404 ..."
// Every model tried contributes its own status, so the final error string
// shows the whole picture instead of only the last model's failure.
function formatModelErrors(attemptErrors) {
  return attemptErrors.map((e) => `${e.model}: ${e.message}`).join("; ");
}

// Shared across one run's parallel drafts: once a model succeeds it is
// reused for the remaining drafts, and models that 404/503/time out in
// this run are not re-probed (a fresh run starts with a clean state).
export function createModelState() {
  return { workingModel: null, deadModels: new Set() };
}

function isModelFallbackError(err) {
  return err?.status === 404 || err?.status === 503 ||
    err?.code === "ETIMEDOUT" || err?.name === "AbortError";
}

export async function generateDraft(env, cluster, modelState = createModelState(), runDeadline = null) {
  const facts = cluster.items.map((i) => ({
    headline: i.title,
    metadata_summary: i.description,
    source: i.sourceName,
    url: i.url,
    published: i.publishedAt,
  }));
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: DRAFT_PROMPT }] },
    contents: [{
      role: "user",
      parts: [{ text: JSON.stringify({ category_hint: cluster.category, cross_checked: cluster.crossChecked, sources: facts }) }],
    }],
    generationConfig: { temperature: 0.25, maxOutputTokens: 1800, responseMimeType: "application/json" },
  });
  const models = geminiModels(env);
  // Start from the model already proven to work in this run, if any.
  let queue = modelState.workingModel
    ? [modelState.workingModel, ...models.filter((m) => m !== modelState.workingModel)]
    : [...models];
  const attempted = new Set();
  const attemptErrors = []; // one entry per failed model, for the final error
  let lastErr = null;
  let callCount = 0;
  const ownDeadline = Date.now() + timeoutFromEnv(env, "GEMINI_BUDGET_MS", GEMINI_BUDGET_MS);
  const deadline = runDeadline ? Math.min(ownDeadline, runDeadline) : ownDeadline;
  const retryDelayMs = delayFromEnv(env, "GEMINI_503_RETRY_DELAY_MS", GEMINI_503_RETRY_DELAY_MS);
  while (queue.length) {
    let model = queue.shift();
    if (modelState.deadModels.has(model) || attempted.has(model)) continue;
    // A parallel draft may have found the working model while this one was
    // walking fallbacks — jump straight to it instead of probing further.
    const working = modelState.workingModel;
    if (working && working !== model && !attempted.has(working) && !modelState.deadModels.has(working)) {
      queue = [model, ...queue.filter((m) => m !== working)];
      model = working;
    }
    if (attemptErrors.length && Date.now() >= deadline) break; // budget spent
    attempted.add(model);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    // One retry on 503 (transient high demand) if the time budget allows.
    let data = null;
    let modelErr = null;
    let retried503 = false;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      callCount += 1;
      const baseTimeoutMs = callCount === 1
        ? timeoutFromEnv(env, "GEMINI_TIMEOUT_MS", GEMINI_TIMEOUT_MS)
        : timeoutFromEnv(env, "GEMINI_FALLBACK_TIMEOUT_MS", GEMINI_FALLBACK_TIMEOUT_MS);
      const remainingMs = deadline - Date.now();
      const timeoutMs = remainingMs > 0
        ? Math.max(1, Math.min(baseTimeoutMs, remainingMs))
        : baseTimeoutMs;
      try {
        data = await fetchJson(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body,
        }, timeoutMs);
        modelErr = null;
        break;
      } catch (err) {
        modelErr = err;
        const canRetry503 = err?.status === 503 && attempt === 0 &&
          Date.now() + retryDelayMs + GEMINI_MIN_RETRY_MS < deadline;
        if (!canRetry503) break;
        retried503 = true;
        if (retryDelayMs > 0) await sleep(retryDelayMs);
      }
    }
    if (modelErr) {
      const note = retried503 ? " (503 retried once)" : "";
      if (!isModelFallbackError(modelErr)) {
        // Auth/quota/bad request: fallback won't help, but keep any earlier
        // models' failures visible instead of masking them.
        if (!attemptErrors.length) throw modelErr;
        throw new Error(
          `Gemini failed (${formatModelErrors(attemptErrors)}; ${model}: ${modelErr.message}${note})`);
      }
      modelState.deadModels.add(model);
      if (modelState.workingModel === model) modelState.workingModel = null;
      attemptErrors.push({ model, message: `${modelErr.message}${note}` });
      lastErr = modelErr;
      continue;
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    if (!text) {
      const err = new Error("Gemini returned empty response");
      if (!attemptErrors.length) throw err;
      throw new Error(`Gemini failed (${formatModelErrors(attemptErrors)}; ${model}: ${err.message})`);
    }
    try {
      const draft = validateDraft(JSON.parse(text), cluster);
      modelState.workingModel = model; // cache for the rest of this run
      return draft;
    } catch (err) {
      // A stub-length article is not publishable: retry on the next model
      // instead of inserting a 2-line draft into the editor queue.
      if (err?.code !== "DRAFT_TOO_SHORT") {
        if (!attemptErrors.length) throw err;
        throw new Error(`Gemini failed (${formatModelErrors(attemptErrors)}; ${model}: ${err.message})`);
      }
      attemptErrors.push({ model, message: err.message });
      lastErr = err;
      continue;
    }
  }
  if (!attemptErrors.length) {
    // Every model was already marked dead by a parallel draft in this run.
    throw new Error(
      `Gemini unavailable on all models (tried ${models.join(", ")}): ` +
      `all models already failed earlier in this run (${[...modelState.deadModels].join(", ") || "none recorded"})`);
  }
  throw new Error(lastErr?.code === "DRAFT_TOO_SHORT" &&
      attemptErrors.every((e) => /too short/.test(e.message))
    ? `Gemini draft too short on all models: ${formatModelErrors(attemptErrors)}`
    : `Gemini unavailable on all models: ${formatModelErrors(attemptErrors)}`);
}

// Run async work with a concurrency cap, preserving input order and
// settling every item (one failure never sinks the batch).
export async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next; next += 1;
      try { results[i] = { status: "fulfilled", value: await fn(items[i], i) }; }
      catch (reason) { results[i] = { status: "rejected", reason }; }
    }
  }
  await Promise.all(Array.from(
    { length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return results;
}

/* ---------------- handler ---------------- */

function send(res, status, body) {
  res.status(status).json(body);
}

export async function runPoll({ env = process.env, dryRun = false } = {}) {
  const newsKey = env.NEWS_API_KEY || env.CURRENTS_API_KEY || "";
  // Currents key is optional now: RSS feeds alone can feed a run.
  const db = supabaseRpc(env);
  if (!db.configured) throw Object.assign(new Error("CRON_SECRET is not configured"), { status: 500 });
  if (!dryRun && !env.GEMINI_API_KEY) throw Object.assign(new Error("GEMINI_API_KEY is not configured"), { status: 500 });

  // Discovery sources, all fetched in parallel; one failing does not
  // sink the run. Currents: 3 calls/run (~144/day at 30-min schedule,
  // inside the 250/day free quota). RSS: 7 publisher feeds, no key/quota.
  // GNews/NewsData: only when their env keys are configured later.
  const feedErrors = [];
  const sourceCounts = {};
  const jobs = [];
  if (newsKey) {
    const currentsFeeds = [
      ["latest-news", "https://api.currentsapi.services/v1/latest-news?language=en"],
      ["search-india", `https://api.currentsapi.services/v1/search?keywords=${encodeURIComponent("India")}&language=en`],
      ["search-madhya-pradesh", `https://api.currentsapi.services/v1/search?keywords=${encodeURIComponent("Madhya Pradesh Indore Bhopal")}&language=en`],
    ];
    for (const [id, url] of currentsFeeds) {
      jobs.push({
        id,
        run: async () => normaliseCurrents(await fetchJson(url, {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${newsKey.trim()}`,
            "User-Agent": "thereports-newsroom/1.0",
          },
        }, 12000)),
      });
    }
  }
  for (const feed of RSS_FEEDS) {
    jobs.push({
      id: feed.id,
      run: async () => parseRssFeed(await fetchText(feed.url, {
        headers: {
          Accept: "application/rss+xml, application/atom+xml, text/xml, */*",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36", // PIB 403s bot UAs
        },
      }, 10000), feed),
    });
  }
  if ((env.GNEWS_API_KEY || "").trim()) {
    jobs.push({
      id: "gnews",
      run: async () => normaliseGNews(await fetchJson(
        `https://gnews.io/api/v4/top-headlines?country=in&lang=en&max=10&apikey=${encodeURIComponent(env.GNEWS_API_KEY.trim())}`,
        { headers: { Accept: "application/json" } }, 10000)),
    });
  }
  if ((env.NEWSDATA_API_KEY || "").trim()) {
    jobs.push({
      id: "newsdata",
      run: async () => normaliseNewsData(await fetchJson(
        `https://newsdata.io/api/1/latest?country=in&language=en&apikey=${encodeURIComponent(env.NEWSDATA_API_KEY.trim())}`,
        { headers: { Accept: "application/json" } }, 10000)),
    });
  }
  const settled = await Promise.allSettled(jobs.map((j) => j.run()));
  const items = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") {
      sourceCounts[jobs[i].id] = r.value.length;
      items.push(...r.value);
    } else {
      feedErrors.push({ feed: jobs[i].id, error: String(r.reason?.message || r.reason) });
    }
  });
  if (!items.length) {
    throw Object.assign(new Error("No discovery source returned usable items"), { status: 502, feedErrors });
  }
  // Cap the candidate pool so clustering stays fast inside the time limit.
  const pool = items.slice(0, MAX_CANDIDATE_POOL);

  const seen = await db.loadSeen();

  const fresh = dedupeItems(pool, seen.hashes);
  const allClusters = clusterItems(fresh);
  const { kept: qualityClusters, qualitySkipped, reasons: qualityReasons } =
    applyQualityGate(allClusters);
  const { selected: clusters, duplicatesSkipped } = selectDistinctClusters(
    qualityClusters,
    { seenSlugs: seen.slugs, seenHeadlines: seen.headlines || [] },
  );

  const summary = {
    ok: true,
    dryRun,
    fetched: pool.length,
    sourceCounts,
    fresh: fresh.length,
    clustersConsidered: allClusters.length,
    qualitySkipped,
    qualityReasons,
    duplicatesSkipped,
    feedErrors,
    drafts: [],
    errors: [],
  };

  if (dryRun) {
    summary.candidates = clusters.map((c) => ({
      headline: c.lead.title,
      category: c.category,
      score: c.score,
      sourceCount: c.sourceCount,
      crossChecked: c.crossChecked,
      sources: c.sources,
    }));
    return summary;
  }

  // Drafts are generated 5-at-a-time: sequentially, 10 drafts x Gemini
  // latency (plus any model fallbacks) would blow the function time
  // limit (504 FUNCTION_INVOCATION_TIMEOUT), while all-10-at-once risks
  // free-tier rate limits. One shared modelState means the first model
  // that works is reused and 404 models are not re-probed.
  const seenHeadlineTokenSets = (seen.headlines || [])
    .map((h) => titleTokens(h)).filter((t) => t.size >= 3);
  const modelState = createModelState();
  // Shared drafting deadline: feeds+seen already spent part of the 60s
  // function budget, so all 10 drafts (5 at a time, two waves) must
  // finish drafting within ~42s, leaving room for DB inserts.
  const runDeadline = Date.now() + 42000;
  const processCluster = async (cluster) => {
    // Draft first: if Gemini fails we skip without marking the story seen,
    // so a later run can retry and the queue stays clean.
    const draft = await generateDraft(env, cluster, modelState, runDeadline);
    // Final guard: Gemini's own headline can land closer to an already
    // published/queued headline than the source wording did. One news,
    // one time — skip the insert if it matches a seen event.
    const draftTokens = titleTokens(draft.headline);
    if (seenHeadlineTokenSets.some((seenSet) => sameEventTokens(draftTokens, seenSet))) {
      throw new Error("draft headline duplicates a published/queued story; skipped");
    }
    // No auto photo (editor removed the system 2026-12-25:
    // "Photo bakwas or irrelevant hai sari" / "Hatao yeh system").
    // Drafts insert with no image; only her manual admin upload
    // (story-images) ever shows. Reserve the slug synchronously (no await between check and add) so
    // parallel drafts cannot claim the same slug.
    let slug = draft.slug;
    if (seen.slugs.has(slug)) slug = `${slug}-${cluster.lead.hash.slice(0, 6)}`;
    seen.slugs.add(slug);

    const inserted = await db.insertCandidateDraft(
      {
        hash: cluster.lead.hash,
        title: cluster.lead.title,
        summary: null, // metadata only; Currents text is not stored
        url: cluster.lead.url,
        category: cluster.category,
        score: cluster.score,
        source_count: cluster.sourceCount,
        published_at: cluster.lead.publishedAt || null,
      },
      {
        status: "pending",
        headline: draft.headline,
        summary: draft.summary,
        body: draft.body,
        category: draft.category,
        author: "The Reports Desk",
        sources: cluster.sources,
        cross_checked: cluster.crossChecked,
        score: cluster.score,
        slug,
        meta_title: draft.meta_title,
        meta_description: draft.meta_description,
        tags: draft.tags,
        image_prompt: draft.image_prompt,
        image_url: null,
        image_caption: null,
        ai_assisted: true,
      },
    );
    if (!inserted?.inserted) {
      throw new Error("candidate already seen; skipped");
    }
    return {
      id: inserted.draft_id || null,
      headline: draft.headline,
      slug,
      category: draft.category,
      score: cluster.score,
      crossChecked: cluster.crossChecked,
      status: "pending",
    };
  };

  const results = await mapWithConcurrency(clusters, DRAFT_CONCURRENCY, processCluster);
  // Report in cluster (score) order regardless of completion order.
  results.forEach((r, i) => {
    if (r.status === "fulfilled") summary.drafts.push(r.value);
    else summary.errors.push({ headline: clusters[i].lead.title, error: String(r.reason?.message || r.reason) });
  });
  summary.inserted = summary.drafts.length;
  return summary;
}

export default async function handler(req, res) {
  try {
    if (req.method && !["GET", "POST"].includes(req.method)) {
      return send(res, 405, { ok: false, error: "Method not allowed" });
    }
    if (!process.env.CRON_SECRET) {
      return send(res, 500, { ok: false, error: "CRON_SECRET is not configured" });
    }
    if (!isAuthorized(req, process.env.CRON_SECRET)) {
      return send(res, 401, { ok: false, error: "Unauthorized" });
    }
    const url = new URL(req.url || "/", "https://thereports.co.in");
    const dryRun = url.searchParams.get("dry") === "1" || url.searchParams.get("dry") === "true";
    const result = await runPoll({ dryRun });
    return send(res, 200, result);
  } catch (err) {
    return send(res, err.status || 500, {
      ok: false,
      error: String(err?.message || "Poll failed"),
      ...(err.feedErrors ? { feedErrors: err.feedErrors } : {}),
    });
  }
}

// Stable fingerprint helper exported for tests/diagnostics (no secrets).
export function fingerprint(text) {
  return createHash("sha256").update(String(text)).digest("hex").slice(0, 12);
}
