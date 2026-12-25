// The Reports — free-licensed story photos (editor decision 2026-12-22).
//
// The editor asked for the photo that matches the headline keywords,
// automatically, without generating images. Google Images results are
// other people's copyrighted photos and must never be scraped or
// hotlinked, so this searches the two big free-license libraries
// instead: Wikimedia Commons and Openverse (both free, no API key).
//
// STRICT relevance, because irrelevant auto photos were rejected before:
// a candidate is accepted only when the main named person/place/entity
// from the headline appears in the image's own title/description/tags.
// No confident match -> no photo at all. Never a generic filler image.
// Only CC0 / public domain / CC BY / CC BY-SA are accepted, and the
// caption always carries the creator credit and license.

const USER_AGENT =
  "TheReportsNewsroom/1.0 (https://www.thereports.co.in; editor@thereports.co.in)";

// Capitalised words that are headline furniture, not a named entity a
// photo could be of. Single generic words never trigger a search.
const GENERIC_WORDS = new Set([
  "the", "a", "an", "india", "indian", "news", "latest", "breaking",
  "live", "update", "updates", "report", "reports", "exclusive",
  "watch", "video", "photos", "photo", "explained", "full", "list",
  "check", "how", "why", "what", "when", "where", "who", "new",
  "first", "top", "big", "major", "key", "day", "days", "week",
  "year", "years", "today", "tomorrow", "yesterday", "monday",
  "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "january", "february", "march", "april", "may", "june", "july",
  "august", "september", "october", "november", "december",
  "government", "minister", "ministers", "court", "police", "officials",
  "official", "sources", "source", "people", "man", "woman", "men",
  "women", "city", "state", "district", "village", "market", "markets",
  "price", "prices", "rate", "rates", "gold", "silver", "sensex",
  "nifty", "shares", "stock", "stocks", "rupee", "weather", "rain",
  "election", "elections", "match", "cricket", "film", "movie",
  "actor", "actress", "team", "player", "players", "school", "college",
  "hospital", "road", "train", "flight", "airport", "station",
]);

// Well-known places/institutions worth a photo search even as a single
// word (a city/landmark photo is relevant; "India" alone is not).
const KNOWN_PLACES = new Set([
  "indore", "bhopal", "jabalpur", "gwalior", "ujjain", "chitrakoot",
  "omkareshwar", "maheshwar", "orchha", "khajuraho", "sanchi",
  "delhi", "mumbai", "bengaluru", "chennai", "kolkata", "hyderabad",
  "pune", "ahmedabad", "jaipur", "lucknow", "patna", "varanasi",
  "ayodhya", "mathura", "haridwar", "rishikesh", "amritsar", "srinagar",
  "guwahati", "bhubaneswar", "raipur", "ranchi", "dehradun", "shimla",
  "manali", "goa", "kochi", "thiruvananthapuram", "coimbatore",
  "madurai", "nagpur", "nashik", "surat", "vadodara", "rajkot",
  "kanpur", "agra", "meerut", "ludhiana", "chandigarh", "mysuru",
  "lok sabha", "rajya sabha", "supreme court", "rashtrapati bhavan",
  "india gate", "taj mahal", "red fort", "gateway of india",
]);

// States/regions: a random photo from somewhere in the state is the
// irrelevant-photo problem, so these are only a last resort.
const KNOWN_REGIONS = new Set([
  "madhya pradesh", "uttar pradesh", "maharashtra", "gujarat",
  "rajasthan", "karnataka", "kerala", "tamil nadu", "west bengal",
  "bihar", "punjab", "haryana", "assam", "odisha", "jharkhand",
  "chhattisgarh", "uttarakhand", "himachal pradesh", "andhra pradesh",
  "telangana", "jammu", "kashmir", "ladakh",
]);

const KNOWN_ENTITIES = [
  "air india", "indian railways", "reserve bank of india", "state bank of india",
  "bcci", "isro", "ipl", "psl", "lok sabha", "rajya sabha", "supreme court",
  "high court", "madhya pradesh high court", "delhi high court",
];

