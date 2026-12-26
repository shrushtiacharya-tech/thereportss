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
    return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  }
  var dateEl = document.getElementById("today-line");
  if (dateEl) dateEl.textContent = fmtDate(new Date()) + " | New Delhi";

  function articleUrl(story) { return "/news/" + encodeURIComponent(story.slug || story.id); }

  /* Fresh stories read as "x mins ago"; older stories keep the full
     IST date/time. The full IST time stays in the title either way. */
  function stamp(s) {
    var iso = s.publishedAt || s.updatedAt || "";
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var full = d.toLocaleString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
      hour: "numeric", minute: "2-digit", hour12: true,
      timeZone: "Asia/Kolkata"
    }) + " IST";
    var ageMs = Date.now() - d.getTime();
    var text = full;
    if (ageMs >= 0 && ageMs < 60 * 1000) text = "Just now";
    else if (ageMs >= 0 && ageMs < 60 * 60 * 1000) {
      var mins = Math.max(1, Math.floor(ageMs / 60000));
      text = mins + (mins === 1 ? " min ago" : " mins ago");
    } else if (ageMs >= 0 && ageMs < 24 * 60 * 60 * 1000) {
      var hours = Math.floor(ageMs / 3600000);
      text = hours + (hours === 1 ? " hour ago" : " hours ago");
    }
    return '<p class="timestamp"><time datetime="' + esc(iso) + '" title="' +
      esc(full) + '">' + esc(text) + "</time></p>";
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

  function card(s) {
    return '<article class="card">' + TR.photoFigure(s, "card-photo") +
      '<p class="eyebrow">' + esc(s.category) + (s.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
      '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
      "<p>" + esc(s.summary) + "</p>" + stamp(s) + "</article>";
  }

  function render(all, fresh) {
    all = TR.dedupeStories ? TR.dedupeStories(all) : all;
    var used = {};
    /* Reserve only the stories a block actually shows, so Latest News,
       the lead/secondary column, Top Stories and section blocks can
       each draw a different selection instead of repeating one another. */
    function take(list, count) {
      var out = [];
      for (var i = 0; i < list.length && out.length < count; i++) {
        var s = list[i];
        var key = s.slug || s.id;
        if (used[key]) continue;
        used[key] = true;
        out.push(s);
      }
      return out;
    }

    var freshCards = take(fresh || [], 4);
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

    var front = take(all, 5);
    var lead = front[0];
    var leadEl = document.getElementById("lead-story");
    if (leadEl && lead) {
      leadEl.innerHTML = TR.photoFigure(lead, "lead-photo", true) +
        '<p class="eyebrow">' + esc(lead.category) + (lead.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
        '<h2><a href="' + articleUrl(lead) + '">' + esc(lead.headline) + "</a></h2>" +
        '<p class="standfirst">' + esc(lead.summary) + "</p>" +
        '<p class="byline">' + esc(lead.author) + "</p>" + stamp(lead);
    }

    var secondary = document.getElementById("secondary-stories");
    if (secondary) {
      secondary.innerHTML = front.slice(1, 5).map(function (s) {
        return '<article class="story">' + TR.photoFigure(s, "card-photo") +
          '<p class="eyebrow">' + esc(s.category) + (s.exclusive ? ' <span class="exclusive-badge">Exclusive</span>' : "") + "</p>" +
          '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
          "<p>" + esc(s.summary) + "</p>" +
          '<p class="byline">' + esc(s.author) + "</p>" + stamp(s) + "</article>";
      }).join("");
    }

    var topStories = document.getElementById("most-read");
    if (topStories) {
      topStories.innerHTML = take(all, 5).map(function (s) {
        return '<li><div><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a>" +
          stamp(s) + "</div></li>";
      }).join("");
    }

    TR.sections.forEach(function (section) {
      var el = document.getElementById("section-" + section.toLowerCase().replace(/\s+/g, "-"));
      if (!el) return;
      var inSection = take(all.filter(function (s) { return s.category === section; }), 4);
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

  /* No static-first render: TR.stories is the frozen launch bundle
     (MC Stan lead), so painting it first flashed stale news before
     the database render replaced it. The server already renders the
     latest lead/cards into the HTML; only fall back to the static
     bundle if the database read comes back empty. */
  TR.fetchDbStories({ limit: 80 }).then(function (dbStories) {
    if (!dbStories.length) { render(TR.stories, []); return; }
    var merged = TR.mergeStories(dbStories);
    render(merged.all, merged.fresh);
  }).catch(function () { render(TR.stories, []); });
})();
