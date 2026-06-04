import { createServerFn } from "@tanstack/react-start";
import * as cheerio from "cheerio";

export const fetchMetadata = createServerFn({ method: "POST" })
  .validator((data: { url: string }) => data)
  .handler(async ({ data }) => {
    const { url } = data;
    if (!url || typeof url !== "string") {
      throw new Error("Missing url parameter");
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
        throw new Error(`Failed to fetch URL (HTTP ${res.status})`);
      }

      const contentType = res.headers.get("content-type") ?? "";
      if (!contentType.includes("text/html") && !contentType.includes("xhtml")) {
        throw new Error("URL does not point to an HTML page");
      }

      html = await res.text();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "Failed to fetch URL (timeout or network error)");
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

    return {
      title: title || null,
      description: description || null,
      image: image || null,
    };
  });