// Headline verbs/common nouns: Gemini headlines are Title Case, so a
// capitalised run is usually Name + Verb + Nouns. Split runs on these.
const PHRASE_BREAKERS = new Set([
  ...GENERIC_WORDS,
  "questions", "question", "meets", "meet", "meeting", "faces", "face",
  "registers", "register", "approves", "approve", "approved", "falls",
  "fall", "rises", "rise", "says", "said", "announces", "announced",
  "launches", "launched", "opens", "opened", "closes", "wins", "won",
  "loses", "lost", "dies", "died", "dead", "killed", "arrested",
  "visits", "visited", "arrives", "arrived", "leaves", "left",
  "returns", "returned", "joins", "joined", "quits", "resigns",
  "resigned", "appointed", "elected", "defeats", "beats", "hits",
  "seeks", "seek", "demands", "demand", "urges", "warns", "warned",
  "calls", "called", "slams", "praises", "backs", "opposes",
  "supports", "orders", "ordered", "directs", "allows", "bans",
  "banned", "starts", "begins", "ends", "holds", "held", "gets",
  "gives", "takes", "makes", "made", "sets", "puts", "brings",
  "cabinet", "crisis", "deal", "trade", "works", "work", "project",
  "projects", "scheme", "plan", "plans", "policy", "report", "probe",
  "case", "court", "order", "notice", "talks", "summit", "visit",
  "tour", "rally", "protest", "strike", "attack", "blast", "fire",
  "accident", "crash", "death", "toll", "booking", "advance",
  "strong", "record", "historic", "massive", "huge", "major",
  "development", "growth", "summer", "winter", "monsoon", "approaches",
  "named", "captain", "announce", "squad", "vary", "across", "remain",
  "return", "expansion", "foggy", "christmas", "morning", "evening",
  "night", "advance", "record", "faces", "staggering", "comprehensive",
  "unchanged", "fuel", "points", "early", "water", "king", "parliament", "cities",
  "metro", "line", "triggers", "disagreement", "legislators", "among",
  "ahead", "amid", "over", "after", "before", "during", "against",
  "with", "without", "from", "into", "under", "between", "among",
]);

function normalise(text) {
  return String(text || "")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

// Extract candidate named entities from a headline: capitalised phrases
// (people, places, organisations), known places, and tags that actually
// appear in the headline. Ranked: multi-word names first (most specific
// photo match), then known places, then single proper nouns.
export function extractEntities(headline, tags = []) {
  const text = String(headline || "");
  const found = new Map(); // normalised -> {name, score}
  const add = (name, score) => {
    const clean = String(name || "").replace(/\s+/g, " ").trim();
    const key = normalise(clean);
    if (!key || key.length < 3) return;
    const words = key.split(" ");
    if (words.every((w) => GENERIC_WORDS.has(w))) return;
    if (words.length === 1 && GENERIC_WORDS.has(words[0]) &&
        !KNOWN_PLACES.has(key)) return;
    const prev = found.get(key);
    if (!prev || score > prev.score) found.set(key, { name: clean, score });
  };

  // Capitalised phrases: "Rahul Gandhi", "Madhya Pradesh High Court".
  // A phrase at the very start of the headline counts too (names lead
  // headlines), but a lone sentence-initial common word does not.
  const phraseRe = /\b(?:[A-Z][a-z]+(?:['’-][A-Z]?[a-z]+)?|[A-Z]{2,})(?:\s+(?:of|the|de|van|von)\s+(?:[A-Z][a-z]+|[A-Z]{2,})|\s+(?:[A-Z][a-z]+(?:['’-][A-Z]?[a-z]+)?|[A-Z]{2,}))*\b/g;
  for (const match of text.matchAll(phraseRe)) {
    const words = match[0].trim().split(/\s+/);
    // Split the capitalised run on verbs/generic words, keeping each
    // specific sub-phrase: "Rahul Gandhi Questions Government" ->
    // "Rahul Gandhi"; "Cabinet Meets in Chitrakoot" -> "Chitrakoot".
    let run = [];
    const flush = () => {
      if (run.length >= 2) {
        const key = normalise(run.join(" "));
        if (KNOWN_PLACES.has(key)) add(run.join(" "), 85);
        else if (KNOWN_REGIONS.has(key)) { /* region: skip */ }
        else add(run.join(" "), 100 + run.length * 5);
      }
      else if (run.length === 1) {
        const key = normalise(run[0]);
        if (KNOWN_PLACES.has(key)) add(run[0], 85);
        else if (KNOWN_REGIONS.has(key)) { /* region: skip */ }
        else if (match.index > 0 || words.length > 1) add(run[0], 40);
      }
      run = [];
    };
    for (const word of words) {
      const key = normalise(word);
      if (PHRASE_BREAKERS.has(key) && !KNOWN_PLACES.has(key)) flush();
      else run.push(word);
    }
    flush();
  }

  const hay0 = ` ${normalise(text)} `;
  for (const e of KNOWN_ENTITIES) {
    if (hay0.includes(` ${e} `)) add(e.replace(/\b\w/g, (c) => c.toUpperCase()), 95);
  }
  // Known places mentioned anywhere, any capitalisation.
  const hay = ` ${normalise(text)} `;
  for (const place of KNOWN_PLACES) {
    if (hay.includes(` ${place} `)) {
      add(place.replace(/\b\w/g, (c) => c.toUpperCase()), 85);
    }
  }
  // Regions deliberately not added: see KNOWN_REGIONS note.

  // Tags are only trusted when they literally appear in the headline
  // (the drafting model must not invent a photo subject).
  for (const tag of tags || []) {
    const t = String(tag || "").trim();
    if (t && hay.includes(` ${normalise(t)} `)) {
      add(t, t.includes(" ") ? 90 : 50);
    }
  }

  return [...found.values()]
    .sort((a, b) => b.score - a.score || b.name.length - a.name.length)
    .map((e) => e.name)
    .slice(0, 3);
}

