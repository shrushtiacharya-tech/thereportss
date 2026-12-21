// Offline tests for api/poll-news.js — no real keys, stubbed fetch.
// Run: node --test pipeline/poll-news-endpoint.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import handler, {
  isAuthorized, normaliseCurrents, dedupeItems, clusterItems, validateDraft, runPoll,
  generateDraft, createModelState, geminiModels, selectDistinctClusters, titleTokens,
  sameEventTokens,
} from "../api/poll-news.js";

const now = new Date().toISOString();
const sample = {
  news: [
    { title: "India launches new satellite mission from Sriharikota", description: "ISRO launched a satellite.", url: "https://example-a.com/sat", author: "Wire A", published: now, category: ["india"] },
    { title: "India launches satellite mission from Sriharikota spaceport", description: "A satellite was launched.", url: "https://example-b.com/sat", author: "Wire B", published: now, category: ["india"] },
    { title: "India launches new satellite mission from Sriharikota", description: "duplicate", url: "https://example-a.com/sat", author: "Wire A", published: now },
    { title: "Local council debates park benches", description: "Benches.", url: "https://example-c.com/benches", author: "Wire C", published: now },
  ],
};

test("auth accepts bearer and x-cron-secret, rejects others", () => {
  assert.equal(isAuthorized({ headers: { authorization: "Bearer s3cret" } }, "s3cret"), true);
  assert.equal(isAuthorized({ headers: { "x-cron-secret": "s3cret" } }, "s3cret"), true);
  assert.equal(isAuthorized({ headers: { authorization: "Bearer wrong" } }, "s3cret"), false);
  assert.equal(isAuthorized({ headers: {} }, "s3cret"), false);
  assert.equal(isAuthorized({ headers: { authorization: "Bearer s3cret" } }, ""), false);
});

test("handler rejects unauthenticated requests with 401", async () => {
  process.env.CRON_SECRET = "s3cret";
  let status; let body;
  const res = { status(c) { status = c; return { json(b) { body = b; } }; } };
  await handler({ method: "POST", url: "/api/poll-news", headers: {} }, res);
  assert.equal(status, 401);
  assert.equal(body.ok, false);
});

test("normalise + dedupe drops exact duplicates and seen hashes", () => {
  const items = normaliseCurrents(sample);
  assert.equal(items.length, 4);
  const fresh = dedupeItems(items);
  assert.equal(fresh.length, 3);
  const again = dedupeItems(items, new Set(fresh.map((i) => i.hash)));
  assert.equal(again.length, 0);
});

test("clustering merges same story across sources and flags cross-check", () => {
  const clusters = clusterItems(dedupeItems(normaliseCurrents(sample)));
  const sat = clusters.find((c) => c.lead.title.includes("satellite"));
  assert.ok(sat);
  assert.equal(sat.sourceCount, 2);
  assert.equal(sat.crossChecked, true);
  assert.ok(sat.score > 50);
  assert.equal(clusters[0], sat); // India relevance + cross-check ranks first
});

test("same event worded differently clusters together (border story)", () => {
  // Real queue duplicates from 20 Dec 2026: exact-word matching saw only
  // "india" + "border" in common, so each phrasing became its own draft.
  const titles = [
    "India Summons Pakistani Diplomat Over Armed Intrusion and BSF Border Clash in Punjab",
    "India and Pakistan Summon Respective Diplomats Following Border Gunfire Incident",
    "India Summons Pak Envoy To Take Body After Border Intruder Shot Dead",
    "India and Pakistan Exchange Diplomatic Summons Following Fatal Border Shooting",
    "Sensex rises 400 points as banking stocks rally",
  ];
  const items = titles.map((title, i) => ({
    title, url: `https://source-${i}.example/story`, sourceName: `Source ${i}`,
    publishedAt: now, description: "", hash: `hash-${i}`,
  }));
  const clusters = clusterItems(items);
  assert.equal(clusters.length, 2);
  const border = clusters.find((c) => c.lead.title.includes("Border"));
  assert.equal(border.items.length, 4);
  assert.equal(border.crossChecked, true);
  // Stemming/synonyms underpin the match.
  assert.ok(titleTokens("Summons diplomats").has("summon"));
  assert.ok(sameEventTokens(
    titleTokens("India summons Pakistani envoy"),
    titleTokens("Pakistan diplomat summoned by India"),
  ));
  assert.ok(!sameEventTokens(
    titleTokens("Sensex rises as banking stocks rally"),
    titleTokens("India beat Sri Lanka in ODI decider"),
  ));
});

test("selectDistinctClusters blocks seen events and same-run repeats", () => {
  const mk = (title, i) => ({
    title, url: `https://source-${i}.example/story`, sourceName: `Source ${i}`,
    publishedAt: now, description: "", hash: `hash-${i}`,
  });
  const clusters = clusterItems([
    mk("India and Pakistan Summon Respective Diplomats Following Border Gunfire Incident", 0),
    mk("Sensex rises 400 points as banking stocks rally", 1),
    mk("India beat Sri Lanka by five wickets in ODI decider", 2),
    mk("Monsoon rains lash Mumbai, trains delayed", 3),
  ]);
  // Already queued/published under an earlier slug: border event skipped,
  // the next distinct events fill the run instead.
  const seenSlug = selectDistinctClusters(clusters, {
    seenSlugs: new Set(["india-pakistan-summon-diplomats-border-gunfire"]),
  });
  assert.equal(seenSlug.duplicatesSkipped, 1);
  assert.equal(seenSlug.selected.length, 3); // 4 clusters - 1 seen
  assert.ok(!seenSlug.selected.some((c) => c.lead.title.includes("Border")));
  // Same via a published headline, reworded.
  const seenHeadline = selectDistinctClusters(clusters, {
    seenHeadlines: ["India Summons Pakistani Diplomat Over Border Clash in Punjab"],
  });
  assert.ok(!seenHeadline.selected.some((c) => c.lead.title.includes("Border")));
  // Nothing seen: all 4 distinct events (cap is 10/run now), no skips.
  const clean = selectDistinctClusters(clusters, {});
  assert.equal(clean.selected.length, 4);
  assert.equal(clean.duplicatesSkipped, 0);
});

