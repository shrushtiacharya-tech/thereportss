// The Reports — news polling pipeline (MVP skeleton, no external deps).
//
// What it does, each run:
//   1. Polls a configurable licensed news API (Currents API by default).
//      We deliberately do NOT scrape Google: Google News RSS is licensed for
//      personal, non-commercial use only. Use a licensed API / publisher feeds.
//   2. Dedupes by title+URL hash against pipeline/.state/seen.json.
//   3. Clusters near-identical headlines from different sources so a story
//      carried by 2+ sources is marked cross-checked.
//   4. Scores stories; only those >= MIN_SCORE become drafts.
//   5. Generates an AI draft (or stub) and writes pipeline/drafts/<id>.json
//      with status "pending" for the editor approval queue.
//      NOTHING is published by this script. Approval is the publishing gate.
//
// Usage:
//   CURRENTS_API_KEY=... node poll-news.mjs           # one poll
//   CURRENTS_API_KEY=... node poll-news.mjs --watch   # poll every POLL_MINUTES
//   node poll-news.mjs --demo                          # offline sample run
//
// Env: see .env.example (NEWS_API_URL can point at any compatible API).
import { mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { storyHash, guessCategory, scoreStory, normaliseItems } from "./lib.mjs";
import { generateDraft } from "./draft-generator.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DRAFTS_DIR = join(HERE, "drafts");
const STATE_DIR = join(HERE, ".state");
const SEEN_FILE = join(STATE_DIR, "seen.json");

const POLL_MINUTES = Number(process.env.POLL_MINUTES || 10);
const MIN_SCORE = Number(process.env.MIN_SCORE || 55);
const MAX_DRAFTS_PER_RUN = Number(process.env.MAX_DRAFTS_PER_RUN || 8);

function apiUrl() {
  if (process.env.NEWS_API_URL) return process.env.NEWS_API_URL;
  const key = process.env.CURRENTS_API_KEY || process.env.NEWS_API_KEY || "";
  const lang = process.env.NEWS_LANGUAGE || "en";
  const country = process.env.NEWS_COUNTRY || "IN";
  // Currents API latest-news endpoint (key via env, never hard-coded).
  return `https://api.currentsapi.services/v1/latest-news?language=${lang}&country=${country}&apiKey=${key}`;
}

async function loadSeen() {
  try { return new Set(JSON.parse(await readFile(SEEN_FILE, "utf8"))); }
  catch { return new Set(); }
}
async function saveSeen(seen) {
  await mkdir(STATE_DIR, { recursive: true });
  // Keep the state file bounded.
  await writeFile(SEEN_FILE, JSON.stringify([...seen].slice(-5000), null, 2));
}

/** Group items whose normalised titles share most significant words. */
function cluster(items) {
  const groups = [];
  const words = (t) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(/\s+/).filter((w) => w.length > 3));
  for (const item of items) {
    const w = words(item.title);
    const group = groups.find((g) => {
      const gw = words(g[0].title);
      const overlap = [...w].filter((x) => gw.has(x)).length;
      return overlap >= Math.min(w.size, gw.size) * 0.6 && overlap >= 3;
    });
    if (group) group.push(item); else groups.push([item]);
  }
  return groups;
}

async function fetchItems(demo) {
  if (demo) {
    // Obviously-placeholder sample data; not real news.
    return normaliseItems({ news: [
      { title: "DEMO: Sample agency story carried by two outlets",
        description: "Placeholder summary used to test clustering and cross-check flags.",
        url: "https://www.thereports.co.in/", author: "Demo Wire A",
        published: new Date().toISOString() },
      { title: "DEMO: Sample agency story carried by two outlets today",
        description: "Placeholder summary from a second outlet for the same sample story.",
        url: "https://www.thereports.co.in/about.html", author: "Demo Wire B",
        published: new Date().toISOString() },
      { title: "DEMO: Single-source sample technology item",
        description: "Placeholder summary for a single-source sample item.",
        url: "https://www.thereports.co.in/contact.html", author: "Demo Wire A",
        published: new Date().toISOString() }
    ]});
  }
  const key = process.env.CURRENTS_API_KEY || process.env.NEWS_API_KEY;
  if (!key && !process.env.NEWS_API_URL) {
    throw new Error("Set CURRENTS_API_KEY (or NEWS_API_URL) in the environment. See .env.example. " +
      "For an offline test run: node poll-news.mjs --demo");
  }
  const res = await fetch(apiUrl(), { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`News API ${res.status}: ${await res.text()}`);
  return normaliseItems(await res.json());
}

export async function pollOnce({ demo = false } = {}) {
  await mkdir(DRAFTS_DIR, { recursive: true });
  const seen = await loadSeen();
  const items = await fetchItems(demo);
  const fresh = items.filter((it) => !seen.has(storyHash(it.title, it.url)));
  console.log(`Polled ${items.length} items, ${fresh.length} new.`);

  const groups = cluster(fresh)
    .map((group) => {
      const lead = group[0];
      const sources = [...new Map(group.map((g) => [g.url, { name: g.sourceName, url: g.url }])).values()];
      const category = guessCategory(lead.title + " " + lead.summary,
        lead.categoryHint ? lead.categoryHint[0].toUpperCase() + lead.categoryHint.slice(1) : "India");
      const score = scoreStory({
        publishedAt: lead.publishedAt, sourceCount: sources.length,
        text: lead.title + " " + lead.summary
      });
      return { lead, sources, category, score };
    })
    .filter((g) => g.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_DRAFTS_PER_RUN);

  let written = 0;
  for (const g of groups) {
    const id = "story-" + storyHash(g.lead.title, g.lead.url);
    const draft = await generateDraft({
      id, title: g.lead.title, summary: g.lead.summary,
      category: g.category, sources: g.sources, score: g.score
    });
    draft.demo = demo || undefined;
    await writeFile(join(DRAFTS_DIR, id + ".json"), JSON.stringify(draft, null, 2));
    written++;
    console.log(`Draft ${id} [${g.category}] score=${g.score} sources=${g.sources.length} ` +
      `crossChecked=${draft.crossChecked} — pending editor approval.`);
  }

  for (const it of items) seen.add(storyHash(it.title, it.url));
  await saveSeen(seen);
  const existing = (await readdir(DRAFTS_DIR)).filter((f) => f.endsWith(".json")).length;
  console.log(`Wrote ${written} new draft(s). ${existing} draft file(s) waiting in pipeline/drafts/.`);
  return written;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const demo = process.argv.includes("--demo");
  const watch = process.argv.includes("--watch");
  await pollOnce({ demo });
  if (watch) {
    console.log(`Watching: polling every ${POLL_MINUTES} minute(s). Ctrl+C to stop.`);
    setInterval(() => pollOnce({ demo }).catch((e) => console.error(e.message)),
      POLL_MINUTES * 60 * 1000);
  }
}
