/* Photo rendering tests: only an editor-uploaded photo (Supabase Storage
   story-images bucket) may render; static licensed imageUrl values and
   pipeline DB image_urls stay hidden. Admin exposes photo upload. */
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

test("homepage hides non-uploaded images: no img, no placeholder", async () => {
  const { elements } = loadPortal([vantaraRow]);
  await new Promise((r) => setTimeout(r, 20));
  const html = Object.values(elements).map((e) => e.innerHTML).join("");
  assert.ok(html.includes("Vantara animal centre"), "fresh story renders");
  assert.ok(!html.includes("<img"), "no images on homepage");
  assert.ok(!html.includes('class="ph"'), "no placeholder boxes");
  assert.ok(!html.includes("AI-generated illustration"), "no AI placeholder text");
  assert.ok(!html.includes("img-credit"), "no image credits");
});

test("only editor-uploaded bucket photos render", async () => {
  const uploaded = { ...vantaraRow, slug: "uploaded-story",
    headline: "Story with editor photo",
    image_url: "https://avmyhdzoemnpnmrrtfov.supabase.co/storage/v1/object/public/story-images/uploaded-story/1-photo.jpg",
    image_caption: "Editor caption" };
  const { elements, sandbox } = loadPortal([uploaded]);
  await new Promise((r) => setTimeout(r, 20));
  const html = Object.values(elements).map((e) => e.innerHTML).join("");
  assert.ok(html.includes("story-images/uploaded-story/1-photo.jpg"), "uploaded photo renders");
  assert.ok(html.includes("Editor caption"), "caption renders");
  assert.ok(!html.includes("wikimedia.org"), "static licensed photos never render");
  const TR = sandbox.window.TheReports;
  assert.equal(TR.dbPhoto({ fromDb: false, imageUrl: uploaded.image_url }), "");
  assert.equal(TR.dbPhoto({ fromDb: true, imageUrl: "https://example.com/x.jpg" }), "");
  const article = read("assets/js/article.js");
  assert.ok(article.includes("dbPhoto"), "article hero gated on dbPhoto");
  assert.ok(!article.includes('class="ph"'), "no placeholders");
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

test("all pages cache-bust local assets at v8", () => {
  for (const page of ["index.html", "article.html", "admin.html", "about.html",
                      "contact.html", "corrections.html", "privacy.html"]) {
    const refs = read(page).match(/assets\/(?:css|js)\/[A-Za-z0-9_.-]+\.(?:css|js)(?:\?v=\d+)?/g) || [];
    assert.ok(refs.length, page + " has local assets");
    for (const ref of refs) assert.ok(ref.endsWith("?v=8"), page + ": " + ref);
  }
});
