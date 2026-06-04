import { createAPIFileRoute } from "@tanstack/react-start/api";
import * as cheerio from "cheerio";

export const APIRoute = createAPIFileRoute("/api/fetch-metadata")({
  POST: async ({ request }) => {
    try {
      const { url } = await request.json() as { url: string };
      if (!url || typeof url !== "string") {
        return Response.json({ error: "Missing url parameter" }, { status: 400 });
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      let html: string;
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; ClevrBot/1.0; +https://clevr.app)",
            Accept: "text/html,application/xhtml+xml",
          },
          redirect: "follow",
        });

        if (!res.ok) {
          return Response.json({ error: `Failed to fetch URL (HTTP ${res.status})` }, { status: 502 });
        }

        const contentType = res.headers.get("content-type") ?? "";
        if (!contentType.includes("text/html") && !contentType.includes("xhtml")) {
          return Response.json({ error: "URL does not point to an HTML page" }, { status: 400 });
        }

        html = await res.text();
      } catch {
        return Response.json({ error: "Failed to fetch URL (timeout or network error)" }, { status: 502 });
      } finally {
        clearTimeout(timeout);
      }

      const $ = cheerio.load(html);

      const title =
        $('meta[property="og:title"]').attr("content") ??
        $('meta[name="twitter:title"]').attr("content") ??
        $("title").first().text().trim() ??
        null;

      const description =
        $('meta[property="og:description"]').attr("content") ??
        $('meta[name="twitter:description"]').attr("content") ??
        $('meta[name="description"]').attr("content") ??
        null;

      let image =
        $('meta[property="og:image"]').attr("content") ??
        $('meta[name="twitter:image"]').attr("content") ??
        $('meta[property="twitter:image"]').attr("content") ??
        null;

      if (image && !image.startsWith("http")) {
        try {
          image = new URL(image, url).href;
        } catch {
          // leave as-is
        }
      }

      return Response.json({ title: title || null, description: description || null, image: image || null });
    } catch {
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  },
});
