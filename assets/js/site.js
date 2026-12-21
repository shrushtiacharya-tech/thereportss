/* The Reports — homepage rendering.
   Renders the static front page immediately, then merges in published
   stories from Supabase (database wins; same-event duplicates collapsed
   in data.js). Each story appears once: Just Published, lead/secondary
   and section blocks never repeat one another. */
(function () {
  "use strict";
  var TR = window.TheReports;
  var esc = TR.esc;

  function fmtDate(d) {
    return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  var dateEl = document.getElementById("today-line");
  if (dateEl) dateEl.textContent = fmtDate(new Date()) + " | New Delhi";

  function articleUrl(story) { return "article.html?id=" + encodeURIComponent(story.slug || story.id); }

  /* "19 Dec 2026, 8:40 pm IST" — always IST, wherever the reader is. */
  function stamp(s) {
    var iso = s.publishedAt || s.updatedAt || "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var text = d.toLocaleString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true,
      timeZone: "Asia/Kolkata"
    }) + " IST";
    return '<p class="timestamp"><time datetime="' + esc(iso) + '">' + esc(text) + "</time></p>";
  }
  function stampInline(s) {
    var iso = s.publishedAt || s.updatedAt || "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var text = d.toLocaleString("en-IN", {
      hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata"
    }) + " IST";
    return ' <time class="ticker-time" datetime="' + esc(iso) + '">' + esc(text) + "</time>";
  }

  function photo(s) {
    var url = TR.storyPhoto ? TR.storyPhoto(s) : "";
    if (!url) return "";
    var cap = TR.storyPhotoCaption ? TR.storyPhotoCaption(s) : (s.imageCaption || "");
    return '<figure class="card-photo"><img src="' + esc(url) + '" alt="' +
      esc(s.headline) + '" loading="lazy" onerror="this.closest(\'figure\').remove()">' +
      (cap ? "<figcaption>" + esc(cap) + "</figcaption>" : "") +
      "</figure>";
  }
  function card(s) {
    return '<article class="card">' + photo(s) +
      '<p class="eyebrow">' + esc(s.category) + (s.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
      '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
      "<p>" + esc(s.summary) + "</p>" + stamp(s) + "</article>";
  }

  function render(all, fresh) {
    if (TR.beginPhotoRender) TR.beginPhotoRender();
    all = TR.dedupeStories ? TR.dedupeStories(all) : all;
    var used = {};
    function take(list) {
      return list.filter(function (s) {
        var key = s.slug || s.id;
        if (used[key]) return false;
        used[key] = true;
        return true;
      });
    }

    var freshCards = take((fresh || []).slice(0, 4));
    var pubSection = document.getElementById("published-section");
    if (pubSection) {
      pubSection.hidden = !freshCards.length;
      if (freshCards.length) {
        document.getElementById("published-cards").innerHTML = freshCards.map(card).join("");
      }
    }

    var ticker = document.getElementById("ticker-items");
    if (ticker) {
      ticker.innerHTML = all.slice(0, 6).map(function (s) {
        return '<a href="' + articleUrl(s) + '">' + esc(s.headline) + stampInline(s) + "</a>";
      }).join("");
    }

    var front = take(all).slice(0, 5);
    var lead = front[0];
    var leadEl = document.getElementById("lead-story");
    if (leadEl && lead) {
      leadEl.innerHTML = photo(lead) +
        '<p class="eyebrow">' + esc(lead.category) + (lead.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
        '<h2><a href="' + articleUrl(lead) + '">' + esc(lead.headline) + "</a></h2>" +
        '<p class="standfirst">' + esc(lead.summary) + "</p>" +
        '<p class="byline">' + esc(lead.author) + "</p>" + stamp(lead);
    }

    var secondary = document.getElementById("secondary-stories");
    if (secondary) {
      secondary.innerHTML = front.slice(1, 5).map(function (s) {
        return '<article class="story">' + photo(s) +
          '<p class="eyebrow">' + esc(s.category) + (s.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
          '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
          "<p>" + esc(s.summary) + "</p>" +
          '<p class="byline">' + esc(s.author) + "</p>" + stamp(s) + "</article>";
      }).join("");
    }

    var topStories = document.getElementById("most-read");
    if (topStories) {
      topStories.innerHTML = all.slice(0, 5).map(function (s) {
        return '<li><div><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a>" +
          stamp(s) + "</div></li>";
      }).join("");
    }

    TR.sections.forEach(function (section) {
      var el = document.getElementById("section-" + section.toLowerCase().replace(/\s+/g, "-"));
      if (!el) return;
      var inSection = take(all.filter(function (s) { return s.category === section; }))
        .slice(0, 4);
      var block = el.closest ? el.closest(".section-block") : null;
      if (!inSection.length) {
        if (block) block.hidden = true;
        el.innerHTML = "";
        return;
      }
      if (block) block.hidden = false;
      el.innerHTML = inSection.map(card).join("");
    });
  }

  render(TR.stories, []);
  TR.fetchDbStories().then(function (dbStories) {
    if (!dbStories.length) return;
    var merged = TR.mergeStories(dbStories);
    render(merged.all, merged.fresh);
  });
})();
