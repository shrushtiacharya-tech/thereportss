/* Text-only rendering tests: homepage/article must contain no story
   images or placeholders (editor will add images herself later);
   admin must expose the published-story edit form; sources normalise. */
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

test("homepage is text-only: no img, no placeholder, no caption", async () => {
  const { elements } = loadPortal([vantaraRow]);
  await new Promise((r) => setTimeout(r, 20));
  const html = Object.values(elements).map((e) => e.innerHTML).join("");
  assert.ok(html.includes("Vantara animal centre"), "fresh story renders");
  assert.ok(!html.includes("<img"), "no images on homepage");
  assert.ok(!html.includes('class="ph"'), "no placeholder boxes");
  assert.ok(!html.includes("AI-generated illustration"), "no AI placeholder text");
  assert.ok(!html.includes("img-credit"), "no image credits");
});

test("article renderer and CSS carry no story-image markup", () => {
  const article = read("assets/js/article.js");
  assert.ok(!article.includes("<img"), "article.js renders no img");
  assert.ok(!article.includes("story-img"));
  assert.ok(!article.includes('class="ph"'));
  const css = read("assets/css/styles.css");
  assert.ok(!css.includes(".story-img") && !css.includes(".img-credit"));
  const site = read("assets/js/site.js");
  assert.ok(!site.includes("<img") && !site.includes("imageUrl"));
});

test("admin exposes published-story edit form", () => {
  const admin = read("assets/js/admin.js");
  assert.ok(admin.includes("data-edit-published-form"));
  assert.ok(admin.includes('data-action="edit-published"'));
  assert.ok(admin.includes('sb.from("stories").update(pubPatch)'));
  assert.ok(admin.includes("images are not displayed on the site yet"));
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

test("all pages cache-bust local assets at v7", () => {
  for (const page of ["index.html", "article.html", "admin.html", "about.html",
                      "contact.html", "corrections.html", "privacy.html"]) {
    const refs = read(page).match(/assets\/(?:css|js)\/[A-Za-z0-9_.-]+\.(?:css|js)(?:\?v=\d+)?/g) || [];
    assert.ok(refs.length, page + " has local assets");
    for (const ref of refs) assert.ok(ref.endsWith("?v=7"), page + ": " + ref);
  }
});