// Strict match: the full entity phrase, or every entity word, must be
// present in the candidate's own title/description/tags text.
export function entityMatches(entity, candidateText) {
  const key = normalise(entity);
  const hay = ` ${normalise(candidateText)} `;
  if (!key) return false;
  if (hay.includes(` ${key} `)) return true;
  const words = key.split(" ").filter((w) => w.length > 2);
  return words.length >= 2 && words.every((w) => hay.includes(` ${w} `));
}

// Titles that are not news photos of the subject.
const REJECT_TITLE = /\b(map|logo|flag|coat of arms|emblem|seal|diagram|chart|graph|screenshot|signature|stamp|coin|banknote|poster|cover|album|book|painting|drawing|sketch|cartoon|illustration|icon|symbol|locator|route|timetable|ticket)\b/i;

const ACCEPTED_LICENSE = /^(cc0|public domain|pd|cc by|cc by-sa)(\s|$)/i;

export function acceptedLicense(name) {
  const n = String(name || "").trim();
  if (/nc|nd|noncommercial|noderiv/i.test(n)) return false;
  return ACCEPTED_LICENSE.test(n);
}

function stripHtml(text) {
  return String(text || "").replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'").replace(/\s+/g, " ").trim();
}

function titleIsProminent(entity, title) {
  const words = normalise(title).split(" ").filter(Boolean);
  return words.length <= 9 || normalise(title).startsWith(normalise(entity));
}

function candidateScore(entity, title, description, width, height) {
  let score = 0;
  if (entityMatches(entity, title)) score += 50;
  if (normalise(title).includes(normalise(entity))) score += 30;
  if (entityMatches(entity, description)) score += 10;
  if (width >= 1200) score += 10; else if (width >= 800) score += 5;
  if (width > height) score += 5; // landscape suits story cards
  const titleWords = normalise(title).split(" ").filter(Boolean).length;
  if (titleWords <= 4) score += 15; else if (titleWords <= 7) score += 8;
  if (normalise(title).startsWith(normalise(entity))) score += 10;
  return score;
}

/* ---------------- Wikimedia Commons ---------------- */