test("validateDraft enforces shape and category whitelist", () => {
  const cluster = clusterItems(dedupeItems(normaliseCurrents(sample)))[0];
  const draft = validateDraft({
    headline: "Satellite launched", summary: "Summary.", body: [
  "India has launched a new satellite mission from the Satish Dhawan Space Centre at Sriharikota, according to reports from two outlets covering the event, marking another step in the country's expanding space programme and its ambitions in orbit.",
  "The launch vehicle lifted off carrying the satellite towards its intended orbit, with officials monitoring the flight from mission control as the stages separated in sequence and the spacecraft was placed on its planned trajectory, reports said.",
  "Scientists associated with the mission said the satellite is expected to support communications and observation work once it is fully operational, and that initial health checks on the spacecraft would be carried out over the coming days before regular operations begin.",
  "The mission follows a series of recent launches by the Indian Space Research Organisation, which has been increasing the pace of its programme while also preparing for more ambitious human spaceflight and deep-space missions in the years ahead, according to reports.",
  "Reactions to the launch were positive, with officials describing it as a demonstration of India's growing capability in space technology and a boost for the domestic industry that supplies components and services to the programme.",
  "What happens next will depend on the satellite reaching its final orbit and passing its commissioning tests, after which it is expected to enter service; further official updates on its status are awaited.",
  "This report is based on the linked sources and is pending editor verification against the originals before publication.",
],
    category: "Nonsense", slug: "Satellite Launched!", meta_title: "x".repeat(90),
    meta_description: "y".repeat(200), tags: ["ISRO"], image_prompt: "illustration",
  }, cluster);
  assert.equal(draft.category, cluster.category);
  assert.equal(draft.slug, "satellite-launched");
  assert.ok(draft.meta_title.length <= 60);
  assert.ok(draft.meta_description.length <= 155);
  assert.throws(() => validateDraft({ headline: "", summary: "", body: [] }, cluster));
});

