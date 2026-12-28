// The Reports — article page with server-injected share preview tags.
//
// article.html is client-rendered from Supabase, so link crawlers
// (WhatsApp, Facebook, X, Telegram…) used to see only the static
// generic tags: every shared article showed the The Reports logo and
// "Article | The Reports". A vercel.json rewrite sends
// /article.html?id=<slug> here; this function fetches the static
// shell (deployed as article-shell.html so the rewrite is not
// bypassed by an existing dist/article.html file),
// looks the story up, and injects that article's own headline,
// summary and image into the Open Graph / Twitter tags before
// serving the same page. Readers get the identical page; only the
// <head> preview tags are now correct before any JavaScript runs.
//
// Image rule (editor photo policy, 2026-12-21): the editor's own
// uploaded photo when the article has one, otherwise a generated
// headline graphic from /api/og-image. Never a stock/pipeline photo.
//
// On any failure the unmodified shell is served, so the article page
// itself can never break because of this function.

import { fetchStory, fetchLatestStories, SITE } from "./_story.js";
import { renderArticle, renderCards, headlineSlug } from "./_ssr.js";

export const config = { maxDuration: 30 };

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function setMeta(html, attr, key, value) {
  const re = new RegExp(
    '(<meta\\s+' + attr + '="' + key.replace(/[:]/g, "\\:") +
    '"\\s+content=")[^"]*(")', "i");
  if (re.test(html)) return html.replace(re, "$1" + esc(value) + "$2");
  return html.replace("</head>",
    '<meta ' + attr + '="' + key + '" content="' + esc(value) + '">\n</head>');
}

function dropMeta(html, attr, key) {
  const re = new RegExp(
    '<meta\\s+' + attr + '="' + key.replace(/[:]/g, "\\:") +
    '"\\s+content="[^"]*">\\s*', "i");
  return html.replace(re, "");
}

