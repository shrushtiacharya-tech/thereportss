// Merged into /sitemap.xml (editor, 2026-12-26): one sitemap only,
// with Google News tags inline for the last 48 hours. Old submissions
// and bookmarks land on the single sitemap.
export default async function handler(req, res) {
  res.writeHead(301, { Location: "/sitemap.xml" });
  res.end();
}