test("dry run with stubbed fetch returns candidates and writes nothing", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), body: options.body ? JSON.parse(options.body) : null });
    const payload = String(url).includes("/rpc/poll_seen")
      ? { hashes: [], slugs: [] }
      : sample;
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
  };
  try {
    const result = await runPoll({
      env: { NEWS_API_KEY: "test-key", CRON_SECRET: "cron-test" },
      dryRun: true,
    });
    assert.equal(result.ok, true);
    assert.equal(result.dryRun, true);
    assert.ok(result.candidates.length >= 1);
    assert.ok(calls.some((c) => c.url.includes("/rpc/poll_seen")));
    assert.ok(calls.some((c) => c.url.includes("currentsapi.services"))); // RSS feeds also fetched, errors tolerated
    assert.ok(!calls.some((c) => c.url.includes("poll_insert"))); // dry run writes nothing
    assert.ok(!JSON.stringify(result).includes("test-key"));
    assert.ok(!JSON.stringify(result).includes("cron-test"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("full run inserts candidate + pending draft via stubbed Supabase/Gemini", async () => {
  const originalFetch = globalThis.fetch;
  const posts = [];
  globalThis.fetch = async (url, options = {}) => {
    const u = String(url);
    const reply = (obj) => ({ ok: true, status: 200, text: async () => JSON.stringify(obj) });
    if (u.includes("currentsapi.services")) return reply(sample);
    if (u.includes("generativelanguage.googleapis.com")) {
      return reply({ candidates: [{ content: { parts: [{ text: JSON.stringify({
        headline: "India launches satellite mission from Sriharikota",
        summary: "India has launched a satellite mission, according to reports.",
        body: [
  "India has launched a new satellite mission from the Satish Dhawan Space Centre at Sriharikota, according to reports from two outlets covering the event, marking another step in the country's expanding space programme and its ambitions in orbit.",
  "The launch vehicle lifted off carrying the satellite towards its intended orbit, with officials monitoring the flight from mission control as the stages separated in sequence and the spacecraft was placed on its planned trajectory, reports said.",
  "Scientists associated with the mission said the satellite is expected to support communications and observation work once it is fully operational, and that initial health checks on the spacecraft would be carried out over the coming days before regular operations begin.",
  "The mission follows a series of recent launches by the Indian Space Research Organisation, which has been increasing the pace of its programme while also preparing for more ambitious human spaceflight and deep-space missions in the years ahead, according to reports.",
  "Reactions to the launch were positive, with officials describing it as a demonstration of India's growing capability in space technology and a boost for the domestic industry that supplies components and services to the programme.",
  "What happens next will depend on the satellite reaching its final orbit and passing its commissioning tests, after which it is expected to enter service; further official updates on its status are awaited.",
  "This report is based on the linked sources and is pending editor verification against the originals before publication.",
],
        category: "India", slug: "india-satellite-launch",
        meta_title: "India satellite launch | The Reports",
        meta_description: "India launches a satellite mission from Sriharikota.",
        tags: ["ISRO", "India"], image_prompt: "Editorial illustration of a rocket launch, no text, no real people",
      }) }] } }] });
    }
    if (u.includes("/rpc/poll_seen")) return reply({ hashes: [], slugs: [] });
    if (u.includes("/rpc/poll_insert")) {
      posts.push({ url: u, body: JSON.parse(options.body), headers: options.headers });
      return reply({ inserted: true, candidate_id: "cand-id", draft_id: "draft-id" });
    }
    throw new Error("unexpected fetch " + u);
  };
  try {
    const result = await runPoll({
      env: {
        NEWS_API_KEY: "k", GEMINI_API_KEY: "g", CRON_SECRET: "cron-test",
        SUPABASE_URL: "https://example.supabase.co",
      },
      dryRun: false,
    });
    assert.equal(result.ok, true);
    assert.ok(result.inserted >= 1);
    assert.ok(posts.length >= 1);
    const insert = posts[0];
    assert.equal(insert.body.p_secret, "cron-test"); // gate is the cron secret
    assert.ok(insert.headers.apikey.startsWith("sb_publishable_")); // publishable key only
    assert.equal(insert.body.p_candidate.summary, null); // Currents text never stored
    assert.equal(insert.body.p_draft.status, "pending");
    assert.equal(insert.body.p_draft.ai_assisted, true);
    assert.ok(Array.isArray(insert.body.p_draft.sources) && insert.body.p_draft.sources.length >= 1);
    assert.equal(result.drafts[0].id, "draft-id");
    assert.ok(!JSON.stringify(result).includes("cron-test"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

const geminiOk = () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({
  headline: "India launches satellite mission from Sriharikota",
  summary: "India has launched a satellite mission, according to reports.",
  body: [
  "India has launched a new satellite mission from the Satish Dhawan Space Centre at Sriharikota, according to reports from two outlets covering the event, marking another step in the country's expanding space programme and its ambitions in orbit.",
  "The launch vehicle lifted off carrying the satellite towards its intended orbit, with officials monitoring the flight from mission control as the stages separated in sequence and the spacecraft was placed on its planned trajectory, reports said.",
  "Scientists associated with the mission said the satellite is expected to support communications and observation work once it is fully operational, and that initial health checks on the spacecraft would be carried out over the coming days before regular operations begin.",
  "The mission follows a series of recent launches by the Indian Space Research Organisation, which has been increasing the pace of its programme while also preparing for more ambitious human spaceflight and deep-space missions in the years ahead, according to reports.",
  "Reactions to the launch were positive, with officials describing it as a demonstration of India's growing capability in space technology and a boost for the domestic industry that supplies components and services to the programme.",
  "What happens next will depend on the satellite reaching its final orbit and passing its commissioning tests, after which it is expected to enter service; further official updates on its status are awaited.",
  "This report is based on the linked sources and is pending editor verification against the originals before publication.",
],
  category: "India", slug: "india-satellite-launch",
  meta_title: "India satellite launch | The Reports",
  meta_description: "India launches a satellite mission from Sriharikota.",
  tags: ["ISRO", "India"], image_prompt: "Editorial illustration of a rocket launch, no text, no real people",
}) }] } }] });
const replyJson = (status, obj) => ({ ok: status < 300, status, text: async () => JSON.stringify(obj) });

test("Gemini 404 on primary model falls back to next model and inserts draft", async () => {
  const originalFetch = globalThis.fetch;
  const geminiModelsTried = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("currentsapi.services")) return replyJson(200, sample);
    if (u.includes("generativelanguage.googleapis.com")) {
      const model = decodeURIComponent(u.split("/models/")[1].split(":")[0]);
      geminiModelsTried.push(model);
      if (model === "gemini-3.5-flash-lite") {
        return replyJson(404, { error: { code: 404, message: "models/gemini-3.5-flash-lite is not found for API version v1beta", status: "NOT_FOUND" } });
      }
      return replyJson(200, geminiOk());
    }
    if (u.includes("/rpc/poll_seen")) return replyJson(200, { hashes: [], slugs: [] });
    if (u.includes("/rpc/poll_insert")) return replyJson(200, { inserted: true, candidate_id: "c", draft_id: "d" });
    throw new Error("unexpected fetch " + u);
  };
  try {
    const result = await runPoll({
      env: { NEWS_API_KEY: "k", GEMINI_API_KEY: "g", CRON_SECRET: "cron-test" },
      dryRun: false,
    });
    assert.equal(result.ok, true);
    assert.ok(result.inserted >= 1);
    // Drafts run in parallel, so both clusters may probe the primary model
    // before either learns it 404s; after that the fallback succeeds and
    // no deeper fallback is needed.
    assert.equal(geminiModelsTried[0], "gemini-3.5-flash-lite");
    assert.ok(geminiModelsTried.includes("gemini-3.8-flash")); // fallback succeeded
    assert.ok(!geminiModelsTried.includes("gemini-flash-latest")); // order: 3.5-flash-lite -> 3.8-flash -> flash-latest -> flash-lite-latest
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini non-fallback error surfaces Google message/status and does not fall back", async () => {
  const originalFetch = globalThis.fetch;
  const geminiModelsTried = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("currentsapi.services")) return replyJson(200, sample);
    if (u.includes("generativelanguage.googleapis.com")) {
      geminiModelsTried.push(decodeURIComponent(u.split("/models/")[1].split(":")[0]));
      return replyJson(400, { error: { code: 400, message: "API key not valid. Please pass a valid API key.", status: "INVALID_ARGUMENT" } });
    }
    if (u.includes("/rpc/poll_seen")) return replyJson(200, { hashes: [], slugs: [] });
    if (u.includes("/rpc/poll_insert")) throw new Error("must not insert on Gemini failure");
    throw new Error("unexpected fetch " + u);
  };
  try {
    const result = await runPoll({
      env: { NEWS_API_KEY: "k", GEMINI_API_KEY: "g", CRON_SECRET: "cron-test" },
      dryRun: false,
    });
    assert.equal(result.inserted, 0);
    assert.ok(result.errors.length >= 1);
    assert.match(result.errors[0].error, /INVALID_ARGUMENT/);
    assert.match(result.errors[0].error, /API key not valid/);
    assert.ok(!result.errors[0].error.includes("[object Object]"));
    assert.ok(geminiModelsTried.every((m) => m === "gemini-3.5-flash-lite")); // no fallback on 400
  } finally {
    globalThis.fetch = originalFetch;
  }
});

