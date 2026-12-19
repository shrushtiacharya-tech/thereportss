/* The Reports — shared demo data + localStorage store (MVP).
   ALL stories below are DEMO placeholders. They are not real news.
   In production these come from Supabase (see pipeline/schema.sql). */
(function () {
  "use strict";

  var DRAFTS_KEY = "thereports_drafts_v1";
  var PUBLISHED_KEY = "thereports_published_v1";

  var demoStories = [
    {
      id: "demo-lead",
      demo: true,
      category: "India",
      headline: "DEMO: Lead story headline will appear here once the first approved report is published",
      summary: "This is placeholder text showing where the lead story's standfirst will sit. Real stories enter this space only after editorial approval in the admin queue.",
      body: [
        "This is a demonstration article. It exists so the layout, typography, byline, timestamps, source credit and AI-assistance disclosure can be reviewed before launch.",
        "When the pipeline is connected, an AI-drafted report based on licensed news sources will be prepared here, checked against at least two sources for sensitive stories, and sent to the editor for approval. Nothing is published automatically.",
        "After approval, the story is published with full SEO metadata, a labelled AI illustration, source attribution and a corrections link, exactly as shown on this page."
      ],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T09:00:00+05:30",
      updatedAt: "2026-12-19T09:00:00+05:30",
      sources: [{ name: "Demo source (placeholder)", url: "https://www.thereports.co.in/" }],
      tags: ["Demo", "The Reports", "Preview"],
      slug: "demo-lead-story",
      imagePrompt: "Editorial illustration, newspaper printing press at dawn, muted ink tones, no text, no real people",
      imageCaption: "AI-generated illustration for demonstration. Not a photograph of a real event."
    },
    {
      id: "demo-2", demo: true, category: "World",
      headline: "DEMO: World section story placeholder headline",
      summary: "Placeholder summary for a world story card in the secondary grid.",
      body: ["Demonstration article body. Real reporting will replace this after launch and editorial approval."],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T08:30:00+05:30", updatedAt: "2026-12-19T08:30:00+05:30",
      sources: [{ name: "Demo source (placeholder)", url: "https://www.thereports.co.in/" }],
      tags: ["Demo", "World"], slug: "demo-world-story",
      imagePrompt: "Editorial illustration of a globe and newspaper pages, muted tones, no text",
      imageCaption: "AI-generated illustration for demonstration."
    },
    {
      id: "demo-3", demo: true, category: "Business",
      headline: "DEMO: Markets and business story placeholder headline",
      summary: "Placeholder summary for a business story card in the secondary grid.",
      body: ["Demonstration article body. Real reporting will replace this after launch and editorial approval."],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T08:00:00+05:30", updatedAt: "2026-12-19T08:00:00+05:30",
      sources: [{ name: "Demo source (placeholder)", url: "https://www.thereports.co.in/" }],
      tags: ["Demo", "Business"], slug: "demo-business-story",
      imagePrompt: "Editorial illustration of a city skyline and rising chart line, muted tones, no text",
      imageCaption: "AI-generated illustration for demonstration."
    },
    {
      id: "demo-4", demo: true, category: "Technology",
      headline: "DEMO: Technology story placeholder headline",
      summary: "Placeholder summary for a technology story card.",
      body: ["Demonstration article body. Real reporting will replace this after launch and editorial approval."],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T07:30:00+05:30", updatedAt: "2026-12-19T07:30:00+05:30",
      sources: [{ name: "Demo source (placeholder)", url: "https://www.thereports.co.in/" }],
      tags: ["Demo", "Technology"], slug: "demo-technology-story",
      imagePrompt: "Editorial illustration of circuit lines forming a newspaper page, muted tones, no text",
      imageCaption: "AI-generated illustration for demonstration."
    },
    {
      id: "demo-5", demo: true, category: "Sports",
      headline: "DEMO: Sports story placeholder headline",
      summary: "Placeholder summary for a sports story card.",
      body: ["Demonstration article body. Real reporting will replace this after launch and editorial approval."],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T07:00:00+05:30", updatedAt: "2026-12-19T07:00:00+05:30",
      sources: [{ name: "Demo source (placeholder)", url: "https://www.thereports.co.in/" }],
      tags: ["Demo", "Sports"], slug: "demo-sports-story",
      imagePrompt: "Editorial illustration of a stadium floodlight at dusk, muted tones, no text, no real people",
      imageCaption: "AI-generated illustration for demonstration."
    },
    {
      id: "demo-6", demo: true, category: "Entertainment",
      headline: "DEMO: Entertainment story placeholder headline",
      summary: "Placeholder summary for an entertainment story card.",
      body: ["Demonstration article body. Real reporting will replace this after launch and editorial approval."],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T06:30:00+05:30", updatedAt: "2026-12-19T06:30:00+05:30",
      sources: [{ name: "Demo source (placeholder)", url: "https://www.thereports.co.in/" }],
      tags: ["Demo", "Entertainment"], slug: "demo-entertainment-story",
      imagePrompt: "Editorial illustration of a cinema marquee with blank bulbs, muted tones, no text",
      imageCaption: "AI-generated illustration for demonstration."
    },
    {
      id: "demo-7", demo: true, category: "Opinion",
      headline: "DEMO: Opinion column placeholder headline",
      summary: "Placeholder summary for an opinion piece. Opinion is always labelled and never auto-published.",
      body: ["Demonstration article body. Real opinion pieces will be human-written or human-approved."],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T06:00:00+05:30", updatedAt: "2026-12-19T06:00:00+05:30",
      sources: [{ name: "Demo source (placeholder)", url: "https://www.thereports.co.in/" }],
      tags: ["Demo", "Opinion"], slug: "demo-opinion-story",
      imagePrompt: "Editorial illustration of a fountain pen over a blank page, muted tones, no text",
      imageCaption: "AI-generated illustration for demonstration."
    },
    {
      id: "demo-8", demo: true, category: "India",
      headline: "DEMO: Second India story placeholder headline",
      summary: "Placeholder summary for another India story card.",
      body: ["Demonstration article body. Real reporting will replace this after launch and editorial approval."],
      author: "The Reports Desk",
      publishedAt: "2026-12-19T05:30:00+05:30", updatedAt: "2026-12-19T05:30:00+05:30",
      sources: [{ name: "Demo source (placeholder)", url: "https://www.thereports.co.in/" }],
      tags: ["Demo", "India"], slug: "demo-india-story-2",
      imagePrompt: "Editorial illustration of a railway platform in morning light, muted tones, no text, no real people",
      imageCaption: "AI-generated illustration for demonstration."
    }
  ];

  /* Sample drafts seeded into the approval queue on first visit. */
  var seedDrafts = [
    {
      id: "draft-demo-1", demo: true, status: "pending", category: "India",
      headline: "DEMO DRAFT: Sample headline awaiting editorial approval",
      summary: "This sample draft shows exactly what the editor sees before approving: headline, summary, sources, SEO fields and the image prompt. Approving it publishes it to the homepage feed on this device.",
      body: [
        "This is a sample draft generated for demonstration of the approval workflow.",
        "In production, this body is an original AI-assisted draft written from licensed source material, cross-checked, and edited before approval."
      ],
      author: "The Reports Desk",
      sources: [
        { name: "Demo source A (placeholder)", url: "https://www.thereports.co.in/" },
        { name: "Demo source B (placeholder)", url: "https://www.thereports.co.in/about.html" }
      ],
      crossChecked: true, score: 82,
      seo: {
        slug: "demo-draft-sample-headline",
        metaTitle: "DEMO DRAFT: Sample headline awaiting approval | The Reports",
        metaDescription: "Sample draft demonstrating the editorial approval queue of The Reports news portal.",
        tags: ["Demo", "Approval queue", "The Reports"]
      },
      imagePrompt: "Editorial illustration, editor's desk with newspaper proofs and red pencil, muted ink tones, no text, no real people",
      createdAt: "2026-12-19T08:45:00+05:30"
    },
    {
      id: "draft-demo-2", demo: true, status: "pending", category: "Technology",
      headline: "DEMO DRAFT: Single-source sample flagged for cross-check",
      summary: "This sample has only one source, so the queue flags it: sensitive or single-source stories must be cross-checked against a second source before approval.",
      body: [
        "Sample draft body for demonstration.",
        "The editor should verify facts against a second independent source before approving."
      ],
      author: "The Reports Desk",
      sources: [{ name: "Demo source A (placeholder)", url: "https://www.thereports.co.in/" }],
      crossChecked: false, score: 61,
      seo: {
        slug: "demo-draft-single-source-sample",
        metaTitle: "DEMO DRAFT: Single-source sample | The Reports",
        metaDescription: "Sample single-source draft flagged for cross-check in The Reports approval queue.",
        tags: ["Demo", "Technology"]
      },
      imagePrompt: "Editorial illustration, magnifying glass over a newspaper column, muted tones, no text",
      createdAt: "2026-12-19T08:20:00+05:30"
    },
    {
      id: "draft-demo-3", demo: true, status: "pending", category: "Business",
      headline: "DEMO DRAFT: Business sample ready for review",
      summary: "A third sample draft so Approve, Reject and Edit can all be tried without touching real content.",
      body: ["Sample draft body for demonstration of the approval workflow."],
      author: "The Reports Desk",
      sources: [
        { name: "Demo source A (placeholder)", url: "https://www.thereports.co.in/" },
        { name: "Demo source B (placeholder)", url: "https://www.thereports.co.in/privacy.html" }
      ],
      crossChecked: true, score: 74,
      seo: {
        slug: "demo-draft-business-sample",
        metaTitle: "DEMO DRAFT: Business sample ready for review | The Reports",
        metaDescription: "Sample business draft in The Reports editorial approval queue.",
        tags: ["Demo", "Business"]
      },
      imagePrompt: "Editorial illustration, stock exchange building facade in morning light, muted tones, no text",
      createdAt: "2026-12-19T07:55:00+05:30"
    }
  ];

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  }

  function getDrafts() {
    var drafts = read(DRAFTS_KEY, null);
    if (drafts === null) { drafts = seedDrafts.slice(); write(DRAFTS_KEY, drafts); }
    return drafts;
  }
  function saveDrafts(drafts) { write(DRAFTS_KEY, drafts); }
  function getPublished() { return read(PUBLISHED_KEY, []); }
  function savePublished(list) { write(PUBLISHED_KEY, list); }

  function findStory(id) {
    var published = getPublished();
    for (var i = 0; i < published.length; i++) if (published[i].id === id) return published[i];
    var drafts = getDrafts();
    for (var j = 0; j < drafts.length; j++) if (drafts[j].id === id) return drafts[j];
    for (var k = 0; k < demoStories.length; k++) if (demoStories[k].id === id) return demoStories[k];
    return demoStories[0];
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  window.TheReports = {
    demoStories: demoStories,
    getDrafts: getDrafts, saveDrafts: saveDrafts,
    getPublished: getPublished, savePublished: savePublished,
    findStory: findStory, esc: esc
  };
})();
