import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "Missing url parameter" },
        { status: 400 }
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    let html: string;
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; ClevrBot/1.0; +https://clevr.app)",
        },
      });
      html = await res.text();
    } catch {
      return NextResponse.json(
        { error: "Failed to fetch URL" },
        { status: 502 }
      );
    } finally {
      clearTimeout(timeout);
    }

    const $ = cheerio.load(html);
    const images: string[] = [];
    const seen = new Set<string>();

    const addImage = (src: string | undefined) => {
      if (!src) return;
      try {
        const absolute = new URL(src, url).href;
        if (!seen.has(absolute)) {
          seen.add(absolute);
          images.push(absolute);
        }
      } catch {
        // ignore invalid URLs
      }
    };

    // Priority 1: Open Graph image
    addImage($('meta[property="og:image"]').attr("content"));

    // Priority 2: Twitter card image
    addImage($('meta[name="twitter:image"]').attr("content"));
    addImage($('meta[property="twitter:image"]').attr("content"));

    // Priority 3: Apple touch icon
    addImage($('link[rel="apple-touch-icon"]').attr("href"));

    // Priority 4: Large <img> tags (skip tiny icons/spacers)
    $("img").each((_, el) => {
      if (images.length >= 12) return false;
      const src = $(el).attr("src");
      const width = parseInt($(el).attr("width") ?? "0", 10);
      const height = parseInt($(el).attr("height") ?? "0", 10);
      // Skip images explicitly marked as tiny
      if ((width > 0 && width < 50) || (height > 0 && height < 50)) return;
      addImage(src);
    });

    return NextResponse.json({ images: images.slice(0, 12) });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