const threeStories = {
  news: [
    { title: "India parliament passes new digital privacy legislation", description: "Parliament acted.", url: "https://example-a.com/privacy", author: "Wire A", published: now, category: ["india"] },
    { title: "Sensex surges as banking stocks rally in Mumbai trading", description: "Markets rose.", url: "https://example-b.com/sensex", author: "Wire B", published: now, category: ["business"] },
    { title: "India cricket team announces squad for upcoming test series", description: "Squad named.", url: "https://example-c.com/cricket", author: "Wire C", published: now, category: ["sports"] },
  ],
};

test("drafts for top clusters are generated in parallel, not sequentially", async () => {
  const originalFetch = globalThis.fetch;
  let inFlight = 0;
  let maxInFlight = 0;
  let draftNo = 0;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("currentsapi.services")) return replyJson(200, threeStories);
    if (u.includes("generativelanguage.googleapis.com")) {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 60));
      inFlight -= 1;
      draftNo += 1;
      const payload = geminiOk();
      const inner = JSON.parse(payload.candidates[0].content.parts[0].text);
      inner.slug = `parallel-draft-${draftNo}`;
      inner.headline = `Parallel draft ${draftNo}`;
      payload.candidates[0].content.parts[0].text = JSON.stringify(inner);
      return replyJson(200, payload);
    }
    if (u.includes("/rpc/poll_seen")) return replyJson(200, { hashes: [], slugs: [] });
    if (u.includes("/rpc/poll_insert")) return replyJson(200, { inserted: true, candidate_id: "c", draft_id: "d" });
    throw new Error("unexpected fetch " + u);
  };
  try {
    const started = Date.now();
    const result = await runPoll({
      env: { NEWS_API_KEY: "k", GEMINI_API_KEY: "g", CRON_SECRET: "cron-test" },
      dryRun: false,
    });
    const elapsed = Date.now() - started;
    assert.equal(result.inserted, 3);
    assert.equal(maxInFlight, 3); // all three Gemini calls overlapped
    assert.ok(elapsed < 170, `parallel run took ${elapsed}ms, sequential would exceed 180ms of Gemini delay alone`);
    assert.equal(new Set(result.drafts.map((d) => d.slug)).size, 3); // no slug collisions
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("working Gemini model is cached and reused within a run; 404 model not re-probed", async () => {
  const originalFetch = globalThis.fetch;
  const tried = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("generativelanguage.googleapis.com")) {
      const model = decodeURIComponent(u.split("/models/")[1].split(":")[0]);
      tried.push(model);
      if (model === "gemini-3.5-flash-lite") {
        return replyJson(404, { error: { code: 404, message: "not found", status: "NOT_FOUND" } });
      }
      return replyJson(200, geminiOk());
    }
    throw new Error("unexpected fetch " + u);
  };
  try {
    const cluster = clusterItems(dedupeItems(normaliseCurrents(sample)))[0];
    const state = createModelState();
    const env = { GEMINI_API_KEY: "g" };
    await generateDraft(env, cluster, state);
    assert.deepEqual(tried, ["gemini-3.5-flash-lite", "gemini-3.8-flash"]);
    assert.equal(state.workingModel, "gemini-3.8-flash");
    tried.length = 0;
    await generateDraft(env, cluster, state);
    assert.deepEqual(tried, ["gemini-3.8-flash"]); // straight to cached model
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini 503 high demand falls back through models in order", async () => {
  const originalFetch = globalThis.fetch;
  const tried = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("generativelanguage.googleapis.com")) {
      const model = decodeURIComponent(u.split("/models/")[1].split(":")[0]);
      tried.push(model);
      if (["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-flash-latest"].includes(model)) {
        return replyJson(503, { error: { code: 503, message: "This model is currently experiencing high demand.", status: "UNAVAILABLE" } });
      }
      return replyJson(200, geminiOk());
    }
    throw new Error("unexpected fetch " + u);
  };
  try {
    const cluster = clusterItems(dedupeItems(normaliseCurrents(sample)))[0];
    const state = createModelState();
    const env = { GEMINI_API_KEY: "g", GEMINI_503_RETRY_DELAY_MS: "1" };
    const draft = await generateDraft(env, cluster, state);
    assert.ok(draft.headline);
    // Each 503 model is retried once before falling through to the next.
    assert.deepEqual(tried, [
      "gemini-3.5-flash-lite", "gemini-3.5-flash-lite",
      "gemini-3.8-flash", "gemini-3.8-flash",
      "gemini-flash-latest", "gemini-flash-latest",
      "gemini-flash-lite-latest",
    ]);
    assert.equal(state.workingModel, "gemini-flash-lite-latest");
    // Overloaded models are not re-probed within the same run.
    tried.length = 0;
    await generateDraft(env, cluster, state);
    assert.deepEqual(tried, ["gemini-flash-lite-latest"]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini call that hangs times out and falls back to next model", async () => {
  const originalFetch = globalThis.fetch;
  const tried = [];
  globalThis.fetch = async (url, options = {}) => {
    const u = String(url);
    if (u.includes("currentsapi.services")) return replyJson(200, sample);
    if (u.includes("generativelanguage.googleapis.com")) {
      const model = decodeURIComponent(u.split("/models/")[1].split(":")[0]);
      tried.push(model);
      if (model !== "gemini-3.5-flash-lite") return replyJson(200, geminiOk());
      // Hang until the AbortController in fetchJson fires.
      return new Promise((_, reject) => {
        options.signal.addEventListener("abort", () => {
          const err = new Error("The operation was aborted");
          err.name = "AbortError";
          reject(err);
        });
      });
    }
    if (u.includes("/rpc/poll_seen")) return replyJson(200, { hashes: [], slugs: [] });
    if (u.includes("/rpc/poll_insert")) return replyJson(200, { inserted: true, candidate_id: "c", draft_id: "d" });
    throw new Error("unexpected fetch " + u);
  };
  try {
    const started = Date.now();
    const result = await runPoll({
      env: {
        NEWS_API_KEY: "k", GEMINI_API_KEY: "g", CRON_SECRET: "cron-test",
        GEMINI_TIMEOUT_MS: "40", GEMINI_FALLBACK_TIMEOUT_MS: "40", // test overrides; production defaults 25000/12000
      },
      dryRun: false,
    });
    assert.ok(Date.now() - started < 5000, "run must not hang on a stuck Gemini call");
    assert.ok(result.inserted >= 1); // fallback model produced the draft
    assert.ok(tried.includes("gemini-3.8-flash")); // timeout triggered model fallback
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini unavailable on every model reports all models tried, inserts nothing", async () => {
  const originalFetch = globalThis.fetch;
  const tried = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("currentsapi.services")) return replyJson(200, sample);
    if (u.includes("generativelanguage.googleapis.com")) {
      tried.push(decodeURIComponent(u.split("/models/")[1].split(":")[0]));
      return replyJson(503, { error: { code: 503, message: "high demand", status: "UNAVAILABLE" } });
    }
    if (u.includes("/rpc/poll_seen")) return replyJson(200, { hashes: [], slugs: [] });
    if (u.includes("/rpc/poll_insert")) throw new Error("must not insert when Gemini is unavailable");
    throw new Error("unexpected fetch " + u);
  };
  try {
    const result = await runPoll({
      env: {
        NEWS_API_KEY: "k", GEMINI_API_KEY: "g", CRON_SECRET: "cron-test",
        GEMINI_503_RETRY_DELAY_MS: "1",
      },
      dryRun: false,
    });
    assert.equal(result.inserted, 0);
    assert.ok(result.errors.length >= 1);
    assert.match(result.errors[0].error, /Gemini unavailable on all models/);
    assert.match(result.errors[0].error, /UNAVAILABLE/);
    assert.ok(!tried.includes("gemini-1.5-flash"), "removed 1.5 model must never be tried");
    for (const m of ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-flash-latest", "gemini-flash-lite-latest"]) {
      assert.ok(tried.includes(m), `expected ${m} to be tried`);
      // Per-model status is in the error string, not just the last failure.
      assert.ok(result.errors[0].error.includes(`${m}: HTTP 503`),
        `expected per-model error for ${m} in: ${result.errors[0].error}`);
    }
    assert.match(result.errors[0].error, /503 retried once/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

import { findCommonsImage } from "../api/poll-news.js";

test("findCommonsImage returns licensed Commons photo with credit caption", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("list=search")) return replyJson(200, { query: { search: [{ title: "File:Satellite launch.jpg" }] } });
    if (u.includes("prop=imageinfo")) return replyJson(200, { query: { pages: { 1: {
      title: "File:Satellite launch.jpg",
      imageinfo: [{ mime: "image/jpeg", width: 1600, height: 900,
        thumburl: "https://upload.wikimedia.org/thumb/Satellite_launch.jpg/1200px-Satellite_launch.jpg",
        descriptionurl: "https://commons.wikimedia.org/wiki/File:Satellite_launch.jpg",
        extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" }, Artist: { value: "Jane Doe" } } }],
    } } } });
    throw new Error("unexpected fetch " + u);
  };
  try {
    const photo = await findCommonsImage("India launches satellite mission", ["ISRO"]);
    assert.ok(photo.image_url.includes("upload.wikimedia.org"));
    assert.ok(photo.image_caption.includes("File photo"));
    assert.ok(photo.image_caption.includes("Jane Doe / Wikimedia Commons (CC BY-SA 4.0)"));
  } finally { globalThis.fetch = originalFetch; }
});

test("findCommonsImage fail-soft: errors and unlicensed images return null", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("network down"); };
  try {
    assert.equal(await findCommonsImage("Any headline here"), null);
  } finally { globalThis.fetch = originalFetch; }
});

