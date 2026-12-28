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
  var slug = params.get("id") || decodeURIComponent((window.location.pathname.match(/^\/news\/(.+?)\/?$/) || [])[1] || "") || "chinakuri-mine-blast-42-bodies-located";

  function fmt(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return iso || "";
    return d.toLocaleString("en-IN", {
      day: "numeric", month: "long", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true
    }) + " IST";
  }

  function stamp(s) {
    var iso = s.publishedAt || s.updatedAt || "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var text = d.toLocaleString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata"
    }) + " IST";
    return '<p class="timestamp"><time datetime="' + esc(iso) + '">' + esc(text) + "</time></p>";
  }



  /* Render [label](https://...) markdown links in body text (used for
     affiliate links in Opinion buying guides); everything else escaped. */
  function bodyText(text) {
    return esc(text).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,
      '<a class="buy-btn" href="$2" target="_blank" rel="sponsored nofollow noopener">$1</a>');
  }

  function shareRow(story) {
    var links = TR.shareUrls(story);
    return '<div class="share" aria-label="Share this story">' +
      '<span class="share-label">Share</span>' +
      '<a class="share-btn" href="' + esc(links.whatsapp) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a class="share-btn" href="' + esc(links.x) + '" target="_blank" rel="noopener">X</a>' +
      '<a class="share-btn" href="' + esc(links.facebook) + '" target="_blank" rel="noopener">Facebook</a>' +
      '<button type="button" class="share-btn" data-share-copy="' + esc(links.url) + '">Copy link</button>' +
      (navigator.share
        ? '<button type="button" class="share-btn" data-share-native="1">Share…</button>' : "") +
      '<span class="share-status" role="status" aria-live="polite"></span></div>';
  }

  function wireShare(story) {
    var links = TR.shareUrls(story);
    var status = document.querySelector(".share-status");
    var copyBtn = document.querySelector("[data-share-copy]");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      function done() { if (status) status.textContent = "Link copied."; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(links.url).then(done, function () {
          if (status) status.textContent = links.url;
        });
      } else if (status) status.textContent = links.url;
    });
    var nativeBtn = document.querySelector("[data-share-native]");
    if (nativeBtn) nativeBtn.addEventListener("click", function () {
      navigator.share({ title: links.title, text: links.title, url: links.url })
        .catch(function () { /* reader cancelled */ });
    });
  }

  function render(story, pool) {
    var canonical = "https://www.thereports.co.in/news/" +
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
    setMeta('meta[name="twitter:title"]', story.headline);
    setMeta('meta[name="twitter:description"]', description);
    var uploaded = TR.storyPhoto ? TR.storyPhoto(story) : "";
    if (uploaded) {
      setMeta('meta[property="og:image"]', uploaded);
      setMeta('meta[name="twitter:image"]', uploaded);
    }
    var canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl) canonEl.setAttribute("href", canonical);

    var publishedAt = story.publishedAt || story.createdAt || "";
    var updatedAt = story.updatedAt || publishedAt;
    var tags = story.tags || [];

    var ld = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "headline": story.headline,
      "description": description,
      "datePublished": publishedAt || undefined,
      "dateModified": (updatedAt && (!publishedAt || updatedAt >= publishedAt) ? updatedAt : publishedAt) || undefined,
      "author": { "@type": "Organization", "name": story.author || "The Reports Desk" },
      "publisher": {
        "@type": "Organization",
        "name": "The Reports",
        "logo": { "@type": "ImageObject", "url": "https://www.thereports.co.in/logo.png?v=2" }
      },
      "mainEntityOfPage": { "@type": "WebPage", "@id": canonical },
      "articleSection": story.category || "News",
      "keywords": tags.join(", "),
      "isAccessibleForFree": true
    };
    if (uploaded) ld.image = [uploaded];
    var ldEl = document.getElementById("newsarticle-jsonld");
    if (ldEl) ldEl.textContent = JSON.stringify(ld, null, 2);

    var normSources = TR.normalizeSources ? TR.normalizeSources(story.sources)
      : (story.sources || []);
    var sourceLinks = normSources.map(function (s) {
      return s.url
        ? '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + "</a>"
        : esc(s.name);
    }).join(", ");

    var bodyItems = TR.normalizeBody ? TR.normalizeBody(story.body) : (story.body || []);
    var paraCount = 0;
    var body = bodyItems.map(function (item) {
      if (item && typeof item === "object" && item.h != null) {
        return "<h2>" + esc(item.h) + "</h2>";
      }
      if (item && typeof item === "object" && item.img) {
        return '<figure class="product-photo"><img src="' + esc(item.img) + '" alt="' + esc(item.alt || "") + '" loading="lazy" decoding="async" width="1200" height="675">' +
          (item.caption ? "<figcaption>" + esc(item.caption) + "</figcaption>" : "") + "</figure>";
      }
      if (item && typeof item === "object" && item.buy && item.buy.url) {
        return '<p class="buy-row"><a class="buy-btn" href="' + esc(item.buy.url) + '" target="_blank" rel="sponsored nofollow noopener">' + esc(item.buy.label || "Amazon par khareedein") + "</a></p>";
      }
      var text = item && typeof item === "object" ? (item.p != null ? item.p : "") : item;
      if (!text) return "";
      paraCount += 1;
      var html = "<p>" + bodyText(text) + "</p>";
      if (paraCount === 3) {
        html += '<div class="ad-slot ad-native" id="ad-native-slot" aria-label="Advertisement">' +
          '<span class="ad-label">Advertisement</span></div>';
      }
      return html;
    }).join("");

    document.getElementById("article-root").innerHTML =
      '<p class="eyebrow">' + esc(story.category || "News") + "</p>" +
      "<h1>" + esc(story.headline) + "</h1>" +
      '<p class="standfirst">' + esc(story.summary || "") + "</p>" +
      '<div class="meta"><span>By <strong>' + esc(story.author || "The Reports Desk") + "</strong></span>" +
        "<span>Published: " + esc(fmt(publishedAt)) + "</span>" +
        "<span>Updated: " + esc(fmt(updatedAt)) + "</span></div>" + shareRow(story) +
      TR.photoFigure(story, "hero-photo", true) +
      '<div class="body">' + body + "</div>" +
      '<div class="disclosure">Edited by <strong>Shrushti Acharya</strong> (editor@thereports.co.in). ' +
        'Errors can be reported via our <a href="/corrections.html">Corrections</a> page.</div>' +
      '<p class="source-credit"><strong>Sources:</strong> ' + (sourceLinks || "The Reports Desk") + "</p>" +
      '<nav class="tags" aria-label="Tags">' + tags.map(function (t) {
        return '<a href="/search.html?q=' + encodeURIComponent(t) + '">' + esc(t) + "</a>";
      }).join("") + "</nav>";

    var others = (TR.dedupeStories ? TR.dedupeStories(pool) : pool).filter(function (s) {
      return (s.slug || s.id) !== (story.slug || story.id);
    });
    var sameSection = others.filter(function (s) { return s.category === story.category; });
    var related = (sameSection.length ? sameSection : others).slice(0, 4);
    var relHead = document.getElementById("related-heading");
    if (relHead) relHead.textContent = sameSection.length ? "Related Stories" : "More Stories";
    document.getElementById("related-cards").innerHTML = related.map(function (s) {
      return '<article class="card">' + TR.photoFigure(s, "card-photo") +
        '<p class="eyebrow">' + esc(s.category) + "</p>" +
        '<h3><a href="/news/' + encodeURIComponent(s.slug || s.id) + '">' + esc(s.headline) + "</a></h3>" +
        "<p>" + esc(s.summary || "") + "</p>" + stamp(s) + "</article>";
    }).join("");
    wireShare(story);
    loadNativeAd();
  }

  /* Adsterra native banner, injected after render (scripts set via
     innerHTML do not execute). Re-runs when the DB story replaces the
     static render; the old slot is removed with the old article HTML. */
  function loadNativeAd() {
    var slot = document.getElementById("ad-native-slot");
    if (!slot) return;
    /* Native unit loads only via ads.js, inside a sandboxed iframe.
       Never inject the ad script into the page itself: in-page ad
       code auto-redirected readers to ipee.here on 28 Dec 2026. */
    slot.dataset.adNative = "affc937ba3c2262596b9e139e3d8366a";
    if (window.TheReportsAds) { window.TheReportsAds.loadSlot(slot); return; }
    var tries = 0;
    var iv = setInterval(function () {
      if (window.TheReportsAds) { clearInterval(iv); window.TheReportsAds.loadSlot(slot); }
      else if (++tries > 20) clearInterval(iv);
    }, 250);
  }

  var staticStory = TR.findStaticStory(slug);
  if (staticStory) render(staticStory, TR.stories);
  else {
    document.getElementById("article-root").innerHTML =
      '<p class="empty">Loading story…</p>';
  }

  TR.fetchDbStory(slug).then(function (dbStory) {
    if (dbStory) {
      TR.fetchDbStories({ limit: 40, category: dbStory.category }).then(function (dbStories) {
        render(dbStory, TR.mergeStories(dbStories).all);
      });
    } else if (!staticStory) {
      render(TR.stories[0], TR.stories);
    }
  });
})();
