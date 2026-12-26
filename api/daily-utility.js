// The Reports — daily utility news endpoint (Vercel serverless function).
//
// POST/GET /api/daily-utility          (Authorization: Bearer $CRON_SECRET)
// POST/GET /api/daily-utility?dry=1    (same auth; builds stories, writes nothing)
// POST     /api/daily-utility          { "custom": {headline, summary, body,
//                                        category, slug, tags} } — one extra
//                                        utility story (cricket / bank holiday /
//                                        LPG) verified by the morning agent.
//
// Editor's standing instruction (23 Dec 2026): these daily utility topics —
// gold/silver rate, petrol/diesel price, weather, Sensex/Nifty + dollar —
// publish every morning WITHOUT waiting for approval. This exception covers
// ONLY these topics (enforced again by slug prefix in the utility_publish
// RPC); all other news still goes to the editor approval queue via
// /api/poll-news. Numbers come only from free public sources; a topic whose
// source fails is skipped, never invented.

import { createHash, timingSafeEqual } from "node:crypto";

export const config = { maxDuration: 60 };

import { pingIndexNow } from "./_indexnow.js";
const SUPABASE_URL = (process.env.SUPABASE_URL ||
  "https://avmyhdzoemnpnmrrtfov.supabase.co").replace(/\/$/, "");
const PUBLISHABLE_KEY = (process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_0TCyluwNGkS0eiI5ChWIQA_xMZSaV2S").trim();
const SECRET_KEY = (process.env.SUPABASE_SECRET_KEY || "").trim();

/* ---------------- auth (same pattern as poll-news) ---------------- */
function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}
function isAuthorized(req, secret) {
  if (!secret) return false;
  const headers = req.headers || {};
  const auth = headers.authorization || headers.Authorization || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const alt = headers["x-cron-secret"] || headers["X-Cron-Secret"] || "";
  return safeEqual(bearer, secret) || safeEqual(alt, secret);
}

/* ---------------- helpers ---------------- */
async function fetchJson(url, ms = 10000, headers = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0 (TheReports daily utility)", ...headers },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}
const inr = (n, d = 0) =>
  "₹" + Number(n).toLocaleString("en-IN", {
    minimumFractionDigits: d, maximumFractionDigits: d,
  });
const num = (n, d = 0) =>
  Number(n).toLocaleString("en-IN", {
    minimumFractionDigits: d, maximumFractionDigits: d,
  });

function istNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
}
const MONTHS = ["january","february","march","april","may","june","july",
  "august","september","october","november","december"];
const MONTHS_HI = ["January","February","March","April","May","June","July",
  "August","September","October","November","December"];
function dateParts(d) {
  return {
    slug: `${d.getDate()}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`,
    label: `${d.getDate()} ${MONTHS_HI[d.getMonth()]} ${d.getFullYear()}`,
  };
}

/* ---------------- data sources (all free, no key) ---------------- */
async function goldSilver() {
  const [xau, xag, fx] = await Promise.all([
    fetchJson("https://api.gold-api.com/price/XAU"),
    fetchJson("https://api.gold-api.com/price/XAG"),
    fetchJson("https://open.er-api.com/v6/latest/USD"),
  ]);
  const usdInr = fx?.rates?.INR;
  if (!xau?.price || !xag?.price || !usdInr) throw new Error("gold data incomplete");
  const TROY = 31.1034768;
  const gold24 = (xau.price * usdInr / TROY) * 10;      // per 10 gram
  const silverKg = (xag.price * usdInr / TROY) * 1000;  // per kg
  return {
    gold24, gold22: gold24 * 0.916, gold18: gold24 * 0.75,
    silverKg, usdInr,
  };
}

async function petrolDiesel() {
  const ppac = await fetchJson("https://india-petroleum-api.vercel.app/v1/prices/latest");
  const d = ppac?.data;
  if (!d?.petrol?.delhi || !d?.diesel?.delhi) throw new Error("petrol data incomplete");
  let bhopal = null;
  try {
    const [p, di] = await Promise.all([
      fetchJson("https://api.omyut.com/public/v1/energy-prices/IN-MP/petrol"),
      fetchJson("https://api.omyut.com/public/v1/energy-prices/IN-MP/diesel"),
    ]);
    const ageDays = (Date.now() - new Date(p.observationDate).getTime()) / 86400000;
    if (p.basis === "sourced" && di.basis === "sourced" && ageDays <= 10) {
      bhopal = { petrol: Number(p.price), diesel: Number(di.price), date: p.observationDate };
    }
  } catch { /* metro prices alone are enough */ }
  return { date: d.date, petrol: d.petrol, diesel: d.diesel, bhopal };
}