test("validateDraft rejects stub-length bodies (2-line news)", () => {
  const cluster = clusterItems(dedupeItems(normaliseCurrents(sample)))[0];
  assert.throws(() => validateDraft({
    headline: "Short", summary: "Summary.", body: ["One line.", "Two lines."],
    category: "India", slug: "short", tags: ["India"],
  }, cluster), /too short/);
  assert.throws(() => validateDraft({
    headline: "Short", summary: "Summary.",
    body: ["a".repeat(300), "b".repeat(300), "c".repeat(300), "d".repeat(300)],
    category: "India", slug: "short2", tags: ["India"],
  }, cluster), /too short/); // 4 paragraphs even at 1200 chars
});

test("too-short Gemini draft retries on the next model", async () => {
  const originalFetch = globalThis.fetch;
  const tried = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("generativelanguage.googleapis.com")) {
      const model = decodeURIComponent(u.split("/models/")[1].split(":")[0]);
      tried.push(model);
      if (model === "gemini-3.5-flash-lite") {
        return replyJson(200, { candidates: [{ content: { parts: [{ text: JSON.stringify({
          headline: "Stub", summary: "Summary.", body: ["Only one line.", "And another."],
          category: "India", slug: "stub", tags: ["India"],
        }) }] } }] });
      }
      return replyJson(200, geminiOk());
    }
    throw new Error("unexpected fetch " + u);
  };
  try {
    const cluster = clusterItems(dedupeItems(normaliseCurrents(sample)))[0];
    const draft = await generateDraft({ GEMINI_API_KEY: "g" }, cluster, createModelState());
    assert.ok(draft.body.length >= 5);
    assert.ok(draft.body.join("").length >= 1200);
    assert.deepEqual(tried, ["gemini-3.5-flash-lite", "gemini-3.8-flash"]);
  } finally { globalThis.fetch = originalFetch; }
});

test("geminiModels is the current free-tier list, no retired family even via env", () => {
  assert.deepEqual(geminiModels({}), [
    "gemini-3.5-flash-lite", "gemini-3.8-flash",
    "gemini-flash-latest", "gemini-flash-lite-latest",
  ]);
  // 1.5 gone from v1beta; 2.5/2.0 no longer available to new users
  // (Google, 20 Dec 2026) — a stale env override must not revive them.
  for (const stale of ["gemini-1.5-flash", "gemini-2.5-flash", "gemini-2.0-flash-lite"]) {
    assert.ok(!geminiModels({ GEMINI_MODEL: stale }).includes(stale),
      `stale override ${stale} must be ignored`);
    assert.equal(geminiModels({ GEMINI_MODEL: stale })[0], "gemini-3.5-flash-lite");
  }
  assert.equal(geminiModels({ GEMINI_MODEL: "gemini-flash-latest" })[0], "gemini-flash-latest");
});

