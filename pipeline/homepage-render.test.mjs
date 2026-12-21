/* Photo rendering tests (editor decision 2026-12-21): story images render
   wherever present — editor upload, pipeline Commons file photo, static
   licensed photo — with caption/credit; DB stories without an image get a
   licensed donor/section fallback. Admin exposes photo upload. */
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

test("homepage renders story photos with credit; fallback for imageless DB story", async () => {
  const { elements } = loadPortal([vantaraRow]);
  await new Promise((r) => setTimeout(r, 20));
  const html = Object.values(elements).map((e) => e.innerHTML).join("");
  assert.ok(html.includes("Vantara animal centre"), "fresh story renders");
  assert.ok(html.includes("<img"), "images render on homepage");
  assert.ok(html.includes("example.com/x.jpg"), "DB image_url renders");
  assert.ok(html.includes("<figcaption>cap</figcaption>"), "caption/credit renders");
  assert.ok(html.includes('loading="lazy"'), "lazy loading");
  assert.ok(html.includes("wikimedia.org"), "static licensed photos render");
  assert.ok(!html.includes('class="ph"'), "no placeholder boxes");
});

test("uploaded, Commons and static photos all render; unsafe URLs do not", async () => {
  const uploaded = { ...vantaraRow, slug: "uploaded-story",
    headline: "Story with editor photo",
    image_url: "https://avmyhdzoemnpnmrrtfov.supabase.co/storage/v1/object/public/story-images/uploaded-story/1-photo.jpg",
    image_caption: "Editor caption" };
  const { elements, sandbox } = loadPortal([uploaded]);
  await new Promise((r) => setTimeout(r, 20));
  const html = Object.values(elements).map((e) => e.innerHTML).join("");
  assert.ok(html.includes("story-images/uploaded-story/1-photo.jpg"), "uploaded photo renders");
  assert.ok(html.includes("Editor caption"), "caption renders");
  const TR = sandbox.window.TheReports;
  assert.ok(TR.storyPhoto({ imageUrl: "https://upload.wikimedia.org/x.jpg" }), "commons renders");
  assert.ok(TR.storyPhoto(TR.stories[0]), "static licensed renders");
  assert.equal(TR.storyPhoto({ imageUrl: "javascript:alert(1)", category: "Nope" }), "");
  assert.ok(TR.storyPhoto({ fromDb: true, category: "Sports", headline: "Cricket final", tags: ["cricket"] }),
    "imageless DB story gets licensed fallback");
  const article = read("assets/js/article.js");
  assert.ok(article.includes("storyPhoto"), "article hero uses storyPhoto");
  assert.ok(read("assets/js/browse.js").includes("storyPhoto"), "section/search use storyPhoto");
  const admin = read("assets/js/admin.js");
  assert.ok(!admin.includes('uploadedPhotoUrl(d.image_url) ? "Uploaded"'), "admin shows attached photo");
  const poll = read("api/poll-news.js");
  assert.ok(poll.includes("findCommonsImage(draft.headline, draft.tags"), "pipeline attaches Commons photo from draft keywords");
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

test("all pages cache-bust local assets at v18", () => {
  for (const page of ["index.html", "article.html", "admin.html", "about.html",
                      "contact.html", "corrections.html", "privacy.html", "search.html", "section.html"]) {
    const refs = read(page).match(/assets\/(?:css|js)\/[A-Za-z0-9_.-]+\.(?:css|js)(?:\?v=\d+)?/g) || [];
    assert.ok(refs.length, page + " has local assets");
    for (const ref of refs) assert.ok(ref.endsWith("?v=18"), page + ": " + ref);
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
  for (const phrase of ["Google Analytics", "Google AdSense", "third-party cookies",
                        "adssettings.google.com", "tools.google.com/dlpage/gaoptout"]) {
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
  assert.ok(read("contact.html").includes('href="mailto:tips@thereports.co.in"'));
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
  assert.ok(read("assets/js/article.js").includes("approved by the editor, Shrushti Acharya"));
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
  assert.ok(browse.includes("Latest MP News Today: Indore, Bhopal"), "MP SEO title");
  assert.ok(browse.includes('link[rel="canonical"]'), "MP canonical");
  assert.ok(read("assets/js/admin.js").includes('"India", "Madhya Pradesh", "Politics", "World"'), "admin category");
  assert.ok(read("sitemap.xml").includes("section.html?section=Madhya%20Pradesh"), "sitemap MP");
});

test("SEO titles and news blocks without keyword stuffing or fake exclusives", () => {
  const index = read("index.html");
  assert.ok(index.includes("<title>The Reports — Latest News, Breaking News India &amp; World News Today</title>"), "homepage title");
  assert.ok(index.includes("Latest news and breaking news from India"), "homepage description");
  assert.ok(index.includes('class="sr-only"') && index.includes("Latest News, Breaking News India"), "sr-only H1 suffix");
  assert.ok(index.includes(">Breaking News</span>"), "ticker label");
  assert.ok(index.includes("<h2>Latest News</h2>"), "latest block");
  assert.ok(index.includes(">India Reports</a>"), "India Reports block");
  assert.ok(!index.includes("Exclusive"), "no fake exclusive on homepage");
  const browse = read("assets/js/browse.js");
  assert.ok(browse.includes('brand.brand + " — Latest " + section + " News Today | The Reports"'), "section title pattern");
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

test("every story gets a different, keyword-relevant fallback photo", () => {
  const { sandbox } = loadPortal([]);
  const TR = sandbox.window.TheReports;
  assert.ok(TR.photoPoolSize >= 50, "large distinct photo pool: " + TR.photoPoolSize);
  const mk = (slug, headline, category, tags = []) => ({
    slug, id: slug, headline, category, summary: "", body: [{ p: headline }],
    author: "The Reports Desk", publishedAt: "2026-12-21T10:00:00+05:30", tags, fromDb: true,
  });
  const stories = [
    mk("cricket-final", "India win cricket final with last-over wicket", "Sports", ["cricket"]),
    mk("court-bail", "Supreme Court grants bail after long trial", "India", ["court", "bail"]),
    mk("sensex-rally", "Sensex and Nifty rally as investors buy shares", "Business", ["sensex", "nifty"]),
    mk("indore-rain", "Heavy monsoon rain floods Indore streets", "Madhya Pradesh", ["Indore", "rain"]),
    mk("film-release", "New Bollywood film opens in cinema halls", "Entertainment", ["film", "cinema"]),
    mk("ai-launch", "Artificial intelligence chatbot launch shakes tech", "Technology", ["artificial intelligence"]),
    mk("train-delay", "Indian Railways train delayed by fog", "India", ["railway", "train"]),
    mk("hospital-open", "New hospital opens, doctors join medical college", "India", ["hospital", "medical"]),
    mk("election-vote", "Voters queue at polling booths in election", "Politics", ["election", "voting"]),
    mk("gold-price", "Gold price jumps to record high", "Business", ["gold"]),
    mk("bhopal-lake", "Bhopal lakefront gets new promenade", "Madhya Pradesh", ["Bhopal"]),
    mk("parliament-debate", "Parliament debate in Lok Sabha over bill", "Politics", ["parliament", "lok sabha"]),
  ];
  TR.beginPhotoRender();
  const urls = stories.map((s) => TR.storyPhoto(s));
  assert.ok(urls.every(Boolean), "all stories get a photo");
  assert.equal(new Set(urls).size, urls.length, "no repeated image in one render: " + urls.join(","));
  for (const s of stories) {
    const cap = TR.storyPhotoCaption(s);
    assert.ok(cap.includes("Credit:"), s.slug + " caption credits: " + cap);
    assert.ok(cap.includes("Wikimedia Commons"), s.slug + " licence credit");
  }
  // Relevance: caption subject should mention the story's topic words.
  const capOf = (slug) => TR.storyPhotoCaption(stories.find((s) => s.slug === slug)).toLowerCase();
  assert.match(capOf("cricket-final"), /cricket/);
  assert.match(capOf("court-bail"), /court/);
  assert.match(capOf("sensex-rally"), /stock|exchange|sensex|bse/);
  assert.match(capOf("indore-rain"), /indore|rajwada|rain|monsoon/);
  assert.match(capOf("gold-price"), /gold/);
  assert.match(capOf("bhopal-lake"), /bhopal/);
  // Same story repeated in a render keeps its photo (caption consistency).
  assert.equal(TR.storyPhoto(stories[0]), urls[0]);
});
