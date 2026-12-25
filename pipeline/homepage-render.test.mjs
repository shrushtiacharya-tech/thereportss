/* Editor-uploaded photos only (2026-12-21): a Supabase story-images
   photo uploaded by Rashi in admin renders with the news; pipeline /
   file / static / fallback photos never render. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(root + p, "utf8");

function loadPortal(dbRows) {
  const elements = {};
  const el = (id) => (elements[id] ??= { innerHTML: "", textContent: "", hidden: true });
  const sandbox = {
    console, URL, URLSearchParams, Promise,
    document: { getElementById: el, title: "", querySelector: () => null },
  };
  sandbox.window = sandbox;
  sandbox.window.TheReportsConfig = {
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  };
  sandbox.window.supabase = {
    createClient: () => ({
      from: () => ({ select: () => ({ order: () => Promise.resolve({ data: dbRows, error: null }) }) }),
    }),
  };
  vm.createContext(sandbox);
  vm.runInContext(read("assets/js/data.js"), sandbox);
  vm.runInContext(read("assets/js/site.js"), sandbox);
  return { sandbox, elements };
}

const vantaraRow = {
  slug: "vantara-cza-approval", category: "India",
  headline: "Vantara animal centre gets CZA approval",
  summary: "The wildlife rescue centre received approval from the Central Zoo Authority.",
  body: [{ p: "The Central Zoo Authority has approved the centre." }],
  author: "The Reports Desk",
  published_at: "2026-12-19T21:00:00+05:30", updated_at: "2026-12-19T21:00:00+05:30",
  sources: ["PTI", { title: "The Hindu", link: "https://www.thehindu.com/x" },
    { source: "ANI", href: "https://aninews.in/y" }, "", null, {}],
  tags: ["Vantara", "wildlife"], image_url: "https://example.com/x.jpg", image_caption: "cap",
};

test("only editor-uploaded photos render, with caption (auto photo system removed 2026-12-25)", async () => {
  const uploaded = "https://avmyhdzoemnpnmrrtfov.supabase.co/storage/v1/object/public/story-images/vantara/123-photo.jpg";
  const row = { ...vantaraRow, image_url: uploaded, image_caption: "Vantara centre. Photo: Editor" };
  const { elements, sandbox } = loadPortal([row]);
  await new Promise((r) => setTimeout(r, 20));
  const html = Object.values(elements).map((e) => e.innerHTML).join("");
  assert.ok(html.includes(uploaded), "uploaded photo renders on homepage");
  assert.ok(html.includes("<figcaption>Vantara centre. Photo: Editor</figcaption>"), "caption renders");
  // Auto photos never render, even credited (system removed).
  const wiki = "https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg";
  assert.equal(sandbox.window.TheReports.storyPhoto(
    { imageUrl: wiki, imageCaption: "Photo: A / Wikimedia Commons (CC BY 4.0)" }), "");
  const flickr = "https://live.staticflickr.com/1/2_x.jpg";
  assert.equal(sandbox.window.TheReports.storyPhoto(
    { imageUrl: flickr, imageCaption: "Photo: A / Openverse (CC BY 4.0)" }), "");
  const TR = sandbox.window.TheReports;
  assert.equal(TR.storyPhoto({ imageUrl: uploaded }), uploaded);
  assert.equal(TR.storyPhoto({ image_url: uploaded }), uploaded);
  assert.equal(TR.storyPhotoCaption({ imageUrl: uploaded, imageCaption: "cap" }), "cap");
  for (const bad of ["https://example.com/x.jpg", "https://upload.wikimedia.org/x.jpg",
                     "assets/img/stories/x.jpg", "http://x.supabase.co/storage/v1/object/public/story-images/a.jpg",
                     "https://x.supabase.co/storage/v1/object/public/other/a.jpg", ""])
    assert.equal(TR.storyPhoto({ imageUrl: bad }), "", bad + " must not render");
  assert.equal(TR.storyPhoto(TR.stories[0]), "", "static stories have no photo");
  assert.equal(TR.photoPoolSize, 0);
  for (const f of ["assets/js/site.js","assets/js/browse.js","assets/js/article.js"])
    assert.ok(read(f).includes("photoFigure"), f + " renders uploaded photo");
  const poll = read("api/poll-news.js");
  assert.ok(!poll.includes("findFreeImageCandidates"), "no auto photo search in poll");
  assert.ok(!poll.includes("free-images"), "free-images module removed");
  assert.ok(poll.includes("image_url: null"), "drafts insert with no auto photo");
  assert.ok(!read("api/_story.js").includes("wikimedia"), "share preview manual-only");
  const admin = read("assets/js/admin.js");
  assert.ok(admin.includes("/storage\\/v1\\/object\\/public\\/story-images\\/"), "admin keeps only uploaded photos");
  assert.ok(admin.includes("image_url: rowPhotoUrl(d) || null"), "approve preserves photo");
  assert.ok(admin.includes("image_url: photo.image_url"), "edit saves uploaded photo");
});

test("admin photo upload replaces URL field", () => {
  const admin = read("assets/js/admin.js");
  assert.ok(admin.includes('type="file" name="photo" accept="image/*"'));
  assert.ok(admin.includes("Upload photo"));
  assert.ok(admin.includes("Remove photo"));
  assert.ok(admin.includes('sb.storage.from("story-images")'));
  assert.ok(admin.includes("getPublicUrl"));
  assert.ok(!admin.includes("Image URL"), "no URL field");
  const sql = read("pipeline/storage.sql");
  assert.ok(sql.includes("'story-images'"));
  assert.ok(sql.includes("shrushtiacharya@gmail.com"));
});

test("admin exposes published-story edit form", () => {
  const admin = read("assets/js/admin.js");
  assert.ok(admin.includes("data-edit-published-form"));
  assert.ok(admin.includes('data-action="edit-published"'));
  assert.ok(admin.includes('sb.from("stories").update({'));
  assert.ok(read("admin.html").includes("Published stories"));
});

test("sources normalise from strings and variant objects", () => {
  const { sandbox } = loadPortal([]);
  const TR = sandbox.window.TheReports;
  assert.equal(
    JSON.stringify(TR.normalizeSources(vantaraRow.sources).map((s) => s.name)),
    JSON.stringify(["PTI", "The Hindu", "ANI"])
  );
  assert.equal(
    JSON.stringify(TR.normalizeSources([{ url: "https://www.reuters.com/a" }, "  ", null])),
    JSON.stringify([{ name: "reuters.com", url: "https://www.reuters.com/a" }])
  );
});

test("all pages cache-bust local assets at v39/v40", () => {
  for (const page of ["index.html", "article.html", "admin.html", "about.html",
                      "contact.html", "corrections.html", "privacy.html", "search.html", "section.html"]) {
    const refs = read(page).match(/assets\/(?:css|js)\/[A-Za-z0-9_.-]+\.(?:css|js)(?:\?v=\d+)?/g) || [];
    assert.ok(refs.length, page + " has local assets");
    for (const ref of refs) assert.ok(/\?v=(39|40)$/.test(ref), page + ": " + ref);
  }
});

test("GA4 on public pages only; privacy discloses analytics and ads", () => {
  for (const page of ["index.html", "article.html", "about.html", "contact.html",
                      "corrections.html", "privacy.html", "search.html", "section.html"]) {
    const html = read(page);
    assert.ok(html.includes("googletagmanager.com/gtag/js?id=G-7TCV58FF3W"), page + " gtag loader");
    assert.ok(html.includes("gtag('config', 'G-7TCV58FF3W')"), page + " gtag config");
  }
  assert.ok(!read("admin.html").includes("G-7TCV58FF3W"), "admin excluded from analytics");
  const privacy = read("privacy.html");
  for (const phrase of ["Google Analytics", "Adsterra", "third-party cookies",
                        "tools.google.com/dlpage/gaoptout"]) {
    assert.ok(privacy.includes(phrase), "privacy mentions " + phrase);
  }
});

test("same-event duplicates collapse, preferring DB/newer", () => {
  const { sandbox } = loadPortal([]);
  const TR = sandbox.window.TheReports;
  const db = (slug, headline, category, published_at, tags=[]) => ({
    slug, id: slug, headline, category, summary: "", body: [{p:"x"}],
    author: "The Reports Desk", publishedAt: published_at, tags, fromDb: true,
  });
  const rows = [
    db("chinakuri-mine-disaster", "Chinakuri mine disaster: death toll rises to 50", "India", "2026-12-19T22:00:00+05:30", ["Chinakuri","coal mine"]),
    db("japan-megaquake-warning", "Japan megaquake warning after Hokkaido earthquake", "World", "2026-12-19T21:00:00+05:30", ["Japan","Hokkaido","earthquake"]),
    db("neel-nanda-resigns-deepmind", "Neel Nanda resigns from DeepMind over AI safety", "Technology", "2026-12-19T21:00:00+05:30", ["Neel Nanda","DeepMind"]),
    db("gill-kohli-india-odi-series-win", "Gill, Kohli tons seal India ODI series win over Sri Lanka", "Sports", "2026-12-19T23:00:00+05:30", ["India vs Sri Lanka","ODI","Shubman Gill"]),
    db("dune-part-three-china-ban", "China cancels Dune Part Three screenings", "Entertainment", "2026-12-19T21:00:00+05:30", ["Dune Part Three","China","cinema"]),
  ];
  // mergeStories receives rowToStory-shaped stories (as fetchDbStories returns)
  const merged = TR.mergeStories(rows);
  const slugs = merged.all.map(s => s.slug);
  for (const gone of ["chinakuri-mine-blast-42-bodies-located","japan-megaquake-advisory-hokkaido",
                      "neel-nanda-deepmind-resignation-ai-safety","india-sri-lanka-odi-decider-gill-century",
                      "china-dune-part-three-screenings-cancelled"]) {
    assert.ok(!slugs.includes(gone), gone + " deduped away");
  }
  for (const kept of rows.map(r => r.slug)) assert.ok(slugs.includes(kept), kept + " kept (DB preferred)");
  assert.ok(slugs.includes("editorial-chinakuri-mine-safety"), "editorial is a different piece, kept");
  assert.equal(new Set(slugs).size, slugs.length, "no duplicate slugs");
});

test("cards and ticker carry IST timestamps; Top Stories label", async () => {
  const { elements } = loadPortal([vantaraRow]);
  await new Promise((r) => setTimeout(r, 20));
  const html = Object.values(elements).map((e) => e.innerHTML).join("");
  assert.ok(html.includes('class="timestamp"'), "card timestamp");
  assert.ok(html.includes("IST"), "IST shown");
  assert.ok(elements["ticker-items"].innerHTML.includes("ticker-time"), "ticker timestamp");
  const index = read("index.html");
  assert.ok(index.includes("Top Stories") && !index.includes("Most Read"));
  assert.ok(!index.includes("Approval queue"), "no approval queue link on homepage");
});

test("no editor login in top nav; consistent footer; no placeholder copy", () => {
  for (const page of ["index.html","article.html","about.html","contact.html","corrections.html","privacy.html"]) {
    const html = read(page);
    assert.ok(!html.includes("admin-link"), page + ": no nav editor login");
    for (const sec of ["India Reports","MP Reports","Political Reports","World Reports","Business Reports","Tech Reports","Sports Reports","Entertainment Reports","Opinion Reports"]) {
      assert.ok(html.includes(">" + sec + "</a>"), page + " footer/nav " + sec);
    }
    assert.ok(html.includes("© 2026 The Reports"), page + " copyright");
    assert.ok(html.includes('class="editor-login" href="admin.html"'), page + " footer editor login");
    assert.ok(!html.includes("will be published here shortly"), page);
    assert.ok(!html.includes("being set up"), page);
  }
  assert.ok(read("contact.html").includes('href="mailto:editor@thereports.co.in"'));
  const admin = read("admin.html"), adminJs = read("assets/js/admin.js");
  assert.ok(!adminJs.includes("loginForm.elements.email.value ="), "email not prefilled");
  assert.ok(admin.indexOf('name="password"') < admin.indexOf("magic-btn"), "password primary");
  assert.ok(read("assets/css/styles.css").includes("[hidden]{display:none!important}"), "sign out hidden when signed out");
  assert.ok(!read("assets/css/styles.css").includes("first-letter"), "no drop cap");
});

test("editor named Shrushti Acharya on about/contact/corrections/footers/disclosure", () => {
  for (const page of ["index.html","article.html","admin.html","about.html","contact.html","corrections.html","privacy.html","search.html","section.html"])
    assert.ok(read(page).includes("Editor: Shrushti Acharya") || read(page).includes("Shrushti Acharya — Editor"), page);
  assert.ok(read("about.html").includes("Published by The Reports"));
  assert.ok(read("contact.html").includes("mailto:editor@thereports.co.in"));
  assert.ok(read("corrections.html").includes("mailto:editor@thereports.co.in"));
  assert.ok(read("assets/js/article.js").includes("Edited by <strong>Shrushti Acharya</strong>"));
  for (const page of ["index.html","article.html","admin.html","about.html","contact.html","corrections.html","privacy.html","search.html","section.html"])
    assert.ok(!read(page).includes("Rashi Acharya"), page);
});

test("search ranks headline/tag/body hits and requires all terms", () => {
  const { sandbox } = loadPortal([]);
  const TR = sandbox.window.TheReports;
  const hits = TR.searchStories(TR.stories, "chinakuri mine");
  assert.ok(hits.length >= 1 && hits[0].slug.includes("chinakuri"));
  assert.equal(TR.searchStories(TR.stories, "zzzzqqqq").length, 0);
  assert.equal(TR.searchStories(TR.stories, "").length, 0);
  const cricket = TR.searchStories(TR.stories, "cricket");
  assert.ok(cricket.some((x) => x.category === "Sports"));
  const search = read("search.html"), browse = read("assets/js/browse.js");
  assert.ok(search.includes('name="q"') && search.includes('data-browse="search"'));
  assert.ok(browse.includes('params.get("q")') && browse.includes("No stories found"));
});

test("section fronts list deduped section stories newest first", () => {
  const { sandbox } = loadPortal([]);
  const TR = sandbox.window.TheReports;
  const india = TR.sectionStories(TR.stories, "india");
  assert.ok(india.length >= 2 && india.every((x) => x.category === "India"));
  const times = india.map((x) => Date.parse(x.publishedAt));
  assert.equal(JSON.stringify(times), JSON.stringify([...times].sort((a, b) => b - a)));
  assert.equal(TR.sectionStories(TR.stories, "Nope").length, 0);
  const section = read("section.html");
  assert.ok(section.includes('data-browse="section"') && section.includes('id="section-lead"'));
  for (const page of ["index.html","article.html","about.html","search.html","section.html"]) {
    const html = read(page);
    assert.ok(html.includes('href="section.html?section=India"'), page + " section links");
    assert.ok(html.includes('class="nav-search" href="search.html"'), page + " search nav");
    assert.ok(!html.includes("#section-india-block\">"), page + " no anchor section links");
  }
  assert.ok(read("index.html").includes('<h2><a href="section.html?section=India">India Reports</a></h2>'));
  assert.ok(read("sitemap.xml").includes("section.html?section=Sports"));
  assert.ok(read("scripts/build.mjs").includes('"search.html"'));
});

test("article share buttons use encoded canonical URL", () => {
  const { sandbox } = loadPortal([]);
  const TR = sandbox.window.TheReports;
  const links = TR.shareUrls({ slug: "a b", headline: "Hello & welcome" });
  assert.equal(links.url, "https://www.thereports.co.in/article.html?id=a%20b");
  assert.ok(links.whatsapp.startsWith("https://wa.me/?text="));
  assert.ok(links.whatsapp.includes(encodeURIComponent(links.url)));
  assert.ok(links.x.includes("twitter.com/intent/tweet"));
  assert.ok(links.facebook.includes("facebook.com/sharer/sharer.php?u="));
  const article = read("assets/js/article.js");
  for (const label of ["WhatsApp", "Facebook", "Copy link", "navigator.share", "data-share-copy"])
    assert.ok(article.includes(label), label);
  assert.ok(article.includes("search.html?q="), "tags link to search");
});

test("google logo/favicon: raster icons, organization logo, og fallback", async () => {
  const pages = ["index.html","article.html","admin.html","about.html","contact.html","corrections.html","privacy.html","search.html","section.html"];
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes('<link rel="icon" href="/favicon.ico" sizes="48x48">'), page + " ico");
    assert.ok(html.includes('sizes="48x48" href="/favicon-48.png"'), page + " png48");
    assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"'), page + " apple");
    assert.ok(html.includes('rel="manifest"'), page + " manifest");
    assert.ok(!html.includes("logo.svg\"") || html.includes("favicon.svg"), page);
  }
  for (const page of ["index.html","article.html","search.html","section.html"]) {
    const html = read(page);
    assert.ok(html.includes('og:image" content="https://www.thereports.co.in/og-image.png"'), page + " og");
    assert.ok(html.includes('twitter:image" content="https://www.thereports.co.in/og-image.png"'), page + " twitter image");
  }
  const index = read("index.html");
  assert.ok(index.includes('"@type": "NewsMediaOrganization"'));
  assert.ok(index.includes('"url": "https://www.thereports.co.in/logo.png"'));
  assert.ok(index.includes('"@type": "WebSite"') && index.includes("SearchAction"));
  assert.ok(read("assets/js/article.js").includes("https://www.thereports.co.in/logo.png"));
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.ok(manifest.icons.some((i) => i.src === "/icon-192.png" && i.sizes === "192x192"));
  assert.ok(manifest.icons.some((i) => i.src === "/icon-512.png" && i.sizes === "512x512"));
  const robots = read("robots.txt");
  for (const p of ["/favicon.ico", "/logo.png", "/og-image.png"]) assert.ok(robots.includes("Allow: " + p), p);
  // Embedded raster icons decode to real PNG/ICO with expected dimensions.
  const { ICON_FILES } = await import("../scripts/icons-data.mjs");
  const pngSize = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  const expect = { "favicon-48.png": [48,48], "apple-touch-icon.png": [180,180],
    "icon-192.png": [192,192], "icon-512.png": [512,512],
    "logo.png": [512,512], "og-image.png": [1200,630] };
  for (const [name, dims] of Object.entries(expect)) {
    const buf = Buffer.from(ICON_FILES[name], "base64");
    assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", name + " png signature");
    assert.deepEqual(pngSize(buf), dims, name + " dimensions");
  }
  const ico = Buffer.from(ICON_FILES["favicon.ico"], "base64");
  assert.equal(ico.readUInt16LE(2), 1, "ico type");
  assert.equal(ico[6], 48, "ico width 48");
  assert.ok(read("scripts/build.mjs").includes("icons-data.mjs"));
});


test("MP Reports sub-brand: nav/footer, homepage block, section branding, sitemap", () => {
  for (const page of ["index.html","article.html","about.html","contact.html","corrections.html","privacy.html","search.html","section.html"]) {
    const html = read(page);
    assert.ok((html.match(/MP Reports<\/a>/g) || []).length >= 2, page + " nav+footer MP Reports");
    assert.ok(html.includes("section.html?section=Madhya%20Pradesh"), page + " MP link");
  }
  const index = read("index.html");
  assert.ok(index.includes('id="section-madhya-pradesh-block" hidden'), "MP block hidden until stories");
  assert.ok(index.includes("subbrand-strip") && index.includes("Madhya Pradesh ki khabrein"), "sub-brand strip");
  const data = read("assets/js/data.js");
  assert.ok(data.includes('"India", "Madhya Pradesh", "Politics", "World"'), "section order");
  assert.ok(data.includes('brand: "MP Reports"'), "brand meta");
  const browse = read("assets/js/browse.js");
  assert.ok(browse.includes("MP Reports — Latest MP & Indore News | The Reports"), "MP SEO title");
  assert.ok(browse.includes('link[rel="canonical"]'), "MP canonical");
  assert.ok(read("assets/js/admin.js").includes('"India", "Madhya Pradesh", "Politics", "World"'), "admin category");
  assert.ok(read("sitemap.xml").includes("section.html?section=Madhya%20Pradesh"), "sitemap MP");
});

test("SEO titles and news blocks without keyword stuffing or fake exclusives", () => {
  const index = read("index.html");
  assert.ok(index.includes("<title>The Reports — Latest News, India &amp; MP News</title>"), "homepage title");
  assert.ok(index.includes("Latest and breaking news from India and Madhya Pradesh"), "homepage description");
  assert.ok(index.includes('class="sr-only"') && index.includes("Latest News, India &amp; MP News"), "sr-only H1 suffix");
  assert.ok(index.includes(">Breaking News</span>"), "ticker label");
  assert.ok(index.includes("<h2>Latest News</h2>"), "latest block");
  assert.ok(index.includes(">India Reports</a>"), "India Reports block");
  assert.ok(!index.includes("Exclusive"), "no fake exclusive on homepage");
  const browse = read("assets/js/browse.js");
  assert.ok(browse.includes('brand.brand + " — Latest " + section + " News | The Reports"'), "section title pattern");
  assert.ok(browse.includes("s.exclusive") && browse.includes("exclusive-badge"), "exclusive only when flagged");
  const article = read("assets/js/article.js");
  assert.ok(article.includes('story.headline + " | The Reports"'), "article title");
  assert.ok(article.includes('"keywords": tags.join(", ")'), "NewsArticle keywords from tags");
});

test("all sections sub-branded incl. new Political Reports", () => {
  const brands = ["India Reports","MP Reports","Political Reports","World Reports","Business Reports","Tech Reports","Sports Reports","Entertainment Reports","Opinion Reports"];
  for (const page of ["index.html","article.html","about.html","contact.html","corrections.html","privacy.html","search.html","section.html"]) {
    const html = read(page);
    for (const b of brands) assert.ok((html.match(new RegExp(b + "</a>", "g")) || []).length >= 2, page + " nav+footer " + b);
    assert.ok(html.includes("section.html?section=Politics"), page + " Politics link");
    // Political Reports sits after MP Reports in nav
    assert.ok(html.indexOf("MP Reports</a>") < html.indexOf("Political Reports</a>"), page + " order");
  }
  const index = read("index.html");
  for (const b of brands) assert.ok(index.includes("<strong>" + b + "</strong>"), "strip " + b);
  assert.ok(index.includes('id="section-politics-block" hidden'), "politics block hidden until stories");
  const data = read("assets/js/data.js");
  for (const b of brands) assert.ok(data.includes('brand: "' + b + '"'), "brand meta " + b);
  assert.ok(read("sitemap.xml").includes("section.html?section=Politics"), "sitemap Politics");
  assert.ok(read("api/poll-news.js").includes('"Politics"'), "poll category");
  assert.ok(read("pipeline/lib.mjs").includes("Politics:"), "lib politics keywords");
});

test("admin shows photo status, filter and 10-per-page pagination", () => {
  const admin = read("assets/js/admin.js");
  const html = read("admin.html");
  const css = read("assets/css/styles.css");
  assert.ok(admin.includes("var PAGE_SIZE = 10"), "10 news per page");
  assert.ok(admin.includes("Photo hai") && admin.includes("Photo nahi hai"), "clear photo badges");
  assert.ok(admin.includes("photo-thumb"), "thumbnail preview");
  assert.ok(admin.includes("photoStatus(d)") && admin.includes("photoStatus(s)"), "drafts + published show status");
  assert.ok(admin.includes("applyPhotoFilter") && admin.includes("filterBar"), "photo filter");
  assert.ok(admin.includes("queue-next") && admin.includes("published-next"), "next buttons");
  assert.ok(admin.includes("queue-prev") && admin.includes("published-prev"), "previous buttons");
  assert.ok(admin.includes("scrollToSection"), "scroll to section on page change");
  assert.ok(admin.includes("paginate(queueRows, queuePage)"), "queue paginated");
  assert.ok(admin.includes("paginate(pubRows, publishedPage)"), "published paginated");
  assert.ok(html.includes('id="pending-head"') && html.includes('id="published-head"'));
  assert.ok(css.includes(".photo-status") && css.includes(".admin-pagination"));
});

test("section and search show one IST day per page, Previous/Next day", () => {
  const browse = read("assets/js/browse.js");
  const data = read("assets/js/data.js");
  assert.ok(!browse.includes("PAGE_SIZE = 5"), "no 5-per-page pagination");
  assert.ok(browse.includes("dayPage(hits)"), "search day page");
  assert.ok(browse.includes("dayPage(list)"), "section day page");
  assert.ok(browse.includes("Previous") && browse.includes("Next"), "prev/next day buttons");
  assert.ok(browse.includes("dayHeading(pg.group)"), "clear date heading");
  assert.ok(browse.includes('searchParams.set("day", day)'), "day in URL");
  assert.ok(data.includes("groupStoriesByDay"), "day grouping helper");
  assert.ok(data.includes('timeZone: "Asia/Kolkata"'), "IST grouping");
  for (const page of ["section.html", "search.html"]) {
    assert.ok(read(page).includes('id="browse-pagination"'), page + " day pager container");
    assert.ok(read(page).includes('aria-label="Day pages"'), page + " day pager label");
  }
  const css = read("assets/css/styles.css");
  assert.ok(css.includes(".day-head") && css.includes(".browse-pagination"), "day css");

  // Behaviour: IST day boundary + newest day/story first.
  const { sandbox } = loadPortal([]);
  const TR = sandbox.window.TheReports;
  const groups = TR.groupStoriesByDay([
    { slug: "old", publishedAt: "2026-12-20T10:00:00+05:30" },
    { slug: "late-ist", publishedAt: "2026-12-21T19:00:00Z" }, // 22 Dec 00:30 IST
    { slug: "morning", publishedAt: "2026-12-21T09:00:00+05:30" },
    { slug: "evening", publishedAt: "2026-12-21T18:00:00+05:30" },
  ]);
  assert.equal(JSON.stringify(groups.map((g) => g.key)),
    JSON.stringify(["2026-12-22", "2026-12-21", "2026-12-20"]));
  assert.equal(groups[1].label, "21 December 2026");
  assert.equal(JSON.stringify(groups[1].stories.map((x) => x.slug)),
    JSON.stringify(["evening", "morning"]));
});

test("no visible AI branding on public pages; Editorial Policy naming", () => {
  for (const page of ["index.html","article.html","about.html","contact.html",
                      "corrections.html","privacy.html","search.html","section.html","admin.html"]) {
    const html = read(page);
    assert.ok(!/ai-policy|AI-assisted|AI-generated|AI policy|AI-drafted|automated/i.test(html), page + " no AI branding");
    assert.ok(html.includes("Editorial Policy"), page + " Editorial Policy link");
  }
  assert.ok(read("about.html").includes('id="editorial-policy"'), "editorial policy anchor");
  assert.ok(read("about.html").includes("Shrushti Acharya"), "human editor named");
});

test("Hindi/English translate toggle on public pages only", () => {
  for (const page of ["index.html", "article.html", "about.html", "contact.html",
                      "corrections.html", "privacy.html", "search.html", "section.html"]) {
    assert.ok(read(page).includes("assets/js/translate.js?v=39"), page + " translate toggle");
  }
  assert.ok(!read("admin.html").includes("translate.js"), "admin excluded from translate");
  const js = read("assets/js/translate.js");
  assert.ok(js.includes("includedLanguages: \"en,hi\""), "Hindi included");
  assert.ok(js.includes("goog-te-banner-frame"), "Google banner hidden");
  assert.ok(js.includes("हिंदी"), "Hindi label present");
});

test("all 5 buying guides survive dedupe/merge (Opinion page)", () => {
  const { sandbox } = loadPortal([]);
  const TR = sandbox.window.TheReports;
  const ids = ["best-phones-under-20000-india","best-laptops-under-50000-india",
    "best-camera-phones-under-30000-india","best-earbuds-under-2000-india",
    "best-smartwatches-under-5000-india"];
  const guides = TR.stories.filter((s) => ids.includes(s.slug));
  assert.equal(guides.length, 5, "5 static guides");
  assert.equal(TR.dedupeStories(guides).length, 5, "guides not collapsed");
  const merged = TR.mergeStories([]).all.filter((s) => ids.includes(s.slug));
  assert.equal(merged.length, 5, "guides survive merge");
  assert.ok(read("assets/js/browse.js").includes("TR.stories.filter"),
    "browse falls back to static guides");
});

test("Adsterra banner/native ads on public pages, never admin", () => {
  const keys = ["affc937ba3c2262596b9e139e3d8366a", "02057ffca3db318404e1feeb6026e2f8",
    "3dff2ee71ee0f59782d3683213f3dff7", "abb7280c9d4dd32a6bb74b25180b0012",
    "81d3bc1b2779984071b83095e967cdcc"];
  for (const page of ["index.html", "section.html", "search.html"]) {
    const html = read(page);
    for (const k of keys) assert.ok(html.includes(k), page + " ad key " + k);
    assert.ok(html.includes(">Advertisement<"), page + " ad label");
  }
  assert.ok(read("index.html").includes("ab6b4d011547b9b737ba687543df2eef"),
    "homepage 160x600 skyscraper");
  const article = read("article.html") + read("assets/js/article.js");
  for (const k of keys) assert.ok(article.includes(k), "article ad key " + k);
  assert.ok(read("assets/js/article.js").includes("ad-native-slot"),
    "mid-article native slot");
  assert.ok(!read("admin.html").includes("bauval.org"), "no ads on admin");
});


test("desktop layout: wide-only CSS, distinct homepage blocks, parent masthead", async () => {
  const css = read("assets/css/desktop.css");
  assert.ok(css.includes("@media (min-width: 901px)"), "desktop rules are wide-screen only");
  for (const page of ["index.html", "section.html", "article.html", "search.html"]) {
    const html = read(page);
    assert.ok(html.includes("assets/css/desktop.css?v=39"), page + " loads desktop.css");
    assert.ok(html.indexOf("widgets.css?v=39") < html.indexOf("desktop.css?v=39"),
      page + " desktop.css loads after widgets.css");
  }
  const browse = read("assets/js/browse.js");
  assert.ok(!browse.includes('mast.textContent = brand.brand'),
    "section fronts keep The Reports masthead");
  assert.ok(browse.includes("head.textContent = brand.brand"),
    "section brand remains the page heading");

  const { elements } = loadPortal([vantaraRow]);
  await new Promise((r) => setTimeout(r, 20));
  const latest = elements["published-cards"].innerHTML;
  const lead = elements["lead-story"].innerHTML;
  const secondary = elements["secondary-stories"].innerHTML;
  const top = elements["most-read"].innerHTML;
  const slugsIn = (html) => [...html.matchAll(/article\.html\?id=([^"&]+)/g)].map((m) => decodeURIComponent(m[1]));
  const blocks = [slugsIn(latest), slugsIn(lead), slugsIn(secondary), slugsIn(top)];
  const shown = blocks.flat();
  assert.equal(new Set(shown).size, shown.length,
    "Latest, lead, secondary and Top Stories do not repeat a story");
  assert.ok(blocks[3].length > 0, "Top Stories has its own selection");
});