test("503 once then success retries the same model and caches it", async () => {
  const originalFetch = globalThis.fetch;
  const tried = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("generativelanguage.googleapis.com")) {
      const model = decodeURIComponent(u.split("/models/")[1].split(":")[0]);
      tried.push(model);
      if (tried.length === 1) {
        return replyJson(503, { error: { code: 503, message: "high demand", status: "UNAVAILABLE" } });
      }
      return replyJson(200, geminiOk());
    }
    throw new Error("unexpected fetch " + u);
  };
  try {
    const cluster = clusterItems(dedupeItems(normaliseCurrents(sample)))[0];
    const state = createModelState();
    const draft = await generateDraft(
      { GEMINI_API_KEY: "g", GEMINI_503_RETRY_DELAY_MS: "1" }, cluster, state);
    assert.ok(draft.headline);
    assert.deepEqual(tried, ["gemini-3.5-flash-lite", "gemini-3.5-flash-lite"]);
    assert.equal(state.workingModel, "gemini-3.5-flash-lite");
    assert.ok(!state.deadModels.has("gemini-3.5-flash-lite"));
  } finally { globalThis.fetch = originalFetch; }
});

test("mixed per-model failures all appear in the final error string", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("generativelanguage.googleapis.com")) {
      const model = decodeURIComponent(u.split("/models/")[1].split(":")[0]);
      if (model === "gemini-3.5-flash-lite") {
        return replyJson(404, { error: { code: 404, message: "not found for v1beta", status: "NOT_FOUND" } });
      }
      if (model === "gemini-3.8-flash") {
        return replyJson(503, { error: { code: 503, message: "high demand", status: "UNAVAILABLE" } });
      }
      return replyJson(429, { error: { code: 429, message: "quota exceeded", status: "RESOURCE_EXHAUSTED" } });
    }
    throw new Error("unexpected fetch " + u);
  };
  try {
    const cluster = clusterItems(dedupeItems(normaliseCurrents(sample)))[0];
    await assert.rejects(
      generateDraft({ GEMINI_API_KEY: "g", GEMINI_503_RETRY_DELAY_MS: "1" }, cluster, createModelState()),
      (err) => {
        assert.match(err.message, /gemini-3\.5-flash-lite: HTTP 404/);
        assert.match(err.message, /NOT_FOUND/);
        assert.match(err.message, /gemini-3\.8-flash: HTTP 503/);
        assert.match(err.message, /503 retried once/);
        assert.match(err.message, /gemini-flash-latest: HTTP 429/);
        assert.match(err.message, /RESOURCE_EXHAUSTED/);
        return true;
      });
  } finally { globalThis.fetch = originalFetch; }
});

test("MP Reports: Indore/Bhopal headlines categorised Madhya Pradesh with boost", () => {
  const mp = { news: [
    { title: "Indore metro corridor gets Madhya Pradesh cabinet approval", description: "x", url: "https://example-mp.com/metro", author: "Wire MP", published: now, category: ["india"] },
  ]};
  const clusters = clusterItems(dedupeItems(normaliseCurrents(mp)));
  assert.equal(clusters[0].category, "Madhya Pradesh");
  const plain = { news: [
    { title: "Cabinet approves new corridor project for the city", description: "x", url: "https://example-mp.com/plain", author: "Wire", published: now, category: ["india"] },
  ]};
  const plainCluster = clusterItems(dedupeItems(normaliseCurrents(plain)))[0];
  assert.ok(clusters[0].score > plainCluster.score, "MP boost applied");
});

test("Political Reports: politics headlines categorised Politics", () => {
  for (const title of [
    "BJP and Congress campaign heats up ahead of election voting",
    "Parliament session: politics over new bill continues",
  ]) {
    const clusters = clusterItems(dedupeItems(normaliseCurrents({ news: [
      { title, description: "x", url: "https://example-pol.com/" + title.length, author: "Wire", published: now, category: ["india"] },
    ]})));
    assert.equal(clusters[0].category, "Politics", title);
  }
});

test("RSS parser extracts headline/link/date, decodes entities, caps items", async () => {
  const { parseRssFeed, RSS_FEEDS } = await import("../api/poll-news.js");
  assert.ok(RSS_FEEDS.length >= 7);
  const xml = `<?xml version="1.0"?><rss version="2.0"><channel>
    <item><title><![CDATA[Monsoon &amp; rains hit Indore]]></title>
    <link>https://example.com/monsoon</link>
    <pubDate>Sun, 20 Dec 2026 10:00:00 GMT</pubDate>
    <description>Heavy rain &lt;b&gt;reported&lt;/b&gt; in the city.</description></item>
    <item><title>No link item</title></item>
  </channel></rss>`;
  const items = parseRssFeed(xml, RSS_FEEDS[0]);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Monsoon & rains hit Indore");
  assert.equal(items[0].url, "https://example.com/monsoon");
  assert.equal(items[0].publishedAt, "2026-12-20T10:00:00.000Z");
  assert.ok(items[0].hash);
  const atom = `<feed><entry><title>Atom story</title><link href="https://example.org/a" rel="alternate"/><published>2026-12-20T09:00:00Z</published></entry></feed>`;
  const atomItems = parseRssFeed(atom, RSS_FEEDS[5]);
  assert.equal(atomItems.length, 1);
  assert.equal(atomItems[0].url, "https://example.org/a");
  assert.equal(atomItems[0].categoryHint, "World");
});