async function weatherCity(city) {
  const w = await fetchJson(`https://wttr.in/${encodeURIComponent(city)}?format=j1`, 12000);
  const cur = w?.current_condition?.[0];
  const today = w?.weather?.[0];
  if (!cur || !today) throw new Error(`weather incomplete for ${city}`);
  const rain = Math.max(...(today.hourly || []).map((h) => Number(h.chanceofrain || 0)));
  return {
    city,
    temp: Number(cur.temp_C),
    feels: Number(cur.FeelsLikeC),
    desc: cur.weatherDesc?.[0]?.value || "",
    humidity: Number(cur.humidity),
    max: Number(today.maxtempC),
    min: Number(today.mintempC),
    rain,
  };
}

async function market() {
  const one = async (sym) => {
    const j = await fetchJson(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=5d`);
    const meta = j?.chart?.result?.[0]?.meta;
    if (!meta?.regularMarketPrice) throw new Error(`market incomplete for ${sym}`);
    return {
      price: meta.regularMarketPrice,
      changePct: meta.regularMarketChangePercent ?? null,
      time: meta.regularMarketTime ? new Date(meta.regularMarketTime * 1000) : null,
    };
  };
  const [sensex, nifty, fx] = await Promise.all([
    one("^BSESN"), one("^NSEI"),
    fetchJson("https://open.er-api.com/v6/latest/USD"),
  ]);
  if (!fx?.rates?.INR) throw new Error("dollar rate incomplete");
  return { sensex, nifty, usdInr: fx.rates.INR };
}

/* ---------------- story builders ---------------- */
function story(base, dp) {
  return {
    author: "The Reports Desk",
    image_url: null,
    image_caption: null,
    ai_assisted: false,
    published_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...base,
  };
}

function goldStory(g, dp) {
  return story({
    slug: `gold-rate-today-${dp.slug}`,
    headline: `Gold rate today: aaj sona ${inr(g.gold24)} per 10 gram, chandi ${inr(g.silverKg)} per kg (${dp.label})`,
    summary: `Aaj ${dp.label} ko sona 24 karat ${inr(g.gold24)} per 10 gram aur chandi ${inr(g.silverKg)} per kilogram ke aas-paas hai. 22 karat sona ${inr(g.gold22)} aur 18 karat ${inr(g.gold18)} per 10 gram hai.`,
    body: [
      `Gold rate today: ${dp.label} ki subah antarrashtriya bazaar ke hisaab se sona 24 karat ${inr(g.gold24)} per 10 gram par hai, jabki chandi ${inr(g.silverKg)} per kilogram chal rahi hai. Sona-chandi kharidne ki soch rahe hain toh aaj ka bhav jaan lena zaroori hai, kyunki keematein roz badalti hain.`,
      `Shuddhta ke hisaab se dekhein toh 22 karat sona (jo aam taur par zevaron mein istemal hota hai) ${inr(g.gold22)} per 10 gram aur 18 karat sona ${inr(g.gold18)} per 10 gram ke aas-paas hai. Chandi ${inr(g.silverKg)} per kilogram hai.`,
      `Ye bhav antarrashtriya spot rate ko dollar-rupaya dar (${inr(g.usdInr, 2)} per dollar) se badal kar nikala gaya sanketik bhav hai. Bharat mein jeweller ke yahan keemat mein import duty, GST aur making charges judne se asal rate isse zyada hota hai, isliye kharidari se pehle apne sheher ke jeweller ka aaj ka rate zaroor check karein.`,
      `Sona lambe samay se Bharatiya parivaron ke liye bachat aur suraksha ka zariya raha hai, aur shaadi-byaah ke season mein iski maang badh jati hai. Roz ke sona-chandi bhav ke liye The Reports par nazar banaye rakhein — har subah taaza rate yahin milega.`,
    ],
    category: "Business",
    sources: [{ name: "Gold-API / ExchangeRate-API (spot bhav)", url: "https://api.gold-api.com" }],
    tags: ["gold rate today", "silver rate today", "sona chandi bhav", "gold price", "aaj ka sona bhav"],
    meta_title: `Gold Rate Today ${dp.label}: Sona Chandi Bhav | The Reports`,
    meta_description: `Aaj sona 24K ${inr(g.gold24)}/10g, 22K ${inr(g.gold22)}/10g, chandi ${inr(g.silverKg)}/kg. ${dp.label} ka taaza sona chandi bhav.`,
  }, dp);
}

function petrolStory(p, dp) {
  const metros = [
    ["Delhi", p.petrol.delhi, p.diesel.delhi],
    ["Mumbai", p.petrol.mumbai, p.diesel.mumbai],
    ["Chennai", p.petrol.chennai, p.diesel.chennai],
    ["Kolkata", p.petrol.kolkata, p.diesel.kolkata],
  ];
  const lines = metros.map(([c, pe, di]) =>
    `${c} mein petrol ${inr(pe, 2)} aur diesel ${inr(di, 2)} per litre hai`).join(", ");
  const body = [
    `Petrol diesel price today: ${dp.label} ko desh ke bade sheheron mein petrol-diesel ke daam jaari ho gaye hain. ${lines}.`,
  ];
  if (p.bhopal) {
    body.push(`Madhya Pradesh ki rajdhani Bhopal mein petrol lagbhag ${inr(p.bhopal.petrol, 2)} aur diesel ${inr(p.bhopal.diesel, 2)} per litre ke aas-paas hai (yeh bhav ${p.bhopal.date} ko darj kiya gaya tha). Indore samet MP ke doosre sheheron mein daam sthaniya tax ke hisaab se thoda upar-neeche ho sakta hai, isliye pump par bharwane se pehle wahan ka rate dekh lein.`);
  }
  body.push(
    `Petrol-diesel ke daam tel companiyan roz subah jaari karti hain aur ye antarrashtriya kachche tel ke bhav aur dollar-rupaya dar par nirbhar karte hain. Daam sheher-dar-sheher alag hote hain kyunki har rajya ka VAT aur sthaniya kar alag hota hai.`,
    `Roz ke petrol-diesel bhav ke liye The Reports par nazar banaye rakhein — har subah taaza rate yahin milega. Upar diye gaye metro bhav Petroleum Planning and Analysis Cell (PPAC), Bharat Sarkar ke jaari aankdon par aadharit hain.`,
  );
  return story({
    slug: `petrol-diesel-price-today-${dp.slug}`,
    headline: `Petrol diesel price today: Delhi mein petrol ${inr(p.petrol.delhi, 2)}, diesel ${inr(p.diesel.delhi, 2)} per litre (${dp.label})`,
    summary: `Aaj ${dp.label} ko Delhi mein petrol ${inr(p.petrol.delhi, 2)} aur diesel ${inr(p.diesel.delhi, 2)} per litre hai. Mumbai, Chennai, Kolkata aur Madhya Pradesh ke taaza bhav jaanein.`,
    body,
    category: "Business",
    sources: [{ name: "PPAC, Ministry of Petroleum and Natural Gas", url: "https://india-petroleum-api.vercel.app" }],
    tags: ["petrol price today", "diesel price today", "petrol diesel bhav", "fuel price"],
    meta_title: `Petrol Diesel Price Today ${dp.label} | The Reports`,
    meta_description: `Aaj petrol-diesel ke daam: Delhi petrol ${inr(p.petrol.delhi, 2)}, diesel ${inr(p.diesel.delhi, 2)} per litre. Metro aur MP ke bhav.`,
  }, dp);
}

function weatherStory(cities, dp) {
  const indore = cities.find((c) => c.city === "Indore") || cities[0];
  const lines = cities.map((c) =>
    `${c.city} mein abhi tapman ${c.temp}°C hai (${c.desc.toLowerCase()}), aaj adhiktam ${c.max}°C aur nyuntam ${c.min}°C rehne ka anumaan hai, baarish ki sambhavna ${c.rain}% hai`)
    .join(". ");
  return story({
    slug: `weather-today-indore-madhya-pradesh-${dp.slug}`,
    headline: `Weather today: Indore mein ${indore.temp}°C, aaj adhiktam ${indore.max}°C tak jayega tapman (${dp.label})`,
    summary: `Aaj ${dp.label} ko Indore mein tapman ${indore.temp}°C hai aur adhiktam ${indore.max}°C, nyuntam ${indore.min}°C rehne ka anumaan hai. Bhopal, Delhi aur Mumbai ke mausam ka haal jaanein.`,
    body: [
      `Weather today: ${dp.label} ko Madhya Pradesh samet desh ke bade sheheron ke mausam ka haal kuch is prakar hai. ${lines}.`,
      `Indore mein is samay nami ${indore.humidity}% hai aur mehsoos hone wala tapman ${indore.feels}°C ke aas-paas hai. Bahar nikalne se pehle mausam ke hisaab se kapde aur paani ka dhyan rakhein, khaaskar subah-shaam tapman mein girawat ke samay.`,
      `Mausam ka anumaan din bhar mein badal sakta hai. Taaza jaankari ke liye Bharat Mausam Vigyan Vibhag (IMD) ki chetavniyon par bhi nazar rakhein, aur roz subah ke mausam ke liye The Reports padhte rahein.`,
    ],
    category: "Madhya Pradesh",
    sources: [{ name: "wttr.in weather service", url: "https://wttr.in" }],
    tags: ["weather today", "Indore weather", "mausam", "Madhya Pradesh weather", "aaj ka mausam"],
    meta_title: `Weather Today Indore ${dp.label}: Aaj Ka Mausam | The Reports`,
    meta_description: `Indore mein aaj ${indore.temp}°C, adhiktam ${indore.max}°C, nyuntam ${indore.min}°C. Bhopal, Delhi, Mumbai ka mausam.`,
  }, dp);
}

function marketStory(m, dp) {
  const pct = (v) => v == null ? "" :
    ` (${v >= 0 ? "+" : ""}${Number(v).toFixed(2)}%)`;
  const dir = (v) => v == null ? "" : (v >= 0 ? "badhat" : "girawat");
  return story({
    slug: `sensex-nifty-share-market-today-${dp.slug}`,
    headline: `Sensex Nifty today: Sensex ${num(m.sensex.price)}, Nifty ${num(m.nifty.price)}, dollar ${inr(m.usdInr, 2)} (${dp.label})`,
    summary: `Share bazaar mein Sensex ${num(m.sensex.price)}${pct(m.sensex.changePct)} aur Nifty ${num(m.nifty.price)}${pct(m.nifty.changePct)} par hai. Dollar ke muqable rupaya ${inr(m.usdInr, 2)} par hai.`,
    body: [
      `Sensex Nifty today: ${dp.label} ko Bharatiya share bazaar ke pramukh suchkank Sensex ${num(m.sensex.price)}${pct(m.sensex.changePct)} aur Nifty ${num(m.nifty.price)}${pct(m.nifty.changePct)} par hain. Sensex mein ${dir(m.sensex.changePct)} aur Nifty mein ${dir(m.nifty.changePct)} ka rukh dikhai de raha hai.`,
      `Mudra bazaar mein ek dollar ke muqable rupaya ${inr(m.usdInr, 2)} par hai. Dollar-rupaya dar ka asar sona-chandi ke bhav, petrol-diesel ki keematon aur aayat par seedha padta hai, isliye niveshak is par khaas nazar rakhte hain.`,
      `Share bazaar mein nivesh jokhim ke adheen hai; koi bhi nivesh nirnay lene se pehle apne vittiya salahkar se paramarsh karein. Roz subah bazaar ki taaza sthiti ke liye The Reports padhte rahein.`,
    ],
    category: "Business",
    sources: [{ name: "Yahoo Finance / ExchangeRate-API", url: "https://finance.yahoo.com" }],
    tags: ["sensex today", "nifty today", "share market today", "dollar rate", "stock market"],
    meta_title: `Sensex Nifty Today ${dp.label}: Share Market | The Reports`,
    meta_description: `Sensex ${num(m.sensex.price)}, Nifty ${num(m.nifty.price)}, dollar ${inr(m.usdInr, 2)}. Aaj ke share bazaar ka haal.`,
  }, dp);
}

/* ---------------- publishing ----------------
   Preferred: secret-key REST insert (service role bypasses RLS).
   Fallback: secret-gated utility_publish RPC (pipeline/utility-rpc.sql),
   which only accepts the daily-utility slug prefixes. */
async function publishStory(s, cronSecret) {
  const errors = [];
  if (SECRET_KEY) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/stories`, {
        method: "POST",
        headers: {
          apikey: SECRET_KEY,
          Authorization: `Bearer ${SECRET_KEY}`,
          "Content-Type": "application/json",
          Prefer: "resolution=ignore-duplicates,return=representation",
        },
        body: JSON.stringify(s),
      });
      const text = await res.text();
      if (res.ok) {
        const rows = JSON.parse(text || "[]");
        return { slug: s.slug, inserted: rows.length > 0, via: "secret-key" };
      }
      errors.push(`secret-key HTTP ${res.status}: ${text.slice(0, 200)}`);
    } catch (e) {
      errors.push(`secret-key: ${e.message}`);
    }
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/utility_publish`, {
    method: "POST",
    headers: { apikey: PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_secret: cronSecret, p_story: s }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error([...errors, `rpc HTTP ${res.status}: ${text.slice(0, 200)}`].join(" | "));
  }
  const out = JSON.parse(text || "{}");
  return { slug: s.slug, inserted: Boolean(out.inserted), via: "rpc" };
}

/* ---------------- handler ---------------- */
export default async function handler(req, res) {
  const send = (code, obj) => {
    res.statusCode = code;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(obj));
  };
  const cronSecret = process.env.CRON_SECRET || "";
  if (!cronSecret) return send(500, { ok: false, error: "CRON_SECRET is not configured" });
  if (!isAuthorized(req, cronSecret)) return send(401, { ok: false, error: "unauthorized" });

  const url = new URL(req.url, "https://www.thereports.co.in");
  const dry = url.searchParams.get("dry") === "1";
  const dp = dateParts(istNow());

  // Optional single custom utility story (cricket / bank holiday / LPG),
  // facts verified by the morning agent before sending.
  let custom = null;
  if (req.method === "POST") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    if (raw.trim()) {
      try { custom = JSON.parse(raw)?.custom || null; } catch { /* ignore */ }
    }
  }
  if (custom) {
    const allowed = ["cricket-", "bank-holiday-", "lpg-cylinder-price-"];
    if (!allowed.some((p) => String(custom.slug || "").startsWith(p)) ||
        !custom.headline || !custom.summary ||
        !Array.isArray(custom.body) || custom.body.length < 2) {
      return send(400, { ok: false, error: "custom story must be cricket/bank-holiday/lpg with headline, summary, body[2+]" });
    }
    const s = story({
      slug: String(custom.slug).slice(0, 120),
      headline: String(custom.headline).slice(0, 220),
      summary: String(custom.summary).slice(0, 600),
      body: custom.body.map((p) => String(p)).slice(0, 8),
      category: ["Sports", "Business", "India", "Madhya Pradesh"].includes(custom.category)
        ? custom.category : "India",
      sources: Array.isArray(custom.sources) ? custom.sources.slice(0, 4) : [],
      tags: Array.isArray(custom.tags) ? custom.tags.map(String).slice(0, 8) : [],
      meta_title: String(custom.meta_title || custom.headline).slice(0, 60),
      meta_description: String(custom.meta_description || custom.summary).slice(0, 155),
    }, dp);
    if (dry) return send(200, { ok: true, dry: true, stories: [s] });
    try {
      const r = await publishStory(s, cronSecret);
      await pingIndexNow([r.slug]);
      return send(200, { ok: true, published: [r] });
    } catch (e) {
      return send(500, { ok: false, error: e.message });
    }
  }

  const jobs = [
    ["gold", async () => goldStory(await goldSilver(), dp)],
    ["petrol", async () => petrolStory(await petrolDiesel(), dp)],
    ["weather", async () => {
      const cities = [];
      for (const c of ["Indore", "Bhopal", "Delhi", "Mumbai"]) {
        try { cities.push(await weatherCity(c)); } catch { /* skip city */ }
      }
      if (!cities.length) throw new Error("weather unavailable for all cities");
      return weatherStory(cities, dp);
    }],
    ["market", async () => marketStory(await market(), dp)],
  ];

  const stories = [];
  const skipped = [];
  for (const [name, fn] of jobs) {
    try {
      stories.push(await fn());
    } catch (e) {
      skipped.push({ topic: name, error: e.message });
    }
  }

  if (dry) return send(200, { ok: true, dry: true, date: dp.label, stories, skipped });
  if (!stories.length) return send(500, { ok: false, error: "no utility data available", skipped });

  const published = [];
  const failures = [];
  for (const s of stories) {
    try {
      published.push(await publishStory(s, cronSecret));
    } catch (e) {
      failures.push({ slug: s.slug, error: e.message });
    }
  }
  await pingIndexNow(published.map((p) => p.slug));
  return send(failures.length && !published.length ? 500 : 200, {
    ok: published.length > 0,
    date: dp.label,
    published,
    skipped,
    failures,
  });
}

// Keep createHash referenced for parity with poll-news secret handling.
void createHash;
