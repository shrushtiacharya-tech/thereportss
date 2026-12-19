// The Reports — AI draft generation module (stub with real wiring).
//
// Calls a configurable OpenAI-compatible chat endpoint via env vars:
//   AI_API_URL   e.g. https://api.openai.com/v1/chat/completions
//   AI_API_KEY   secret — set in the host's secret store, never in code/chat
//   AI_MODEL     e.g. gpt-4o-mini (or any compatible model id)
//
// Without AI_API_KEY it returns a clearly-marked template draft built only
// from the source summary, so the approval workflow can be tested offline.
// It never invents facts: the prompt forbids adding anything not in sources,
// requires source attribution, and flags single-source stories for cross-check.
import { readFile, writeFile } from "node:fs/promises";
import { slugify } from "./lib.mjs";

const SYSTEM_PROMPT = `You are a newsroom drafting assistant for The Reports, an Indian digital news portal.
Write an ORIGINAL news draft using ONLY facts present in the supplied sources.
Rules:
- Never copy sentences from the sources; write in your own words.
- Never invent facts, quotes, numbers, names or dates. If sources disagree, say so.
- Neutral, serious newspaper tone. No sensationalism, no clickbait headline.
- Attribute claims ("according to ...") and keep the source list intact.
- The image prompt must describe an editorial ILLUSTRATION (never a fake photo
  of a real person or event) and must include "no text".
Reply with ONLY valid JSON:
{"headline":"...","summary":"2-3 sentences","body":["para1","para2","para3"],
 "category":"India|World|Business|Technology|Sports|Entertainment|Opinion",
 "seo":{"slug":"kebab-case","metaTitle":"<=60 chars","metaDescription":"<=155 chars","tags":["..."]},
 "imagePrompt":"..."}`;

export async function generateDraft(story) {
  const sources = story.sources || [];
  const crossChecked = sources.length >= 2;
  const base = {
    id: story.id,
    status: "pending", // pending -> approved -> published | rejected
    author: "The Reports Desk",
    sources,
    crossChecked,
    requiresCrossCheck: !crossChecked,
    score: story.score ?? null,
    createdAt: new Date().toISOString(),
    aiAssisted: true
  };

  const apiKey = process.env.AI_API_KEY;
  const apiUrl = process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions";
  const model = process.env.AI_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    // Offline stub: template only, no invented reporting.
    const headline = story.title || "Untitled draft";
    return {
      ...base,
      headline,
      summary: story.summary || "Summary to be written by the editor.",
      body: [
        story.summary || "Draft body to be written from the source material.",
        "EDITOR NOTE (stub draft): AI_API_KEY is not configured, so this is a template. " +
          "Verify every fact against the sources below, rewrite in original language, " +
          "and cross-check before approving."
      ],
      category: story.category || "India",
      seo: {
        slug: slugify(headline),
        metaTitle: (headline + " | The Reports").slice(0, 60),
        metaDescription: (story.summary || headline).slice(0, 155),
        tags: [story.category || "News", "The Reports"]
      },
      imagePrompt:
        "Editorial illustration related to the story topic, muted newspaper ink tones, no text, no real people",
      stub: true
    };
  }

  const res = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify({
            title: story.title,
            summary: story.summary,
            categoryHint: story.category,
            sources: sources.map((s) => ({ name: s.name, url: s.url }))
          })
        }
      ]
    })
  });
  if (!res.ok) throw new Error(`AI endpoint ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const parsed = JSON.parse(data.choices[0].message.content);
  return { ...base, ...parsed, stub: false };
}

// CLI: node draft-generator.mjs <input-story.json> [output-draft.json]
if (import.meta.url === `file://${process.argv[1]}`) {
  const [input, output] = process.argv.slice(2);
  if (!input) {
    console.error("Usage: node draft-generator.mjs <input-story.json> [output-draft.json]");
    process.exit(1);
  }
  const story = JSON.parse(await readFile(input, "utf8"));
  const draft = await generateDraft(story);
  if (output) {
    await writeFile(output, JSON.stringify(draft, null, 2));
    console.log(`Draft written to ${output} (status: pending, crossChecked: ${draft.crossChecked})`);
  } else {
    console.log(JSON.stringify(draft, null, 2));
  }
}
