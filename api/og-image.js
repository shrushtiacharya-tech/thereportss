// The Reports — generated share image for articles without an
// editor-uploaded photo: a 1200x630 headline graphic in the site's
// black/red/yellow style, so a shared link looks like news instead
// of a generic logo. Free: @vercel/og renders it and the CDN
// caches it. Articles WITH an uploaded photo never use this —
// api/article.js points og:image straight at that photo.
//
// Runs as a Node serverless function, NOT Edge: @vercel/og's bundle
// (satori + resvg wasm + font) is ~1.26 MB, over the Hobby plan's
// 1 MB Edge Function limit, which failed the production deploy.
// Node functions have a far larger size limit, so the same code
// deploys fine there.

import { ImageResponse } from "@vercel/og";
import { fetchStory } from "./_story.js";

export const config = { maxDuration: 30 };

function el(type, style, children) {
  return { type, props: { style, children } };
}

export default async function handler(req, res) {
  const slug = String((req.query && req.query.slug) || "").trim();
  const story = slug ? await fetchStory(slug) : null;
  let headline = story ? story.headline : "India ki taazi khabrein, sabse pehle";
  const category = story && story.category ? story.category.toUpperCase() : "";
  if (headline.length > 180) headline = headline.slice(0, 177).trimEnd() + "…";
  const fontSize =
    headline.length <= 55 ? 72 :
    headline.length <= 95 ? 60 :
    headline.length <= 140 ? 50 : 44;

  const tree = el("div", {
    display: "flex",
    flexDirection: "column",
    width: 1200,
    height: 630,
    boxSizing: "border-box",
    backgroundColor: "#0b0b0b",
    color: "#ffffff",
    padding: "48px 64px",
    justifyContent: "space-between",
    fontFamily: "sans-serif",
  }, [
    el("div", {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      width: "1072px",
    }, [
      el("div", {
        display: "flex",
        alignItems: "center",
        fontSize: 40,
        fontWeight: 800,
        letterSpacing: 1,
      }, [
        el("div", {
          display: "flex",
          width: 18,
          height: 18,
          borderRadius: 9,
          backgroundColor: "#e11d2e",
          marginRight: 16,
        }, ""),
        "THE REPORTS",
      ]),
      category
        ? el("div", {
            display: "flex",
            backgroundColor: "#f5c518",
            color: "#0b0b0b",
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: 2,
            padding: "8px 20px",
            borderRadius: 6,
          }, category)
        : el("div", { display: "flex" }, ""),
    ]),
    el("div", {
      display: "flex",
      width: "1072px",
      marginTop: 40,
      fontSize,
      fontWeight: 700,
      lineHeight: 1.18,
    }, headline),
    el("div", {
      display: "flex",
      flexDirection: "column",
      width: "1072px",
    }, [
      el("div", {
        display: "flex",
        width: "1072px",
        height: 8,
        backgroundColor: "#f5c518",
        marginBottom: 28,
      }, ""),
      el("div", {
        display: "flex",
        justifyContent: "space-between",
        width: "1072px",
        fontSize: 30,
        color: "#d4d4d4",
      }, [el("div", { display: "flex" }, "thereports.co.in"),
          el("div", { display: "flex" }, "Editor: Shrushti Acharya")]),
    ]),
  ]);

  const image = new ImageResponse(tree, { width: 1200, height: 630 });
  const png = Buffer.from(await image.arrayBuffer());
  res.writeHead(200, {
    "Content-Type": "image/png",
    "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
  });
  res.end(png);
}
