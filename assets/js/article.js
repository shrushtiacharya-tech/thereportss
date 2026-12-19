/* The Reports — article page rendering + NewsArticle JSON-LD.
   Resolves the story by slug: the static copy renders immediately when
   present, then the Supabase `stories` row (if any) replaces it, so
   editor-approved database stories and updates win. Falls back to the
   lead static story for unknown slugs. */
(function () {
  "use strict";
  var TR = window.TheReports;
  var esc = TR.esc;
  var params = new URLSearchParams(window.location.search);
  var slug = params.get("id") || "chinakuri-mine-blast-42-bodies-located";

  function fmt(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return iso || "";
    return d.toLocaleString("en-IN", {
      day: "numeric", month: "long", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true
    }) + " IST";
  }

  function render(story, pool) {
    // DB stories must show a photo hero too: apply the licensed
    // representative-photo fallback if the row has no image of its own.
    if (TR.withPhotoFallback) story = TR.withPhotoFallback(story);
    pool = (pool || []).map(function (s) {
      return TR.withPhotoFallback ? TR.withPhotoFallback(s) : s;
    });
    var canonical = "https://www.thereports.co.in/article.html?id=" +
      encodeURIComponent(story.slug || story.id);
    var description = story.metaDescription || story.summary || "";

    document.title = story.metaTitle || (story.headline + " | The Reports");
    function setMeta(selector, value) {
      var el = document.querySelector(selector);
      if (el) el.setAttribute("content", value);
    }
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', story.headline);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', canonical);
    if (story.imageUrl) setMeta('meta[property="og:image"]', story.imageUrl);
    setMeta('meta[name="twitter:title"]', story.headline);
    setMeta('meta[name="twitter:description"]', description);
    var canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl) canonEl.setAttribute("href", canonical);

    var publishedAt = story.publishedAt || story.createdAt || new Date().toISOString();
    var updatedAt = story.updatedAt || publishedAt;
    var tags = story.tags || [];

    var ld = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "headline": story.headline,
      "description": description,
      "datePublished": publishedAt,
      "dateModified": updatedAt,
      "author": { "@type": "Organization", "name": story.author || "The Reports Desk" },
      "publisher": {
        "@type": "Organization",
        "name": "The Reports",
        "logo": { "@type": "ImageObject", "url": "https://www.thereports.co.in/logo.svg" }
      },
      "mainEntityOfPage": { "@type": "WebPage", "@id": canonical },
      "articleSection": story.category || "News",
      "keywords": tags.join(", "),
      "isAccessibleForFree": true
    };
    var ldEl = document.getElementById("newsarticle-jsonld");
    if (ldEl) ldEl.textContent = JSON.stringify(ld, null, 2);

    var sourceLinks = (story.sources || []).map(function (s) {
      return '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + "</a>";
    }).join(", ");

    var bodyItems = TR.normalizeBody ? TR.normalizeBody(story.body) : (story.body || []);
    var body = bodyItems.map(function (item) {
      if (item && typeof item === "object" && item.h != null) {
        return "<h2>" + esc(item.h) + "</h2>";
      }
      var text = item && typeof item === "object" ? (item.p != null ? item.p : "") : item;
      return text ? "<p>" + esc(text) + "</p>" : "";
    }).join("");

    document.getElementById("article-root").innerHTML =
      '<p class="eyebrow">' + esc(story.category || "News") + "</p>" +
      "<h1>" + esc(story.headline) + "</h1>" +
      '<p class="standfirst">' + esc(story.summary || "") + "</p>" +
      '<div class="meta"><span>By <strong>' + esc(story.author || "The Reports Desk") + "</strong></span>" +
        "<span>Published: " + esc(fmt(publishedAt)) + "</span>" +
        "<span>Updated: " + esc(fmt(updatedAt)) + "</span></div>" +
      "<figure>" + (story.imageUrl
        ? '<img class="story-img" src="' + esc(story.imageUrl) + '" alt="' + esc(story.imageCaption || story.headline) + '">'
        : '<div class="ph" role="img" aria-label="' + esc(story.imageCaption || "AI illustration") + '">Labelled AI illustration will appear here</div>') +
        "<figcaption>" + esc(story.imageCaption || "AI-generated illustration. Not a photograph of a real event.") +
        (story.imageSourceUrl ? ' <a href="' + esc(story.imageSourceUrl) + '" rel="noopener" target="_blank">Source</a>' : "") +
        "</figcaption></figure>" +
      '<div class="body">' + body + "</div>" +
      '<div class="disclosure"><strong>How this story was produced:</strong> This report was drafted with AI assistance ' +
        "from attributed news sources, cross-checked where required, and reviewed and approved by the editor before " +
        "publication. Photographs are licensed file or representative images credited in the caption; " +
        "any AI-generated illustration is labelled as such and is not a photograph. " +
        'Errors can be reported via our <a href="corrections.html">Corrections</a> page.</div>' +
      '<p class="source-credit"><strong>Sources:</strong> ' + (sourceLinks || "The Reports Desk") + "</p>" +
      '<nav class="tags" aria-label="Tags">' + tags.map(function (t) {
        return '<a href="index.html">' + esc(t) + "</a>";
      }).join("") + "</nav>";

    var related = pool.filter(function (s) {
      return (s.slug || s.id) !== (story.slug || story.id);
    }).slice(0, 4);
    document.getElementById("related-cards").innerHTML = related.map(function (s) {
      return '<article class="card">' + (s.imageUrl
        ? '<img class="story-img" src="' + esc(s.imageUrl) + '" alt="' + esc(s.imageCaption || s.headline) + '" loading="lazy">'
        : '<div class="ph">AI-generated illustration</div>') +
        '<p class="eyebrow">' + esc(s.category) + "</p>" +
        '<h3><a href="article.html?id=' + encodeURIComponent(s.slug || s.id) + '">' + esc(s.headline) + "</a></h3>" +
        "<p>" + esc(s.summary || "") + "</p></article>";
    }).join("");
  }

  var staticStory = TR.findStaticStory(slug);
  if (staticStory) render(staticStory, TR.stories);
  else {
    document.getElementById("article-root").innerHTML =
      '<p class="empty">Loading story…</p>';
  }

  TR.fetchDbStory(slug).then(function (dbStory) {
    if (dbStory) {
      TR.fetchDbStories().then(function (dbStories) {
        render(dbStory, TR.mergeStories(dbStories).all);
      });
    } else if (!staticStory) {
      render(TR.stories[0], TR.stories);
    }
  });
})();
