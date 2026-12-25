// Cached market data for Bazaar Live + gold/silver card.
// Browser used to call 6 slow third-party APIs on every page; now one
// CDN-cached JSON (15 min) serves everyone.
export const config = { maxDuration: 15 };
async function getJson(url, ms = 4500) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal, headers: { "user-agent": "TheReports/1.0" } });
    if (!r.ok) return null;
    return await r.json().catch(() => null);
  } catch { return null; } finally { clearTimeout(t); }
}
function idx(d) {
  const m = d?.chart?.result?.[0]?.meta;
  if (!m?.regularMarketPrice) return null;
  let chg = m.regularMarketChangePercent;
  if (chg == null && m.chartPreviousClose) chg = ((m.regularMarketPrice - m.chartPreviousClose) / m.chartPreviousClose) * 100;
  return { price: m.regularMarketPrice, change: chg ?? null };
}
export default async function handler(req, res) {
  const [xau, xag, fx, sensex, nifty, wx] = await Promise.all([
    getJson("https://api.gold-api.com/price/XAU"),
    getJson("https://api.gold-api.com/price/XAG"),
    getJson("https://open.er-api.com/v6/latest/USD"),
    getJson("https://query1.finance.yahoo.com/v8/finance/chart/%5EBSESN?interval=1d&range=1d"),
    getJson("https://query1.finance.yahoo.com/v8/finance/chart/%5ENSEI?interval=1d&range=1d"),
    getJson("https://api.open-meteo.com/v1/forecast?latitude=22.7196&longitude=75.8577&current=temperature_2m,weather_code&timezone=Asia%2FKolkata"),
  ]);
  const usdInr = fx?.rates?.INR || null;
  const TROY = 31.1034768;
  const gold24 = xau?.price && usdInr ? (xau.price / TROY) * 10 * usdInr : null;
  const silverKg = xag?.price && usdInr ? (xag.price / TROY) * 1000 * usdInr : null;
  const body = {
    updatedAt: new Date().toISOString(),
    gold24, gold22: gold24 ? gold24 * 0.9167 : null, gold18: gold24 ? gold24 * 0.75 : null,
    silverKg, usdInr,
    sensex: idx(sensex), nifty: idx(nifty),
    weather: wx?.current ? { temp: Math.round(wx.current.temperature_2m), code: wx.current.weather_code, city: "Indore" } : null,
  };
  const ok = gold24 || silverKg || usdInr;
  res.writeHead(ok ? 200 : 502, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": ok ? "public, s-maxage=900, stale-while-revalidate=86400" : "no-store",
  });
  res.end(JSON.stringify(body));
}
