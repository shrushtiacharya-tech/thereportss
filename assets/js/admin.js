/* The Reports — editorial approval queue (MVP, localStorage-backed).
   Production: same workflow against Supabase tables (pipeline/schema.sql)
   behind authenticated admin access. Nothing publishes without approval. */
(function () {
  "use strict";
  var TR = window.TheReports;
  var esc = TR.esc;
  var editingId = null;

  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    window.setTimeout(function () { el.classList.remove("show"); }, 3200);
  }

  function fmt(iso) {
    var d = new Date(iso);
    return isNaN(d) ? (iso || "") : d.toLocaleString("en-IN", {
      day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true
    }) + " IST";
  }

  function draftCard(d) {
    var seo = d.seo || {};
    var sources = (d.sources || []).map(function (s) {
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + "</a></li>";
    }).join("");
    var cross = d.crossChecked
      ? '<span class="badge ok">Cross-checked · ' + (d.sources || []).length + " sources</span>"
      : '<span class="badge warn">Needs cross-check · single source</span>';

    var editForm = "";
    if (editingId === d.id) {
      editForm =
        '<form class="edit-form" data-edit-form="' + esc(d.id) + '">' +
        '<label>Headline<input name="headline" value="' + esc(d.headline) + '" required></label>' +
        '<label>Summary<textarea name="summary" rows="3" required>' + esc(d.summary) + "</textarea></label>" +
        '<label>Category<select name="category">' +
          ["India", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"].map(function (c) {
            return '<option' + (c === d.category ? " selected" : "") + ">" + c + "</option>";
          }).join("") + "</select></label>" +
        '<label>Slug<input name="slug" value="' + esc(seo.slug || "") + '"></label>' +
        '<label>Meta title<input name="metaTitle" value="' + esc(seo.metaTitle || "") + '"></label>' +
        '<label>Meta description<textarea name="metaDescription" rows="2">' + esc(seo.metaDescription || "") + "</textarea></label>" +
        '<label>Tags (comma separated)<input name="tags" value="' + esc((seo.tags || []).join(", ")) + '"></label>' +
        '<label>Image prompt<textarea name="imagePrompt" rows="2">' + esc(d.imagePrompt || "") + "</textarea></label>" +
        '<div class="actions"><button type="submit" class="btn-approve">Save edits</button>' +
        '<button type="button" class="btn-ghost" data-action="cancel-edit" data-id="' + esc(d.id) + '">Cancel</button></div>' +
        "</form>";
    }

    return '<article class="draft" id="draft-' + esc(d.id) + '">' +
      '<p class="eyebrow">' + esc(d.category) + (d.demo ? ' <span class="demo-flag">DEMO DRAFT</span>' : "") + "</p>" +
      "<h3>" + esc(d.headline) + "</h3>" +
      '<p class="summary">' + esc(d.summary) + "</p>" +
      "<p>" + cross + ' <span class="badge">Score ' + esc(d.score != null ? d.score : "—") + "</span>" +
      ' <span class="badge">Drafted ' + esc(fmt(d.createdAt)) + "</span></p>" +
      "<dl>" +
        "<dt>Slug</dt><dd>/" + esc(seo.slug || "") + "</dd>" +
        "<dt>Meta title</dt><dd>" + esc(seo.metaTitle || "") + "</dd>" +
        "<dt>Meta description</dt><dd>" + esc(seo.metaDescription || "") + "</dd>" +
        "<dt>Tags</dt><dd>" + esc((seo.tags || []).join(", ")) + "</dd>" +
        "<dt>Image prompt</dt><dd>" + esc(d.imagePrompt || "") + "</dd>" +
      "</dl>" +
      '<p><strong>Sources</strong></p><ul class="sources">' + sources + "</ul>" +
      '<div class="actions">' +
        '<button class="btn-approve" data-action="approve" data-id="' + esc(d.id) + '">Approve &amp; publish</button>' +
        '<button class="btn-ghost" data-action="edit" data-id="' + esc(d.id) + '">Edit</button>' +
        '<button class="btn-reject" data-action="reject" data-id="' + esc(d.id) + '">Reject</button>' +
      "</div>" + editForm + "</article>";
  }

  function render() {
    var drafts = TR.getDrafts();
    var published = TR.getPublished();
    document.getElementById("stat-pending").textContent = drafts.length;
    document.getElementById("stat-published").textContent = published.length;
    document.getElementById("stat-flagged").textContent =
      drafts.filter(function (d) { return !d.crossChecked; }).length;

    var queue = document.getElementById("queue");
    queue.innerHTML = drafts.length
      ? drafts.map(draftCard).join("")
      : '<p class="empty">Approval queue is empty. New AI drafts will appear here for review.</p>';

    var pub = document.getElementById("published-list");
    pub.innerHTML = published.length
      ? published.map(function (s) {
          return '<article class="draft"><p class="eyebrow">' + esc(s.category) +
            (s.demo ? ' <span class="demo-flag">DEMO</span>' : "") + "</p>" +
            '<h3><a href="article.html?id=' + encodeURIComponent(s.id) + '">' + esc(s.headline) + "</a></h3>" +
            '<p class="summary">' + esc(s.summary) + "</p>" +
            '<p><span class="badge ok">Published ' + esc(fmt(s.publishedAt)) + "</span></p>" +
            '<div class="actions"><button class="btn-reject" data-action="unpublish" data-id="' + esc(s.id) +
            '">Unpublish</button></div></article>';
        }).join("")
      : '<p class="empty">Nothing approved yet in this browser. Approved stories will be listed here and on the homepage.</p>';
  }

  function approve(id) {
    var drafts = TR.getDrafts();
    var idx = drafts.findIndex(function (d) { return d.id === id; });
    if (idx < 0) return;
    var d = drafts[idx];
    if (!d.crossChecked && !window.confirm(
      "This draft has a single source and is flagged for cross-check. Publish anyway?")) return;
    var now = new Date().toISOString();
    var story = Object.assign({}, d, {
      status: "published", publishedAt: now, updatedAt: now,
      tags: (d.seo && d.seo.tags) || [],
      slug: (d.seo && d.seo.slug) || d.id,
      imageCaption: "AI-generated illustration. Not a photograph of a real event."
    });
    drafts.splice(idx, 1);
    TR.saveDrafts(drafts);
    var published = TR.getPublished();
    published.unshift(story);
    TR.savePublished(published);
    editingId = null;
    render();
    toast("Approved and published to the homepage feed.");
  }

  function reject(id) {
    if (!window.confirm("Reject this draft? It will be removed from the queue.")) return;
    TR.saveDrafts(TR.getDrafts().filter(function (d) { return d.id !== id; }));
    if (editingId === id) editingId = null;
    render();
    toast("Draft rejected and removed.");
  }

  function unpublish(id) {
    TR.savePublished(TR.getPublished().filter(function (s) { return s.id !== id; }));
    render();
    toast("Story unpublished.");
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var id = btn.getAttribute("data-id");
    var action = btn.getAttribute("data-action");
    if (action === "approve") approve(id);
    else if (action === "reject") reject(id);
    else if (action === "unpublish") unpublish(id);
    else if (action === "edit") { editingId = id; render(); }
    else if (action === "cancel-edit") { editingId = null; render(); }
  });

  document.addEventListener("submit", function (e) {
    var form = e.target.closest("[data-edit-form]");
    if (!form) return;
    e.preventDefault();
    var id = form.getAttribute("data-edit-form");
    var fd = new FormData(form);
    var drafts = TR.getDrafts().map(function (d) {
      if (d.id !== id) return d;
      d.headline = fd.get("headline").trim();
      d.summary = fd.get("summary").trim();
      d.category = fd.get("category");
      d.imagePrompt = fd.get("imagePrompt").trim();
      d.seo = {
        slug: fd.get("slug").trim(),
        metaTitle: fd.get("metaTitle").trim(),
        metaDescription: fd.get("metaDescription").trim(),
        tags: fd.get("tags").split(",").map(function (t) { return t.trim(); }).filter(Boolean)
      };
      return d;
    });
    TR.saveDrafts(drafts);
    editingId = null;
    render();
    toast("Edits saved. Draft is still pending approval.");
  });

  var reset = document.getElementById("reset-demo");
  if (reset) reset.addEventListener("click", function () {
    window.localStorage.removeItem("thereports_drafts_v1");
    window.localStorage.removeItem("thereports_published_v1");
    editingId = null;
    render();
    toast("Demo data reset.");
  });

  render();
})();
