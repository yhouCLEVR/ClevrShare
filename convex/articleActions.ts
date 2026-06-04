"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";

/**
 * Fetches a URL and extracts Open Graph / meta tags for auto-filling article fields.
 */
export const fetchUrlMetadata = action({
  args: {
    url: v.string(),
  },
  handler: async (_ctx, args) => {
    const { url } = args;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; ClevrBot/1.0; +https://clevr.dev)",
          Accept: "text/html,application/xhtml+xml",
        },
        signal: controller.signal,
        redirect: "follow",
      });

      clearTimeout(timeout);

      if (!response.ok) {
        return {
          success: false as const,
          error: `Failed to fetch URL (HTTP ${response.status})`,
          title: null,
          description: null,
          image: null,
        };
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("text/html") && !contentType.includes("xhtml")) {
        return {
          success: false as const,
          error: "URL does not point to an HTML page",
          title: null,
          description: null,
          image: null,
        };
      }

      const html = await response.text();

      // Extract meta tags using regex (no DOM parser needed)
      const getMetaContent = (
        nameOrProperty: string
      ): string | null => {
        // Match <meta property="..." content="..."> or <meta name="..." content="...">
        // Also handles content before name/property and single quotes
        const patterns = [
          new RegExp(
            `<meta[^>]+(?:property|name)=["']${nameOrProperty}["'][^>]+content=["']([^"']*?)["']`,
            "i"
          ),
          new RegExp(
            `<meta[^>]+content=["']([^"']*?)["'][^>]+(?:property|name)=["']${nameOrProperty}["']`,
            "i"
          ),
        ];
        for (const pattern of patterns) {
          const match = html.match(pattern);
          if (match && match[1]) {
            return decodeHtmlEntities(match[1].trim());
          }
        }
        return null;
      };

      // Extract <title> tag
      const getTitleTag = (): string | null => {
        const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        return match ? decodeHtmlEntities(match[1].trim()) : null;
      };

      const ogTitle =
        getMetaContent("og:title") ??
        getMetaContent("twitter:title") ??
        getTitleTag();

      const ogDescription =
        getMetaContent("og:description") ??
        getMetaContent("twitter:description") ??
        getMetaContent("description");

      let ogImage =
        getMetaContent("og:image") ?? getMetaContent("twitter:image");

      // Resolve relative image URLs
      if (ogImage && !ogImage.startsWith("http")) {
        try {
          ogImage = new URL(ogImage, url).href;
        } catch {
          // If URL construction fails, leave as-is
        }
      }

      return {
        success: true as const,
        error: null,
        title: ogTitle ?? null,
        description: ogDescription ?? null,
        image: ogImage ?? null,
      };
    } catch (e) {
      const message =
        e instanceof Error
          ? e.name === "AbortError"
            ? "Request timed out"
            : e.message
          : "Unknown error";
      return {
        success: false as const,
        error: message,
        title: null,
        description: null,
        image: null,
      };
    }
  },
});

/** Decode common HTML entities */
function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/")
    .replace(/&apos;/g, "'");
}