test("optional GNews/NewsData normalisers map fields", async () => {
  const { normaliseGNews, normaliseNewsData } = await import("../api/poll-news.js");
  const g = normaliseGNews({ articles: [{ title: "G story", description: "d", url: "https://g.example/1", source: { name: "Wire G" }, publishedAt: now }] });
  assert.equal(g.length, 1);
  assert.equal(g[0].sourceName, "Wire G");
  const n = normaliseNewsData({ results: [{ title: "N story", description: "d", link: "https://n.example/1", source_name: "Wire N", pubDate: "2026-12-20 10:00:00", category: ["politics"] }] });
  assert.equal(n.length, 1);
  assert.equal(n[0].url, "https://n.example/1");
  assert.equal(n[0].publishedAt, "2026-12-20T10:00:00Z");
});

test("MP + section feeds force category, cap 10, boost score", async () => {
  const { parseRssFeed, RSS_FEEDS } = await import("../api/poll-news.js");
  const mp = RSS_FEEDS.filter((f) => f.forceCategory === "Madhya Pradesh");
  assert.ok(mp.length >= 3, "MP feeds present");
  for (const cat of ["Entertainment", "Technology", "Business", "Politics", "Sports"]) {
    assert.ok(RSS_FEEDS.some((f) => f.forceCategory === cat), cat + " feed");
  }
  const xml = "<rss><channel>" + Array.from({ length: 15 }, (_, i) =>
    `<item><title>इंदौर खबर संख्या ${i} परीक्षण</title><link>https://example.in/${i}</link></item>`).join("") + "</channel></rss>";
  const items = parseRssFeed(xml, mp[0]);
  assert.equal(items.length, 10);
  assert.equal(items[0].forceCategory, "Madhya Pradesh");
  const clusters = clusterItems(items.slice(0, 1));
  assert.equal(clusters[0].category, "Madhya Pradesh");
});

test("selection reserves MP slots and prefers distinct categories", () => {
  const mk = (title, i, extra = {}) => ({
    title, url: `https://source-${i}.example/story`, sourceName: `Source ${i}`,
    publishedAt: now, description: "", hash: `hash-${i}`, ...extra,
  });
  // National stories outscore the single-source Hindi MP story, as in
  // production: without the reservation MP never makes the top 3.
  const clusters = clusterItems([
    mk("India and Pakistan summon diplomats over border gunfire", 0),
    mk("India and Pakistan summon diplomats over border gunfire incident", 1),
    mk("Sensex surges as banking stocks rally in Mumbai market", 2),
    mk("India cricket team wins ODI match against Sri Lanka", 3),
    mk("इंदौर में मेट्रो परियोजना को मंजूरी मिली", 4, { forceCategory: "Madhya Pradesh" }),
  ]);
  const mp = clusters.find((c) => c.category === "Madhya Pradesh");
  assert.ok(mp, "MP cluster categorised");
  assert.ok(clusters.indexOf(mp) >= 3, "MP cluster is outside the raw top 3");
  const { selected } = selectDistinctClusters(clusters, {});
  assert.equal(selected.length, 4); // all distinct events, cap 10
  assert.ok(selected.includes(mp), "best MP cluster reserved a slot");
  assert.equal(new Set(selected.map((c) => c.category)).size, 4,
    "selected categories are all distinct");
  // Seen MP story does not block the slot for a different MP story, and
  // with no fresh MP candidate the run still fills by score/diversity.
  const noMp = selectDistinctClusters(
    clusters.filter((c) => c.category !== "Madhya Pradesh"), {});
  assert.equal(noMp.selected.length, 3);
  assert.equal(new Set(noMp.selected.map((c) => c.category)).size, 3);
});

test("forceCategory yields to strong contrary signals, politics overrides", () => {
  const mk = (title, forceCategory, i) => ({
    title, url: `https://feed-${i}.example/story`, sourceName: "Section Feed",
    publishedAt: now, description: "", hash: `hash-${i}`, forceCategory,
  });
  const cases = [
    // Real mislabels from 20 Dec 2026 queue.
    ["Priyanka Gandhi attacks BJP over unemployment, says Congress will protest", "Technology", "Politics"],
    ["Serbian police seize explosives cache near Belgrade border", "Business", "World"],
    // Plausible section headlines keep the forced label.
    ["New smartphone launch: iPhone rival packs bigger battery and AI camera", "Technology", "Technology"],
    ["Sensex and Nifty close higher as bank shares rally", "Business", "Business"],
    ["Serbian central bank raises interest rates to fight inflation", "Business", "Business"],
    ["Shah Rukh Khan film trailer breaks box office records", "Entertainment", "Entertainment"],
    // No keywords either way: section-specific feed is trusted.
    ["Big announcement expected tomorrow morning", "Entertainment", "Entertainment"],
    // MP geography beats a politics signal (MP Reports story first).
    ["Mohan Yadav cabinet approves Indore metro, BJP celebrates", "Madhya Pradesh", "Madhya Pradesh"],
    ["इंदौर नगर निगम ने बजट पेश किया", "Madhya Pradesh", "Madhya Pradesh"],
  ];
  cases.forEach(([title, forced, expected], i) => {
    const clusters = clusterItems([mk(title, forced, i)]);
    assert.equal(clusters[0].category, expected, `${title} via ${forced}`);
  });
});

test("Hindi MP headlines get unique cluster slugs, not bare 'story'", () => {
  const mk = (title, i) => ({
    title, url: `https://mp-${i}.example/story`, sourceName: "Amar Ujala",
    publishedAt: now, description: "", hash: `mp-hash-${i}`,
    forceCategory: "Madhya Pradesh",
  });
  const clusters = clusterItems([
    mk("इंदौर में भारी बारिश से जलभराव", 0),
    mk("भोपाल में नई मेट्रो लाइन का उद्घाटन", 1),
  ]);
  assert.equal(clusters.length, 2);
  assert.ok(clusters.every((c) => c.slug !== "story"));
  assert.notEqual(clusters[0].slug, clusters[1].slug);
  // A seen bare "story" slug must not block fresh MP clusters.
  const { selected } = selectDistinctClusters(clusters, {
    seenSlugs: new Set(["story"]),
  });
  assert.ok(selected.some((c) => c.category === "Madhya Pradesh"));
});

