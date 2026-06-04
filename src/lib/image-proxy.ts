/**
 * Returns a proxied URL for an external image to avoid CORS issues.
 * Only proxies absolute http(s) URLs; relative/data URLs pass through.
 */
export function proxyImageUrl(src: string): string {
  if (!src.startsWith("http://") && !src.startsWith("https://")) {
    return src;
  }
  return `/api/image-proxy?url=${encodeURIComponent(src)}`;
}