export function parseCommonsResults(payload, entity) {
  const pages = Object.values(payload?.query?.pages || {});
  const out = [];
  for (const page of pages) {
    const info = page?.imageinfo?.[0];
    if (!info) continue;
    const title = String(page.title || "").replace(/^File:/i, "")
      .replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " ");
    const meta = info.extmetadata || {};
    const license = stripHtml(meta.LicenseShortName?.value || "");
    const description = stripHtml(meta.ImageDescription?.value || "");
    const categories = stripHtml(meta.Categories?.value || "");
    const width = Number(info.width || 0);
    const height = Number(info.height || 0);
    if (!/^image\/(jpeg|png|webp)$/.test(info.mime || "")) continue;
    if (!acceptedLicense(license)) continue;
    if (width < 600 || height < 300) continue;
    if (REJECT_TITLE.test(title)) continue;
    if (!titleIsProminent(entity, title)) continue;
    if (!entityMatches(entity, `${title} ${description} ${categories}`)) continue;
    if (!entity.includes(" ") && !entityMatches(entity, title)) continue;
    const artist = stripHtml(meta.Artist?.value || "") || "Wikimedia Commons";
    const url = String(info.thumburl || info.url || "").split("?")[0];
    if (!/^https:\/\/upload\.wikimedia\.org\//.test(url || "")) continue;
    out.push({
      url,
      caption: `Photo: ${artist.slice(0, 80)} / Wikimedia Commons (${license})`,
      source: "Wikimedia Commons",
      entity,
      score: candidateScore(entity, title, description, width, height) + 5,
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

async function searchCommons(entity, fetchImpl, timeoutMs) {
  const params = new URLSearchParams({
    action: "query", format: "json", generator: "search",
    gsrsearch: `intitle:"${entity}"`, gsrnamespace: "6",
    gsrlimit: "20", prop: "imageinfo",
    iiprop: "url|extmetadata|mime|size", iiurlwidth: "1200",
  });
  const res = await fetchImpl(
    `https://commons.wikimedia.org/w/api.php?${params}`,
    { headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`Commons HTTP ${res.status}`);
  return parseCommonsResults(await res.json(), entity);
}

/* ---------------- Openverse ---------------- */

export function parseOpenverseResults(payload, entity) {
  const out = [];
  for (const item of payload?.results || []) {
    const title = String(item.title || "");
    const tags = (item.tags || []).map((t) => t?.name || "").join(" ");
    const licenseBase = { cc0: "CC0", pdm: "Public domain",
      by: "CC BY", "by-sa": "CC BY-SA" }[String(item.license || "").toLowerCase()] || "";
    const licenseName = licenseBase
      ? `${licenseBase}${item.license_version && licenseBase.startsWith("CC BY") ? ` ${item.license_version}` : ""}`
      : "";
    const width = Number(item.width || 0);
    const height = Number(item.height || 0);
    if (!acceptedLicense(licenseName)) continue;
    if (width && width < 600) continue;
    if (height && height < 300) continue;
    if (REJECT_TITLE.test(title)) continue;
    if (!titleIsProminent(entity, title)) continue;
    if (!entityMatches(entity, `${title} ${tags}`)) continue;
    if (!entity.includes(" ") && !entityMatches(entity, title)) continue;
    const url = String(item.url || "");
    if (!/^https:\/\//.test(url)) continue;
    const creator = String(item.creator || "Openverse").trim().slice(0, 80);
    out.push({
      url,
      caption: `Photo: ${creator} / Openverse (${licenseName})`,
      source: "Openverse",
      entity,
      score: candidateScore(entity, title, tags, width, height),
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

async function searchOpenverse(entity, fetchImpl, timeoutMs) {
  const params = new URLSearchParams({
    q: entity, license: "cc0,pdm,by,by-sa", page_size: "20",
    fields: "title,url,creator,license,license_version,width,height,tags",
  });
  const res = await fetchImpl(
    `https://api.openverse.org/v1/images/?${params}`,
    { headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`Openverse HTTP ${res.status}`);
  return parseOpenverseResults(await res.json(), entity);
}

/* ---------------- combined lookup ----------------
   Returns ranked candidates (possibly empty). Tries the most specific
   entity first; only if it yields nothing does it try the next, so a
   story about a person never falls back to a generic place photo when
   a person photo exists, and a generic headline yields no photo. */
export async function findFreeImageCandidates(headline, {
  tags = [],
  fetchImpl = fetch,
  timeoutMs = 4000,
} = {}) {
  const entities = extractEntities(headline, tags);
  for (const entity of entities) {
    const settled = await Promise.allSettled([
      searchCommons(entity, fetchImpl, timeoutMs),
      searchOpenverse(entity, fetchImpl, timeoutMs),
    ]);
    const candidates = settled
      .filter((r) => r.status === "fulfilled")
      .flatMap((r) => r.value)
      .sort((a, b) => b.score - a.score);
    // Dedupe identical URLs within the candidate list.
    const seen = new Set();
    const unique = candidates.filter((c) =>
      !seen.has(c.url) && seen.add(c.url));
    if (unique.length) return { entity, candidates: unique };
  }
  return { entity: entities[0] || null, candidates: [] };
}

/* ---- uniqueness (editor 2026-12-25: "photo unique honi chahiye") ----
   Identity key for an image URL: same Wikimedia file at any thumb
   size, or same URL ignoring query string, is the SAME photo. */
export function imageIdentityKey(url) {
  const u = String(url || "").trim().split("?")[0];
  if (!u) return "";
  const thumb = u.match(/\/thumb\/(.+?)\/\d+px-[^/]+$/);
  if (thumb) return "wikimedia:" + decodeURIComponent(thumb[1]).toLowerCase();
  const up = u.match(/upload\.wikimedia\.org\/wikipedia\/commons\/(.+)$/);
  if (up) return "wikimedia:" + decodeURIComponent(up[1]).toLowerCase();
  return u.toLowerCase();
}

/* First candidate whose photo is not already used; null if every
   relevant candidate is a repeat (leave no photo rather than reuse). */
export function pickUniqueCandidate(candidates, usedKeys) {
  for (const c of candidates || []) {
    const key = imageIdentityKey(c.url);
    if (key && !usedKeys.has(key)) return c;
  }
  return null;
}
