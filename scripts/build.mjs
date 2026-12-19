// Static build for Vercel: copies the public site files into dist/.
// The pipeline/ folder and docs stay in the repo but are not deployed.
import { cp, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

const files = [
  "index.html",
  "article.html",
  "search.html",
  "section.html",
  "admin.html",
  "about.html",
  "privacy.html",
  "contact.html",
  "corrections.html",
  "robots.txt",
  "sitemap.xml",
  "news-sitemap.xml",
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
for (const dir of dirs) {
  await cp(path.join(root, dir), path.join(dist, dir), { recursive: true });
}

console.log(`Built dist/ with ${files.length} files and ${dirs.length} asset dir(s).`);
