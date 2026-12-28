// Static build for Vercel: copies the public site files into dist/.
// The pipeline/ folder and docs stay in the repo but are not deployed.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { ICON_FILES } from "./icons-data.mjs";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

// sitemap.xml / news-sitemap.xml are deliberately NOT copied either:
// vercel.json rewrites them to api/sitemap.js / api/news-sitemap.js,
// which build the XML from the live published-stories table. The
// static XML files in the repo froze at launch-day stories, so
// Google never saw newer news in the sitemap.
//
// article.html is deliberately NOT copied as dist/article.html:
// Vercel serves an existing static file before applying rewrites,
// which bypassed the /article.html?id=<slug> -> /api/article rewrite
// that injects per-article share-preview (OG) tags. The shell is
// deployed as article-shell.html instead; vercel.json rewrites
// /article.html (with id) to the function and bare /article.html
// to the shell, so public URLs are unchanged.
const files = [
  "search.html",
  "ad-frame.html",
  "admin.html",
  "about.html",
  "privacy.html",
  "contact.html",
  "corrections.html",
  "editorial-policy.html",
  "author.html",
  "robots.txt",
  "a66b3f40e7b4d595765d635d8bd9f4f2.txt",
  "manifest.webmanifest",
  "logo.svg",
  "favicon.svg",
];
const dirs = ["assets"];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const file of files) {
  const src = path.join(root, file);
  if (!existsSync(src)) throw new Error(`Missing required site file: ${file}`);
  await cp(src, path.join(dist, file));
}
await cp(path.join(root, "article.html"), path.join(dist, "article-shell.html"));
// Same reason: / and /section.html rewrite to api/home.js and
// api/section.js, which server-render latest-story links (and, for
// sections, the per-section title/canonical) into the raw HTML.
await cp(path.join(root, "index.html"), path.join(dist, "home-shell.html"));
await cp(path.join(root, "section.html"), path.join(dist, "section-shell.html"));
for (const dir of dirs) {
  await cp(path.join(root, dir), path.join(dist, dir), { recursive: true });
}
// Raster brand icons are embedded as base64 text (snapshot push rejects
// binary files) and decoded into dist/ here: favicon.ico, favicon-48.png,
// apple-touch-icon.png, icon-192.png, icon-512.png, logo.png, og-image.png.
for (const [name, b64] of Object.entries(ICON_FILES)) {
  await writeFile(path.join(dist, name), Buffer.from(b64, "base64"));
}

console.log(`Built dist/ with ${files.length} files, ${Object.keys(ICON_FILES).length} icon files and ${dirs.length} asset dir(s).`);
