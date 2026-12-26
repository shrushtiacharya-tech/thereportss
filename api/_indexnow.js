// IndexNow: instant URL notification to Bing/Yandex etc. on publish.
export const INDEXNOW_KEY = "a66b3f40e7b4d595765d635d8bd9f4f2";
const SITE = "https://www.thereports.co.in";
export async function pingIndexNow(slugs) {
  const urls = [...new Set((slugs || []).filter(Boolean))]
    .map((s) => SITE + "/news/" + encodeURIComponent(s));
  if (!urls.length) return { ok: false, skipped: true };
  try {
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: "www.thereports.co.in", key: INDEXNOW_KEY,
        keyLocation: SITE + "/" + INDEXNOW_KEY + ".txt", urlList: urls }),
    });
    return { ok: r.ok, status: r.status, urls: urls.length };
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}