test("selection fills 10 drafts: 2 MP reserved, spread across sections", async () => {
  const { MAX_DRAFTS_PER_RUN } = await import("../api/poll-news.js");
  assert.equal(MAX_DRAFTS_PER_RUN, 10);
  const mk = (title, i, extra = {}) => ({
    title, url: `https://src-${i}.example/story`, sourceName: `Source ${i}`,
    publishedAt: now, description: "", hash: `h-${i}`, ...extra,
  });
  const items = [];
  // 8 high-scoring India stories that would fill a pure top-10.
  const indiaHeadlines = [
    "Parliament passes digital privacy legislation after debate",
    "Supreme Court reserves verdict on electoral bonds case",
    "Monsoon rains lash Mumbai, local trains delayed",
    "Railway minister flags off Vande Bharat express train",
    "Delhi airport terminal expansion inaugurated by minister",
    "Highway authority awards expressway contract in Gujarat",
    "Education ministry releases new school curriculum framework",
    "Health ministry launches vaccination drive across districts",
  ];
  indiaHeadlines.forEach((t, i) => items.push(mk(t, i)));
  items.push(mk("Sensex closes higher as bank shares rally", 20));
  items.push(mk("India cricket team wins ODI series decider", 21));
  items.push(mk("Shah Rukh Khan film trailer breaks records", 22));
  items.push(mk("New smartphone launch packs AI camera", 23));
  items.push(mk("इंदौर में मेट्रो परियोजना को मंजूरी मिली", 24, { forceCategory: "Madhya Pradesh" }));
  items.push(mk("भोपाल में भारी बारिश से जलभराव हुआ", 25, { forceCategory: "Madhya Pradesh" }));
  items.push(mk("जबलपुर में नया अस्पताल खुला", 26, { forceCategory: "Madhya Pradesh" }));
  const clusters = clusterItems(items);
  const { selected } = selectDistinctClusters(clusters, {});
  assert.equal(selected.length, 10);
  assert.equal(selected.filter((c) => c.category === "Madhya Pradesh").length, 2,
    "exactly 2 MP drafts reserved");
  const cats = new Set(selected.map((c) => c.category));
  assert.ok(cats.size >= 5, `spread across sections, got ${[...cats]}`);
  assert.ok(selected.filter((c) => c.category === "India").length <= 4,
    "India does not flood the queue");
});

test("mapWithConcurrency caps parallelism at 5 and settles all", async () => {
  const { mapWithConcurrency, DRAFT_CONCURRENCY } = await import("../api/poll-news.js");
  assert.equal(DRAFT_CONCURRENCY, 5);
  let inFlight = 0; let maxInFlight = 0;
  const results = await mapWithConcurrency(
    Array.from({ length: 10 }, (_, i) => i), DRAFT_CONCURRENCY, async (i) => {
      inFlight += 1; maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 20));
      inFlight -= 1;
      if (i === 7) throw new Error("boom");
      return i * 2;
    });
  assert.equal(maxInFlight, 5);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 9);
  assert.equal(results[7].status, "rejected");
  assert.equal(results[9].value, 18); // order preserved
});

import { extractImageKeywords } from "../api/poll-news.js";

test("extractImageKeywords: proper names, tags, topic hints ranked", () => {
  const kw = extractImageKeywords(
    "KL Rahul leads India to cricket win in Mumbai",
    { summary: "The batsman scored a century at the stadium.",
      tags: ["KL Rahul", "Cricket"], body: ["Fans celebrated the wicket."],
      category: "Sports" });
  assert.ok(kw.names.some((n) => n.includes("Rahul")), "proper name: " + kw.names);
  assert.ok(kw.topics.includes("cricket"), "topic word");
  assert.ok(kw.queries[0].includes("Rahul"), "person query first: " + kw.queries);
  assert.ok(kw.queries.some((q) => /cricket/i.test(q)), "topic hint query");
  assert.equal(new Set(kw.queries.map((q) => q.toLowerCase())).size, kw.queries.length, "queries deduped");
});

test("findCommonsImage excludes already-used images and skips generic files", async () => {
  const originalFetch = globalThis.fetch;
  const page = (title, url) => ({ title, imageinfo: [{ mime: "image/jpeg",
    width: 1600, height: 900, thumburl: url, url,
    descriptionurl: "https://commons.wikimedia.org/wiki/" + title.replace(/ /g, "_"),
    extmetadata: { LicenseShortName: { value: "CC BY 4.0" }, Artist: { value: "A" } } }] });
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("list=search")) return replyJson(200, { query: { search: [
      { title: "File:Cricket logo.jpg" }, { title: "File:Cricket stadium.jpg" },
      { title: "File:Cricket bat ball.jpg" }] } });
    if (u.includes("prop=imageinfo")) return replyJson(200, { query: { pages: {
      1: page("File:Cricket logo.jpg", "https://upload.wikimedia.org/logo.jpg"),
      2: page("File:Cricket stadium.jpg", "https://upload.wikimedia.org/stadium.jpg"),
      3: page("File:Cricket bat ball.jpg", "https://upload.wikimedia.org/bat.jpg"),
    } } });
    throw new Error("unexpected fetch " + u);
  };
  try {
    const first = await findCommonsImage("Cricket final thriller", ["Cricket"], { category: "Sports" });
    assert.ok(!first.image_url.includes("logo"), "generic logo skipped");
    const second = await findCommonsImage("Cricket final thriller", ["Cricket"],
      { category: "Sports", excludeUrls: [first.image_url] });
    assert.ok(second && second.image_url !== first.image_url,
      "different image when first excluded: " + first.image_url + " vs " + second?.image_url);
  } finally { globalThis.fetch = originalFetch; }
});
