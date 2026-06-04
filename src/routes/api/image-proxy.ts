import { createAPIFileRoute } from "@tanstack/react-start/api";

export const APIRoute = createAPIFileRoute("/api/image-proxy")({
  GET: async ({ request }) => {
    const url = new URL(request.url).searchParams.get("url");
    if (!url) {
      return new Response("Missing url parameter", { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        return new Response("Invalid protocol", { status: 400 });
      }
    } catch {
      return new Response("Invalid URL", { status: 400 });
    }

    const hostname = parsed.hostname;
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname.startsWith("10.") ||
      hostname.startsWith("192.168.") ||
      hostname.startsWith("172.") ||
      hostname === "0.0.0.0"
    ) {
      return new Response("Blocked host", { status: 403 });
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; ClevrBot/1.0; +https://clevr.app)",
        },
      });
      clearTimeout(timeout);

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.startsWith("image/")) {
        return new Response("Not an image", { status: 400 });
      }

      const buffer = await response.arrayBuffer();
      return new Response(buffer, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=86400, s-maxage=86400",
        },
      });
    } catch {
      return new Response("Failed to fetch image", { status: 502 });
    }
  },
});
