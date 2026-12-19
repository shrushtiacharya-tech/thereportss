/* The Reports — homepage rendering.
   Renders the static front page immediately, then merges in published
   stories from Supabase (database wins by slug; newly approved stories
   appear first). If the database is unreachable or empty, the static
   front page simply stays. */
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
  function imgPh(story, label) {
    if (story.imageUrl) {
      return '<img class="story-img" src="' + esc(story.imageUrl) + '" alt="' +
        esc(story.imageCaption || story.headline || "News photograph") + '" loading="lazy">';
    }
    return '<div class="ph" role="img" aria-label="' + esc(story.imageCaption || "AI-generated illustration") + '">' +
      esc(label || "AI-generated illustration") + "</div>";
  }
  function captionHtml(story) {
    var cap = esc(story.imageCaption || "");
    if (story.imageSourceUrl) cap += ' <a href="' + esc(story.imageSourceUrl) + '" rel="noopener" target="_blank">Source</a>';
    return cap;
  }
  function card(s) {
    return '<article class="card">' + imgPh(s) +
      (s.imageUrl && s.imageCaption ? '<p class="img-credit">' + captionHtml(s) + "</p>" : "") +
      '<p class="eyebrow">' + esc(s.category) + "</p>" +
      '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
      "<p>" + esc(s.summary) + "</p></article>";
  }

  function render(all, fresh) {
    var pubSection = document.getElementById("published-section");
    if (pubSection) {
      if (fresh.length) {
        pubSection.hidden = false;
        document.getElementById("published-cards").innerHTML = fresh.map(card).join("");
      } else {
        pubSection.hidden = true;
      }
    }

    var lead = all[0];
    var ticker = document.getElementById("ticker-items");
    if (ticker) {
      ticker.innerHTML = all.slice(0, 6).map(function (s) {
        return '<a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a>";
      }).join("");
    }

    var leadEl = document.getElementById("lead-story");
    if (leadEl && lead) {
      leadEl.innerHTML =
        '<p class="eyebrow">' + esc(lead.category) + "</p>" +
        '<h2><a href="' + articleUrl(lead) + '">' + esc(lead.headline) + "</a></h2>" +
        '<p class="standfirst">' + esc(lead.summary) + "</p>" +
        '<p class="byline">' + esc(lead.author) + "</p>" +
        "<figure>" + imgPh(lead, "Lead image — labelled AI-generated illustration") +
        "<figcaption>" + captionHtml(lead) + "</figcaption></figure>";
    }

    var secondary = document.getElementById("secondary-stories");
    if (secondary) {
      secondary.innerHTML = all.slice(1, 5).map(function (s) {
        return '<article class="story">' + imgPh(s) +
          '<p class="eyebrow">' + esc(s.category) + "</p>" +
          '<h3><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></h3>" +
          "<p>" + esc(s.summary) + "</p>" +
          '<p class="byline">' + esc(s.author) + "</p></article>";
      }).join("");
    }

    var mostRead = document.getElementById("most-read");
    if (mostRead) {
      mostRead.innerHTML = all.slice(0, 5).map(function (s) {
        return '<li><a href="' + articleUrl(s) + '">' + esc(s.headline) + "</a></li>";
      }).join("");
    }

    ["India", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"].forEach(function (section) {
      var el = document.getElementById("section-" + section.toLowerCase());
      if (!el) return;
      var inSection = all.filter(function (s) { return s.category === section; });
      if (!inSection.length) {
        el.innerHTML = '<p class="empty">No stories in ' + esc(section) + " yet. Approved stories will appear here.</p>";
        return;
      }
      el.innerHTML = inSection.slice(0, 4).map(card).join("");
    });
  }

  render(TR.stories, []);
  TR.fetchDbStories().then(function (dbStories) {
    if (!dbStories.length) return;
    var merged = TR.mergeStories(dbStories);
    render(merged.all, merged.fresh);
  });
})();
