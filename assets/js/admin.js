/* The Reports — editorial approval queue (Supabase-backed).
   Editor login is by email+password or emailed magic link; Row Level Security restricts
   drafts/approvals/story writes to the editor account, so this page is
   safe to link publicly. Nothing publishes without editor approval:
   Approve copies the draft into `stories`, marks the draft published,
   and records the decision in `approvals`. */
(function () {
  "use strict";
  var TR = window.TheReports;
  var cfg = window.TheReportsConfig || {};
  var esc = TR.esc;
  var sb = TR.supabase();
  var editingId = null;
  var editingPublishedId = null;
  var busy = false;
  var drafts = [];       // current page of pending drafts, newest first
  var published = [];    // current page of stories, newest first
  var queueTotal = 0, flaggedTotal = 0;
  var queueCounts = { all: 0, photo: 0, nophoto: 0 };
  var publishedCounts = { all: 0, photo: 0, nophoto: 0 };
  var publishedFilteredTotal = 0;
  var publishedSearch = "";
  var PAGE_SIZE = 10;    // editor asked: 10 news per page
  var queuePage = 1, publishedPage = 1;
  var queueFilter = "all", publishedFilter = "all"; // all | photo | nophoto
  var editorEmail = null;

  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    window.setTimeout(function () { el.classList.remove("show"); }, 4200);
  }

  function fmt(iso) {
    var d = new Date(iso);
    return isNaN(d) ? (iso || "") : d.toLocaleString("en-IN", {
      day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true
    }) + " IST";
  }

  function show(viewId) {
    ["auth-view", "denied-view", "queue-view"].forEach(function (id) {
      document.getElementById(id).hidden = id !== viewId;
    });
    document.getElementById("admin-loading").hidden = true;
    document.getElementById("sign-out").hidden = viewId === "auth-view";
  }

  /* Body may be strings, {p}/{h} objects, or one long string (older
     seed/approved drafts). Normalise via data.js; headings round-trip
     through the edit textarea as "## Heading" lines. */
  function bodyToText(body) {
    var items = TR.normalizeBody ? TR.normalizeBody(body) : (body || []);
    return items.map(function (item) {
      return item && item.h != null ? "## " + item.h : (item && item.p != null ? item.p : String(item || ""));
    }).join("\n\n");
  }
  function textToBody(text) {
    return String(text || "").split(/\n\s*\n/).map(function (chunk) {
      chunk = chunk.trim();
      if (!chunk) return null;
      return chunk.indexOf("## ") === 0 ? { h: chunk.slice(3).trim() } : { p: chunk };
    }).filter(Boolean);
  }


  /* ---------- story photo (editor 2026-12-25, auto photo system
     removed): ONLY her own upload (Supabase Storage story-images).
     Remove clears it. Other image_urls are dropped on save/approve. */
  function uploadedPhotoUrl(url, caption) {
    var u = String(url || "").trim();
    if (/^https:\/\/[^\s"']+\/storage\/v1\/object\/public\/story-images\//i.test(u)) return u;
    return "";
  }
  function rowPhotoUrl(row) { return uploadedPhotoUrl(row && row.image_url, row && row.image_caption); }
  /* Visible photo link carries the headline (editor, 2026-12-26):
     /images/<headline-slug>--<story-slug>.webp everywhere, admin too.
     Raw storage URL is only the onerror fallback. */
  function headlineSlug(headline) {
    return String(headline || "story-photo").toLowerCase()
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      .slice(0, 100).replace(/-+$/g, "") || "story-photo";
  }
  function displayPhotoUrl(row, width) {
    if (!rowPhotoUrl(row)) return "";
    return "/images/" + headlineSlug(row.headline) + "--" +
      String(row.slug || "story") + ".webp?w=" + width;
  }
  function hasPhoto(row) { return !!rowPhotoUrl(row); }
  /* Clear per-story photo status: thumbnail + badge, so the editor can
     see at a glance which news has her uploaded photo and which not. */
  function photoStatus(row) {
    var url = rowPhotoUrl(row);
    if (url) {
      return '<div class="photo-status has-photo">' +
        '<img class="photo-thumb" src="' + esc(displayPhotoUrl(row, 200)) + '" alt="' + esc(row.headline || "Uploaded photo for this news") + '" loading="lazy" ' +
        'onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'' + esc(displayPhotoUrl(row, 1200)) + '\';}else{this.style.display=\'none\';}">' +
        '<span class="badge ok photo-badge">\u2713 Photo hai</span>' +
        (row.image_caption ? '<span class="photo-caption">' + esc(row.image_caption) + "</span>" : "") +
        "</div>";
    }
    return '<div class="photo-status no-photo">' +
      '<span class="photo-thumb photo-thumb-empty" aria-hidden="true">No photo</span>' +
      '<span class="badge warn photo-badge">\u2715 Photo nahi hai</span>' +
      '<span class="photo-caption">Photo nahi hai — Edit karke upload kar sakti ho</span></div>';
  }
  function filterBar(counts, filter, kind) {
    var opts = [["all", "Sab news", counts.all],
                ["photo", "Photo hai", counts.photo],
                ["nophoto", "Photo nahi hai", counts.nophoto]];
    return '<div class="admin-filter" role="group" aria-label="Photo filter">' +
      opts.map(function (o) {
        return '<button type="button" class="btn-ghost filter-btn' +
          (filter === o[0] ? " active" : "") + '" data-action="' + kind + '-filter" data-filter="' +
          o[0] + '" aria-pressed="' + (filter === o[0]) + '">' + o[1] + " (" + o[2] + ")</button>";
      }).join("") + "</div>";
  }
  /* Server-side pagination (2026-12-28): lists fetch ONE page of 10
     light rows at a time via range(), so every story is reachable
     without loading all 850+ rows (egress). pgInfo describes the
     fetched page against the exact filtered total. */
  function pgInfo(page, total, itemCount) {
    var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    var p = Math.min(Math.max(1, page), pages);
    var start = (p - 1) * PAGE_SIZE;
    return { page: p, pages: pages, total: total,
             from: itemCount ? start + 1 : 0, to: start + itemCount };
  }
  function paginationBar(pg, kind) {
    if (!pg.total) return "";
    return '<nav class="admin-pagination" aria-label="Pages">' +
      '<button type="button" class="btn-ghost" data-action="' + kind + '-prev"' +
        (pg.page <= 1 ? " disabled" : "") + ">\u2190 Previous</button>" +
      '<span class="page-info">Page ' + pg.page + " of " + pg.pages +
        " \u00b7 " + pg.from + "\u2013" + pg.to + " of " + pg.total + " news</span>" +
      '<button type="button" class="btn-ghost" data-action="' + kind + '-next"' +
        (pg.page >= pg.pages ? " disabled" : "") + ">Next \u2192</button></nav>";
  }
  function scrollToSection(id) {
    var el = document.getElementById(id);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function photoField(row) {
    var current = rowPhotoUrl(row);
    return '<div class="photo-field"><span class="photo-label">Photo</span>' +
      '<div class="photo-preview" data-photo-preview>' +
      (current ? '<img src="' + esc(displayPhotoUrl(row, 600)) + '" alt="' + esc(row.headline || "Current story photo") + '" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src=\'' + esc(displayPhotoUrl(row, 1200)) + '\';}">' :
        '<span class="photo-none">No photo</span>') + "</div>" +
      '<label>Upload photo<input type="file" name="photo" accept="image/*"></label>' +
      '<span class="photo-status" data-photo-status>Photo upload par apne aap chhoti (max 1200px, ~300 KB) ho jayegi.</span>' +
      (current ? '<button type="button" class="btn-ghost" data-action="remove-photo">Remove photo</button>' : "") +
      '<input type="hidden" name="removePhoto" value="">' +
      '<label>Photo caption<input name="imageCaption" value="' +
        esc(current ? (row.image_caption || "") : "") +
        '" placeholder="Caption / credit for the photo"></label></div>';
  }
  function safeFileName(name) {
    return String(name || "photo").toLowerCase().replace(/[^a-z0-9.]+/g, "-")
      .replace(/^-+|-+$/g, "") || "photo";
  }

  /* Auto-compress editor uploads in the browser (free, works on mobile
     Safari): max 1200px wide, WebP/JPEG quality steps down until
     ~300 KB. PNG transparency flattens on white for JPEG. */
  function fmtKB(n){return n>=1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.round(n/1024))+" KB";}
  function loadBitmap(file){
    if(window.createImageBitmap){
      try{return createImageBitmap(file,{imageOrientation:"from-image"}).catch(function(){return createImageBitmap(file);});}
      catch(e){}
    }
    return new Promise(function(resolve,reject){
      var url=URL.createObjectURL(file),img=new Image();
      img.onload=function(){resolve(img);};
      img.onerror=function(){URL.revokeObjectURL(url);reject(new Error("photo padhi nahi gayi"));};
      img.src=url;
    });
  }
  function canvasBlob(canvas,type,q){
    return new Promise(function(resolve){
      if(canvas.toBlob)canvas.toBlob(resolve,type,q);
      else{try{var d=canvas.toDataURL(type,q),b=atob(d.split(",")[1]),a=new Uint8Array(b.length);
        for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);resolve(new Blob([a],{type:type}));}catch(e){resolve(null);}}
    });
  }
  function compressPhoto(file){
    if(file.type==="image/gif")return Promise.resolve(file); // keep animation
    return loadBitmap(file).then(function(src){
      var w0=src.width||src.naturalWidth,h0=src.height||src.naturalHeight;
      if(!w0||!h0)throw new Error("photo size nahi mila");
      var scale=Math.min(1,1200/w0),w=Math.max(1,Math.round(w0*scale)),h=Math.max(1,Math.round(h0*scale));
      var canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
      var ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
      ctx.drawImage(src,0,0,w,h); if(src.close)src.close();
      var qualities=[0.82,0.74,0.66,0.58,0.5];
      function attempt(i){
        var q=qualities[Math.min(i,qualities.length-1)];
        return canvasBlob(canvas,"image/webp",q).then(function(blob){
          if(!blob||blob.type!=="image/webp")return canvasBlob(canvas,"image/jpeg",q);
          return blob;
        }).then(function(blob){
          if(blob&&blob.size<=300*1024)return blob;
          if(i<qualities.length-1)return attempt(i+1);
          if(w>800){w=Math.round(w*0.8);h=Math.round(h*0.8);canvas.width=w;canvas.height=h;
            ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);
            return loadBitmap(file).then(function(s2){ctx.drawImage(s2,0,0,w,h);if(s2.close)s2.close();return attempt(2);});}
          return blob;
        });
      }
      return attempt(0).then(function(blob){
        if(!blob||blob.size>=file.size&&w0<=1200)return file;
        var ext=blob.type==="image/webp"?"webp":"jpg";
        var name=file.name.replace(/\.[^.]+$/,"")+"."+ext;
        try{return new File([blob],name,{type:blob.type});}
        catch(e){blob.name=name;return blob;}
      });
    }).catch(function(){return file;}); // never block upload on compress failure
  }
  /* Resolve the photo fields of an edit form: upload a newly chosen file
     to Storage, honour Remove, otherwise keep the existing uploaded photo.
     Resolves {image_url, image_caption}; rejects with a plain message. */
  function resolvePhoto(form, slug, existingUrl) {
    var caption = form.elements.imageCaption.value.trim() || null;
    var fileInput = form.elements.photo;
    var file = fileInput && fileInput.files && fileInput.files[0];
    if (form.elements.removePhoto.value === "1" && !file) {
      return Promise.resolve({ image_url: null, image_caption: null });
    }
    if (!file) {
      var keep = uploadedPhotoUrl(existingUrl, caption) || null;
      return Promise.resolve({ image_url: keep, image_caption: keep ? caption : null });
    }
    if (file.type && file.type.indexOf("image/") !== 0) {
      return Promise.reject(new Error("that file is not an image — choose a photo file"));
    }
    if (file.size > 10 * 1024 * 1024) {
      return Promise.reject(new Error("photo is larger than 10 MB — choose a smaller photo"));
    }
    var ready = form._compressedPhoto || compressPhoto(file);
    return ready.then(function (small) {
    /* Image link carries the headline (editor, 2026-12-26): the stored
       filename is the headline slug, not the phone's IMG_1234 name. */
    var headline = form.elements.headline ? form.elements.headline.value : "";
    var nameSlug = String(headline || slug || "story-photo").toLowerCase()
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      .slice(0, 100).replace(/-+$/g, "") || "story-photo";
    var extMatch = String(small.name || file.name).match(/\.([a-z0-9]+)$/i);
    var ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
    var path = (slug || "story") + "/" + nameSlug + "-" + Date.now() + "." + ext;
    return sb.storage.from("story-images")
      .upload(path, small, { upsert: false, contentType: small.type || undefined, cacheControl: "31536000" })
      .then(function (res) {
        if (res.error) throw new Error("photo upload failed: " + res.error.message);
        var pub = sb.storage.from("story-images").getPublicUrl(path);
        var url = pub && pub.data ? pub.data.publicUrl : "";
        if (!url) throw new Error("photo uploaded but its public link could not be read");
        return { image_url: url, image_caption: caption };
      });
    });
  }

  /* ---------- rendering ---------- */

  function draftCard(d) {
    var normSources = TR.normalizeSources ? TR.normalizeSources(d.sources) : (d.sources || []);
    var sources = normSources.map(function (s) {
      return s.url
        ? '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + "</a></li>"
        : "<li>" + esc(s.name) + "</li>";
    }).join("");
    var cross = d.cross_checked
      ? '<span class="badge ok">Cross-checked · ' + normSources.length + " sources</span>"
      : '<span class="badge warn">Needs cross-check · single source</span>';

    var editForm = "";
    if (editingId === d.id) {
      editForm =
        '<form class="edit-form" data-edit-form="' + esc(d.id) + '">' +
        '<label>Headline<input name="headline" value="' + esc(d.headline) + '" required></label>' +
        '<label>Summary<textarea name="summary" rows="3" required>' + esc(d.summary) + "</textarea></label>" +
        '<label>Body (one paragraph per blank line; ## for a heading; paste an X or Instagram post link to embed it)<textarea name="body" rows="12" required>' +
          esc(bodyToText(d.body)) + "</textarea></label>" +
        '<label>Category<select name="category">' +
          ["India", "Madhya Pradesh", "Politics", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"].map(function (c) {
            return '<option' + (c === d.category ? " selected" : "") + ">" + c + "</option>";
          }).join("") + "</select></label>" +
        '<label>Slug<input name="slug" value="' + esc(d.slug || "") + '" required></label>' +
        '<label>Meta title<input name="metaTitle" value="' + esc(d.meta_title || "") + '"></label>' +
        '<label>Meta description<textarea name="metaDescription" rows="2">' + esc(d.meta_description || "") + "</textarea></label>" +
        '<label>Tags (comma separated)<input name="tags" value="' + esc((d.tags || []).join(", ")) + '"></label>' +
        photoField(d) +
        '<div class="actions"><button type="submit" class="btn-approve">Save edits</button>' +
        '<button type="button" class="btn-ghost" data-action="cancel-edit" data-id="' + esc(d.id) + '">Cancel</button></div>' +
        "</form>";
    }

    return '<article class="draft" id="draft-' + esc(d.id) + '">' +
      '<p class="eyebrow">' + esc(d.category) + "</p>" + photoStatus(d) +
      "<h3>" + esc(d.headline) + "</h3>" +
      '<p class="summary">' + esc(d.summary) + "</p>" +
      "<p>" + cross + ' <span class="badge">Score ' + esc(d.score != null ? d.score : "—") + "</span>" +
      ' <span class="badge">Drafted ' + esc(fmt(d.created_at)) + "</span></p>" +
      "<dl>" +
        "<dt>Slug</dt><dd>/" + esc(d.slug || "") + "</dd>" +
        "<dt>Meta title</dt><dd>" + esc(d.meta_title || "") + "</dd>" +
        "<dt>Meta description</dt><dd>" + esc(d.meta_description || "") + "</dd>" +
        "<dt>Tags</dt><dd>" + esc((d.tags || []).join(", ")) + "</dd>" +
      "</dl>" +
      '<p><strong>Sources</strong></p><ul class="sources">' + sources + "</ul>" +
      '<div class="actions">' +
        '<button class="btn-approve" data-action="approve" data-id="' + esc(d.id) + '">Approve &amp; publish</button>' +
        '<button class="btn-ghost" data-action="edit" data-id="' + esc(d.id) + '">Edit</button>' +
        '<button class="btn-reject" data-action="reject" data-id="' + esc(d.id) + '">Reject</button>' +
      "</div>" + editForm + "</article>";
  }

  function render() {
    document.getElementById("stat-pending").textContent = queueTotal;
    document.getElementById("stat-published").textContent =
      (typeof publishedTotal === "number" ? publishedTotal : published.length);
    document.getElementById("stat-flagged").textContent = flaggedTotal;

    var queue = document.getElementById("queue");
    var queuePg = pgInfo(queuePage, queueCounts[queueFilter] || 0, drafts.length);
    queuePage = queuePg.page;
    queue.innerHTML = queueTotal
      ? filterBar(queueCounts, queueFilter, "queue") +
        '<p class="page-info">Showing ' + queuePg.from + "\u2013" + queuePg.to +
        " of " + queuePg.total + " pending drafts</p>" +
        (drafts.length ? drafts.map(draftCard).join("")
          : '<p class="empty">Is filter mein koi news nahi hai.</p>') +
        paginationBar(queuePg, "queue")
      : '<p class="empty">Approval queue is empty. New AI drafts will appear here for review.</p>';

    var pub = document.getElementById("published-list");
    var pubPg = pgInfo(publishedPage, publishedFilteredTotal, published.length);
    publishedPage = pubPg.page;
    var searchBar =
      '<form class="admin-search" data-published-search-form>' +
      '<label>Search published news <input id="published-search-input" type="search" ' +
      'placeholder="Headline likho\u2026" value="' + esc(publishedSearch) + '"></label>' +
      '<button type="submit" class="btn-ghost">Search</button>' +
      (publishedSearch
        ? '<button type="button" class="btn-ghost" data-action="published-search-clear">Clear</button>'
        : "") + "</form>";
    pub.innerHTML = searchBar +
      (publishedTotal
      ? filterBar(publishedCounts, publishedFilter, "published") +
        '<p class="page-info">Showing ' + pubPg.from + "\u2013" + pubPg.to +
        " of " + pubPg.total + " published stories" +
        (publishedSearch ? ' matching \u201c' + esc(publishedSearch) + '\u201d' : "") +
        (publishedFilter !== "all" ? " (photo filter on)" : "") + "</p>" +
        (published.length ? published.map(function (s) {
          var editForm = "";
          if (editingPublishedId === s.id) {
            editForm =
              '<form class="edit-form" data-edit-published-form="' + esc(s.id) + '">' +
              '<label>Headline<input name="headline" value="' + esc(s.headline) + '" required></label>' +
              '<label>Summary<textarea name="summary" rows="3" required>' + esc(s.summary) + "</textarea></label>" +
              '<label>Body (one paragraph per blank line; ## for a heading; paste an X or Instagram post link to embed it)<textarea name="body" rows="14" required>' +
                esc(bodyToText(s.body)) + "</textarea></label>" +
              '<label>Category<select name="category">' +
                ["India", "Madhya Pradesh", "Politics", "World", "Business", "Technology", "Sports", "Entertainment", "Opinion"].map(function (c) {
                  return '<option' + (c === s.category ? " selected" : "") + ">" + c + "</option>";
                }).join("") + "</select></label>" +
              '<label>Tags (comma separated)<input name="tags" value="' + esc((s.tags || []).join(", ")) + '"></label>' +
              photoField(s) +
              '<div class="actions"><button type="submit" class="btn-approve">Save changes</button>' +
              '<button type="button" class="btn-ghost" data-action="cancel-edit-published" data-id="' +
              esc(s.id) + '">Cancel</button></div></form>';
          }
          return '<article class="draft"><p class="eyebrow">' + esc(s.category) + "</p>" + photoStatus(s) +
            '<h3><a href="/news/' + encodeURIComponent(s.slug) + '">' + esc(s.headline) + "</a></h3>" +
            '<p class="summary">' + esc(s.summary) + "</p>" +
            '<p><span class="badge ok">Published ' + esc(fmt(s.published_at)) + "</span></p>" +
            '<div class="actions">' +
            '<button class="btn-ghost" data-action="edit-published" data-id="' + esc(s.id) + '">Edit</button>' +
            '<button class="btn-reject" data-action="unpublish" data-id="' + esc(s.id) +
            '">Unpublish</button></div>' + editForm + "</article>";
        }).join("") : '<p class="empty">Is search/filter mein koi news nahi hai.</p>') +
        paginationBar(pubPg, "published")
      : '<p class="empty">No stories in the database yet. Approved stories will be listed here and on the homepage.</p>');
  }

  /* ---------- data ---------- */

  /* Egress fix 2026-12-28: was select("*") on ALL drafts (every status)
     + ALL stories incl. bodies on every load/approve/reject — several
     MB per click. Now light fields, pending drafts only, one server
     page of 10 at a time (range queries + exact head counts, so the
     854 total and the list always agree); a row's body is fetched on
     demand for approve/edit only. */
  var DRAFT_LIGHT = "id,slug,headline,summary,category,author,sources,tags," +
    "meta_title,meta_description,image_url,image_caption,ai_assisted," +
    "cross_checked,score,status,created_at";
  var STORY_LIGHT = "id,draft_id,slug,headline,summary,category,author,tags," +
    "image_url,image_caption,published_at";
  var publishedTotal = null;
  /* Photo filter server-side: only her Storage uploads count as photo. */
  function photoQuery(q, filter) {
    if (filter === "photo") return q.ilike("image_url", "%/storage/v1/object/public/story-images/%");
    if (filter === "nophoto") return q.or("image_url.is.null,image_url.not.ilike.*story-images*");
    return q;
  }
  function searchQuery(q) {
    var term = publishedSearch.replace(/[%_\\]/g, "").trim();
    return term ? q.ilike("headline", "%" + term + "%") : q;
  }
  function headCount(table, build) {
    var q = sb.from(table).select("id", { count: "exact", head: true });
    return build(q).then(function (res) {
      return (!res.error && typeof res.count === "number") ? res.count : 0;
    }, function () { return 0; });
  }
  function loadAll() {
    var qFrom = (queuePage - 1) * PAGE_SIZE;
    var pFrom = (publishedPage - 1) * PAGE_SIZE;
    return Promise.all([
      photoQuery(sb.from("drafts").select(DRAFT_LIGHT, { count: "exact" })
        .eq("status", "pending"), queueFilter)
        .order("created_at", { ascending: false }).range(qFrom, qFrom + PAGE_SIZE - 1),
      photoQuery(searchQuery(sb.from("stories").select(STORY_LIGHT, { count: "exact" })),
        publishedFilter)
        .order("published_at", { ascending: false }).range(pFrom, pFrom + PAGE_SIZE - 1),
      headCount("stories", function (q) { return q; }),
      headCount("drafts", function (q) { return q.eq("status", "pending"); }),
      headCount("drafts", function (q) {
        return q.eq("status", "pending").eq("cross_checked", false); }),
      headCount("drafts", function (q) {
        return photoQuery(q.eq("status", "pending"), "photo"); }),
      headCount("stories", function (q) { return searchQuery(q); }),
      headCount("stories", function (q) { return photoQuery(searchQuery(q), "photo"); })
    ]).then(function (results) {
      var dRes = results[0], sRes = results[1];
      if (dRes.error) throw new Error("Could not load drafts: " + dRes.error.message);
      if (sRes.error) throw new Error("Could not load published stories: " + sRes.error.message);
      drafts = dRes.data || [];
      published = sRes.data || [];
      publishedTotal = results[2];
      queueTotal = results[3];
      flaggedTotal = results[4];
      queueCounts = { all: queueTotal, photo: results[5],
                      nophoto: Math.max(0, queueTotal - results[5]) };
      publishedCounts = { all: results[6], photo: results[7],
                          nophoto: Math.max(0, results[6] - results[7]) };
      publishedFilteredTotal = (typeof sRes.count === "number")
        ? sRes.count : published.length;
      /* Page went past the end (approve/reject shrank the list): step
         back to the last real page and refetch that one page only. */
      var qPages = Math.max(1, Math.ceil((queueCounts[queueFilter] || 0) / PAGE_SIZE));
      var pPages = Math.max(1, Math.ceil(publishedFilteredTotal / PAGE_SIZE));
      if (queuePage > qPages || publishedPage > pPages) {
        queuePage = Math.min(queuePage, qPages);
        publishedPage = Math.min(publishedPage, pPages);
        return loadAll();
      }
      render();
    });
  }
  function ensureBody(table, row) {
    if (!row || row.body) return Promise.resolve(row);
    return sb.from(table).select("body").eq("id", row.id).single()
      .then(function (res) {
        if (res.error) throw new Error("Could not load story body: " + res.error.message);
        row.body = res.data && res.data.body;
        return row;
      });
  }

  function recordApproval(draftId, action, note) {
    return sb.from("approvals").insert({
      draft_id: draftId, editor: editorEmail, action: action, note: note || null
    }).then(function (res) {
      if (res.error) throw new Error("decision log failed: " + res.error.message);
    });
  }

  function guard(promise, successMsg) {
    if (busy) return;
    busy = true;
    promise.then(function () {
      return loadAll();
    }).then(function () {
      toast(successMsg);
    }).catch(function (err) {
      toast("Something went wrong — " + err.message);
      loadAll().catch(function () {});
    }).then(function () { busy = false; });
  }

  function approve(id) {
    var d = drafts.find(function (x) { return x.id === id; });
    if (!d || busy) return;
    if (!d.cross_checked && !window.confirm(
      "This draft has a single source and is flagged for cross-check. Publish anyway?")) return;
    var now = new Date().toISOString();
    guard(
      ensureBody("drafts", d).then(function () {
        return sb.from("stories").insert({
        draft_id: d.id,
        slug: d.slug,
        headline: d.headline,
        summary: d.summary,
        body: TR.normalizeBody ? TR.normalizeBody(d.body) : (d.body || []),
        category: d.category,
        author: d.author || "The Reports Desk",
        sources: d.sources || [],
        tags: d.tags || [],
        meta_title: d.meta_title || null,
        meta_description: d.meta_description || null,
        image_url: rowPhotoUrl(d) || null,
        image_caption: rowPhotoUrl(d) ? (d.image_caption || null) : null,
        ai_assisted: d.ai_assisted !== false,
        published_at: now,
        updated_at: now
        });
      }).then(function (res) {
        if (res.error) throw new Error("publish failed: " + res.error.message);
        return sb.from("drafts")
          .update({ status: "published", updated_at: now }).eq("id", d.id);
      }).then(function (res) {
        if (res.error) throw new Error("story published, but draft status update failed: " + res.error.message);
        return recordApproval(d.id, "approved");
      }).then(function () { editingId = null;
        fetch("/api/sitemap", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: d.slug }) }).catch(function () {});
      }),
      "Approved and published to the homepage."
    );
  }

  function reject(id) {
    var d = drafts.find(function (x) { return x.id === id; });
    if (!d || busy) return;
    if (!window.confirm("Reject this draft? It will leave the pending queue.")) return;
    guard(
      sb.from("drafts")
        .update({ status: "rejected", updated_at: new Date().toISOString() }).eq("id", id)
        .then(function (res) {
          if (res.error) throw new Error("reject failed: " + res.error.message);
          return recordApproval(id, "rejected");
        }).then(function () { if (editingId === id) editingId = null; }),
      "Draft rejected."
    );
  }

  function unpublish(storyId) {
    var s = published.find(function (x) { return x.id === storyId; });
    if (!s || busy) return;
    if (!window.confirm("Unpublish this story? It will be removed from the site and its draft returned to the queue.")) return;
    var draft = drafts.find(function (d) {
      return d.id === s.draft_id || d.slug === s.slug;
    });
    guard(
      (draft ? Promise.resolve(draft)
        : sb.from("drafts").select("id").eq("slug", s.slug).limit(1)
            .then(function (res) { draft = res.data && res.data[0]; }))
      .then(function () { return sb.from("stories").delete().eq("id", storyId); })
        .then(function (res) {
          if (res.error) throw new Error("unpublish failed: " + res.error.message);
          if (!draft) return null;
          return sb.from("drafts")
            .update({ status: "pending", updated_at: new Date().toISOString() })
            .eq("id", draft.id);
        }).then(function (res) {
          if (res && res.error) throw new Error("story removed, but draft restore failed: " + res.error.message);
          if (draft) return recordApproval(draft.id, "unpublished");
          return null;
        }),
      "Story unpublished and draft returned to the queue."
    );
  }

  /* ---------- events ---------- */

  document.addEventListener("change", function (e) {
    if (!e.target.matches('input[type="file"][name="photo"]')) return;
    var form = e.target.closest("form");
    var preview = form && form.querySelector("[data-photo-preview]");
    var file = e.target.files && e.target.files[0];
    if (form) form.elements.removePhoto.value = "";
    if (preview && file && window.URL && URL.createObjectURL) {
      preview.innerHTML = '<img src="' + URL.createObjectURL(file) + '" alt="Chosen photo preview">';
    }
    if (form && file) {
      var status = form.querySelector("[data-photo-status]");
      if (status) status.textContent = "Photo chhoti ho rahi hai\u2026 (" + fmtKB(file.size) + ")";
      form._compressedPhoto = compressPhoto(file).then(function (small) {
        if (status) status.textContent = "Photo ready: " + fmtKB(file.size) + " \u2192 " + fmtKB(small.size) + " (apne aap compress ho gayi)";
        return small;
      });
    }
  });

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    if (btn.getAttribute("data-action") === "remove-photo") {
      var form = btn.closest("form");
      if (form) {
        form.elements.removePhoto.value = "1";
        form.elements.photo.value = "";
        var preview = form.querySelector("[data-photo-preview]");
        if (preview) preview.innerHTML = '<span class="photo-none">Photo will be removed on save</span>';
      }
      return;
    }
    var id = btn.getAttribute("data-id");
    var action = btn.getAttribute("data-action");
    if (action === "queue-prev" || action === "queue-next") {
      queuePage = Math.max(1, queuePage + (action === "queue-next" ? 1 : -1));
      loadAll().then(function () { scrollToSection("pending-head"); })
        .catch(function (err) { toast(err.message); }); return;
    }
    if (action === "published-prev" || action === "published-next") {
      publishedPage = Math.max(1, publishedPage + (action === "published-next" ? 1 : -1));
      loadAll().then(function () { scrollToSection("published-head"); })
        .catch(function (err) { toast(err.message); }); return;
    }
    if (action === "queue-filter") {
      queueFilter = btn.getAttribute("data-filter") || "all"; queuePage = 1;
      loadAll().catch(function (err) { toast(err.message); }); return;
    }
    if (action === "published-filter") {
      publishedFilter = btn.getAttribute("data-filter") || "all"; publishedPage = 1;
      loadAll().catch(function (err) { toast(err.message); }); return;
    }
    if (action === "published-search-clear") {
      publishedSearch = ""; publishedPage = 1;
      loadAll().catch(function (err) { toast(err.message); }); return;
    }
    if (action === "approve") approve(id);
    else if (action === "reject") reject(id);
    else if (action === "unpublish") unpublish(id);
    else if (action === "edit") {
      var dRow = drafts.find(function (x) { return x.id === id; });
      ensureBody("drafts", dRow).then(function () { editingId = id; render(); })
        .catch(function (err) { toast(err.message); });
    }
    else if (action === "cancel-edit") { editingId = null; render(); }
    else if (action === "edit-published") {
      var sRow = published.find(function (x) { return x.id === id; });
      ensureBody("stories", sRow).then(function () { editingPublishedId = id; render(); })
        .catch(function (err) { toast(err.message); });
    }
    else if (action === "cancel-edit-published") { editingPublishedId = null; render(); }
  });

  document.addEventListener("submit", function (e) {
    var searchForm = e.target.closest("[data-published-search-form]");
    if (searchForm) {
      e.preventDefault();
      var input = document.getElementById("published-search-input");
      publishedSearch = input ? input.value.trim() : "";
      publishedPage = 1;
      loadAll().catch(function (err) { toast(err.message); });
      return;
    }
    var pubForm = e.target.closest("[data-edit-published-form]");
    if (pubForm) {
      e.preventDefault();
      var pubId = pubForm.getAttribute("data-edit-published-form");
      var pfd = new FormData(pubForm);
      var pubStory = published.find(function (x) { return x.id === pubId; }) || {};
      guard(
        resolvePhoto(pubForm, pubStory.slug, pubStory.image_url).then(function (photo) {
          return sb.from("stories").update({
            headline: pfd.get("headline").trim(),
            summary: pfd.get("summary").trim(),
            body: textToBody(pfd.get("body")),
            category: pfd.get("category"),
            tags: pfd.get("tags").split(",").map(function (t) { return t.trim(); }).filter(Boolean),
            image_url: photo.image_url,
            image_caption: photo.image_caption,
            updated_at: new Date().toISOString()
          }).eq("id", pubId);
        })
          .then(function (res) {
            if (res.error) throw new Error("save failed: " + res.error.message);
          }).then(function () { editingPublishedId = null; }),
        "Published story updated."
      );
      return;
    }
    var form = e.target.closest("[data-edit-form]");
    if (!form) return;
    e.preventDefault();
    var id = form.getAttribute("data-edit-form");
    var fd = new FormData(form);
    var draftRow = drafts.find(function (x) { return x.id === id; }) || {};
    guard(
      resolvePhoto(form, fd.get("slug").trim(), draftRow.image_url).then(function (photo) {
        return sb.from("drafts").update({
          headline: fd.get("headline").trim(),
          summary: fd.get("summary").trim(),
          body: textToBody(fd.get("body")),
          category: fd.get("category"),
          slug: fd.get("slug").trim(),
          meta_title: fd.get("metaTitle").trim() || null,
          meta_description: fd.get("metaDescription").trim() || null,
          tags: fd.get("tags").split(",").map(function (t) { return t.trim(); }).filter(Boolean),
          image_url: photo.image_url,
          image_caption: photo.image_caption,
          updated_at: new Date().toISOString()
        }).eq("id", id);
      })
        .then(function (res) {
          if (res.error) throw new Error("save failed: " + res.error.message);
          return recordApproval(id, "edited");
        }).then(function () { editingId = null; }),
      "Edits saved. Draft is still pending approval."
    );
  });

  document.getElementById("refresh-queue").addEventListener("click", function () {
    loadAll().then(function () { toast("Queue refreshed."); })
      .catch(function (err) { toast("Refresh failed — " + err.message); });
  });

  function signOut() {
    sb.auth.signOut().then(function () { applySession(null); });
  }
  document.getElementById("sign-out").addEventListener("click", function (e) {
    e.preventDefault(); signOut();
  });
  document.getElementById("denied-sign-out").addEventListener("click", signOut);

  /* ---------- auth ---------- */

  var loginForm = document.getElementById("login-form");
  var loginStatus = document.getElementById("login-status");

  function loginEmail() {
    return (loginForm.elements.email.value || "").trim();
  }

  // Password sign-in is the primary route.
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = loginEmail();
    var password = loginForm.elements.password.value || "";
    var btn = document.getElementById("password-btn");
    if (!email || !password) {
      loginStatus.textContent = "Enter your email and password.";
      return;
    }
    if (!sb) {
      loginStatus.textContent = "The newsroom backend could not be reached. Reload and try again.";
      return;
    }
    btn.disabled = true;
    loginStatus.textContent = "Signing in…";
    sb.auth.signInWithPassword({ email: email, password: password })
      .then(function (res) {
        btn.disabled = false;
        if (res.error) {
          loginStatus.textContent = "Sign-in failed: " + res.error.message;
        } else {
          loginStatus.textContent = "Signed in. Opening the approval queue…";
          loginForm.elements.password.value = "";
          if (res.data && res.data.session) applySession(res.data.session);
        }
      })
      .catch(function (err) {
        btn.disabled = false;
        loginStatus.textContent = "Sign-in failed: " + err.message;
      });
  });

  // Emailed sign-in link, as a fallback.
  document.getElementById("magic-btn").addEventListener("click", function () {
    var email = loginEmail();
    var btn = document.getElementById("magic-btn");
    if (!email) {
      loginStatus.textContent = "Enter your email first, then request a sign-in link.";
      return;
    }
    if (!sb) {
      loginStatus.textContent = "The newsroom backend could not be reached. Reload and try again.";
      return;
    }
    btn.disabled = true;
    loginStatus.textContent = "Sending sign-in link…";
    sb.auth.signInWithOtp({
      email: email,
      options: {
        emailRedirectTo: "https://thereports.co.in/admin.html",
        shouldCreateUser: false
      }
    }).then(function (res) {
      btn.disabled = false;
      loginStatus.textContent = res.error
        ? "Could not send the link: " + res.error.message
        : "Email sent to " + email + ". Open the link in this browser.";
    }).catch(function (err) {
      btn.disabled = false;
      loginStatus.textContent = "Could not send the link: " + err.message;
    });
  });

  // OTP code entry: works even when the emailed link opens in a
  // different in-app browser than this page (common on phones).
  var otpForm = document.getElementById("otp-form");
  if (otpForm) {
    otpForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = loginEmail();
      var code = (otpForm.elements.code.value || "").replace(/\D/g, "");
      var status = document.getElementById("otp-status");
      var btn = document.getElementById("otp-btn");
      if (!email) {
        status.textContent = "Enter your email above first.";
        return;
      }
      if (!sb) {
        status.textContent = "The newsroom backend could not be reached. Reload and try again.";
        return;
      }
      if (code.length !== 6) {
        status.textContent = "Enter the 6-digit code from the email.";
        return;
      }
      btn.disabled = true;
      status.textContent = "Verifying code…";
      sb.auth.verifyOtp({ email: email, token: code, type: "email" })
        .then(function (res) {
          btn.disabled = false;
          if (res.error) {
            status.textContent = "That code did not work: " + res.error.message +
              " Codes expire quickly — request a fresh email and use the newest code.";
          } else {
            status.textContent = "Code accepted. Opening the approval queue…";
            if (res.data && res.data.session) applySession(res.data.session);
          }
        })
        .catch(function (err) {
          btn.disabled = false;
          status.textContent = "That code did not work: " + err.message;
        });
    });
  }

  function applySession(session) {
    var email = session && session.user ? session.user.email : null;
    if (!email) {
      editorEmail = null;
      show("auth-view");
      return;
    }
    var editorEmails = (cfg.EDITOR_EMAILS || [cfg.EDITOR_EMAIL]).map(function (e) {
      return String(e || "").toLowerCase();
    });
    if (editorEmails.indexOf(email.toLowerCase()) === -1) {
      editorEmail = null;
      document.getElementById("denied-email").textContent = email;
      show("denied-view");
      return;
    }
    editorEmail = email;
    document.getElementById("editor-line").textContent =
      "Signed in as editor (" + email + "). Decisions are saved to the database and logged.";
    show("queue-view");
    loadAll().catch(function (err) {
      document.getElementById("queue").innerHTML =
        '<p class="empty">Could not load the queue: ' + esc(err.message) + "</p>";
    });
  }

  if (!sb) {
    document.getElementById("admin-loading").textContent =
      "The newsroom backend could not be reached (Supabase client failed to load). Check your connection and reload.";
    return;
  }

  var sessionSettled = false;
  function settle(session) {
    sessionSettled = true;
    applySession(session);
  }
  // Never leave the editor staring at "Checking editor session…":
  // if the session check hangs, fall back to the login form.
  setTimeout(function () {
    if (!sessionSettled) settle(null);
  }, 6000);

  sb.auth.getSession().then(function (res) {
    settle(res.data ? res.data.session : null);
  }).catch(function () { settle(null); });

  sb.auth.onAuthStateChange(function (_event, session) {
    // Defer out of the auth callback to avoid supabase-js lock deadlocks
    // when applySession triggers further Supabase queries.
    setTimeout(function () { settle(session); }, 0);
  });
})();