export default async function handler(req, res) {
  const slug = String((req.query && req.query.id) || "").trim();
  if (slug && req.query && req.query.from === "legacy") {
    res.writeHead(301, { Location: "/news/" + encodeURIComponent(slug) });
    res.end(); return;
  }
  const [shellRes, story] = await Promise.all([
    fetch(SITE + "/article-shell.html").catch(() => null),
    slug ? fetchStory(slug).catch(() => null) : Promise.resolve(null),
  ]);
  let shell = "";
  try { if (shellRes && shellRes.ok) shell = await shellRes.text(); } catch { /* redirect below */ }

  if (!shell) {
    res.writeHead(302, {
      Location: "/article-shell.html?x=1" +
        (slug ? "&id=" + encodeURIComponent(slug) : ""),
    });
    res.end();
    return;
  }

  let html = shell;
  if (story) {
    const canonical = SITE + "/news/" + encodeURIComponent(story.slug);
    const title = story.headline + " | The Reports";
    const description = String(story.summary || "").slice(0, 300) ||
      "A report from The Reports newsroom.";
    /* Share/Google image link carries the headline (editor, 2026-12-26). */
    const image = story.image
      ? SITE + "/images/" + headlineSlug(story.headline) + "--" +
        story.slug + ".webp?w=1200"
      : SITE + "/api/og-image?slug=" + encodeURIComponent(story.slug);

    html = html.replace(/<title>[^<]*<\/title>/i,
      "<title>" + esc(title) + "</title>");
    html = html.replace(
      /(<link\s+rel="canonical"\s+href=")[^"]*(")/i, "$1" + canonical + "$2");
    html = setMeta(html, "name", "description", description);
    html = setMeta(html, "name", "robots", "max-image-preview:large");
    html = setMeta(html, "property", "og:title", story.headline);
    html = setMeta(html, "property", "og:description", description);
    html = setMeta(html, "property", "og:url", canonical);
    html = setMeta(html, "property", "og:image", image);
    html = setMeta(html, "property", "og:image:alt",
      story.headline);
    if (story.image) {
      // Uploaded photo dimensions are unknown; wrong width/height
      // tags make some crawlers crop or reject the preview.
      html = dropMeta(html, "property", "og:image:width");
      html = dropMeta(html, "property", "og:image:height");
    } else {
      html = setMeta(html, "property", "og:image:width", "1200");
      html = setMeta(html, "property", "og:image:height", "630");
    }
    if (story.publishedAt) {
      html = setMeta(html, "property", "article:published_time", story.publishedAt);
    }
    if (story.updatedAt) {
      html = setMeta(html, "property", "article:modified_time", story.updatedAt);
    }
    if (story.category) {
      html = setMeta(html, "property", "article:section", story.category);
    }
    html = setMeta(html, "name", "twitter:card", "summary_large_image");
    html = setMeta(html, "name", "twitter:title", story.headline);
    html = setMeta(html, "name", "twitter:description", description);
    html = setMeta(html, "name", "twitter:image", image);
    html = setMeta(html, "property", "og:site_name", "The Reports");
    html = setMeta(html, "property", "og:type", "article");
    if (story.image) html = html.replace("</head>",
      '<link rel="preload" as="image" fetchpriority="high" href="' +
      esc(image.replace(SITE, "")) + '">\n</head>');

    // Real NewsArticle structured data on the server: the shell
    // ships a generic placeholder ("Article headline", launch date)
    // that page JS later replaces, but search crawlers may read the
    // raw HTML, so inject this story's own data here.
    const pubDate = story.publishedAt && !isNaN(new Date(story.publishedAt))
      ? new Date(story.publishedAt) : null;
    const modDateRaw = story.updatedAt && !isNaN(new Date(story.updatedAt))
      ? new Date(story.updatedAt) : pubDate;
    const modDate = pubDate && modDateRaw && modDateRaw < pubDate ? pubDate : modDateRaw;
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: story.headline,
      description,
      url: canonical,
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
      datePublished: pubDate ? pubDate.toISOString() : undefined,
      dateModified: modDate ? modDate.toISOString() : undefined,
      author: { "@type": "Organization", name: story.author || "The Reports Desk", url: SITE + "/" },
      editor: { "@type": "Person", name: "Shrushti Acharya", url: SITE + "/author.html" },
      publisher: {
        "@type": "NewsMediaOrganization",
        name: "The Reports",
        url: SITE + "/",
        logo: { "@type": "ImageObject", url: SITE + "/logo.png?v=2" },
      },
      image: [image],
      articleSection: story.category || undefined,
      keywords: Array.isArray(story.tags) && story.tags.length ? story.tags.join(", ") : undefined,
      isAccessibleForFree: true,
      inLanguage: "en-IN",
    };
    const jsonLdTag =
      '<script type="application/ld+json" id="newsarticle-jsonld">\n' +
      JSON.stringify(jsonLd, null, 2).replace(/</g, "\\u003c") +
      "\n</script>";
    if (/<script type="application\/ld\+json" id="newsarticle-jsonld">[\s\S]*?<\/script>/i.test(html)) {
      html = html.replace(
        /<script type="application\/ld\+json" id="newsarticle-jsonld">[\s\S]*?<\/script>/i,
        jsonLdTag
      );
    } else {
      html = html.replace("</head>", jsonLdTag + "\n</head>");
    }

    // Server-render the article body and related-story links into
    // the raw HTML so crawlers see headline, text, photo and
    // internal links without running JavaScript. Page JS replaces
    // both containers with its own render, so no duplication.
    html = html.replace(
      '<article class="article" id="article-root"></article>',
      '<article class="article" id="article-root">' + renderArticle(story) + "</article>");
    let related = story.category
      ? await fetchLatestStories({ limit: 4, category: story.category, excludeSlug: story.slug })
      : [];
    if (!related.length) {
      related = await fetchLatestStories({ limit: 4, excludeSlug: story.slug });
    }
    if (related.length) {
      html = html.replace(
        '<div class="cards" id="related-cards"></div>',
        '<div class="cards" id="related-cards">' + renderCards(related) + "</div>");
    }
  } else {
    // Unknown or missing article id: a real 404 (was a 200 generic
    // shell, a soft-404). Strip the article JS so it cannot render
    // the fallback lead story under a wrong URL.
    html = html.replace(/<title>[^<]*<\/title>/i,
      "<title>Story not found | The Reports</title>");
    html = html.replace("</head>",
      '<meta name="robots" content="noindex">\n</head>');
    html = html.replace(
      '<article class="article" id="article-root"></article>',
      '<article class="article" id="article-root">' +
      '<p class="eyebrow">The Reports</p><h1>Story not found</h1>' +
      '<p class="standfirst">This story may have moved or been removed. ' +
      '<a href="/">Read the latest news</a>.</p></article>');
    html = html.replace(/<script src="\/?assets\/js\/article\.js[^"]*"><\/script>/, "");
    const latest = await fetchLatestStories({ limit: 4 });
    if (latest.length) {
      html = html.replace(
        '<div class="cards" id="related-cards"></div>',
        '<div class="cards" id="related-cards">' + renderCards(latest) + "</div>");
    }
    res.writeHead(404, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate, s-maxage=60, stale-while-revalidate=3600",
      "X-Robots-Tag": "noindex",
    });
    res.end(html);
    return;
  }

  const lastMod = story && (story.updatedAt || story.publishedAt) &&
    !isNaN(new Date(story.updatedAt || story.publishedAt))
    ? new Date(story.updatedAt || story.publishedAt) : null;
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    ...(lastMod ? { "Last-Modified": lastMod.toUTCString(),
      ETag: 'W/"' + story.slug + "-" + lastMod.getTime() + '"' } : {}),
    // Short CDN cache: share previews stay fresh after an edit,
    // while repeat views do not re-run the function every time.
    // Body and related links are server-rendered above; page JS
    // refreshes them live after load.
    "Cache-Control": "public, max-age=0, must-revalidate, s-maxage=1800, stale-while-revalidate=86400",
    "CDN-Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
    "Vercel-CDN-Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
  });
  res.end(html);
}
