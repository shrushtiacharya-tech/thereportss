// Dynamic /news-sitemap.xml (last 48 hours) — see api/_sitemap.js.
import { serveSitemap } from "./_sitemap.js";

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  await serveSitemap("news", res);
}
