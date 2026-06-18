import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { isArticleRead } from "@/lib/engagement";

/**
 * Returns the set of article IDs (as strings) the current user has already
 * read/opened/finished. Single source of truth for "read" dimming across every
 * content-listing page (Home, Explore, domain/subject pages, search, …) so the
 * indicator stays consistent for any current or future learning subject.
 *
 * Usage: `const readSet = useReadSet();` then `readSet.has(article._id)`.
 *
 * Fetches all of the user's interactions once; Convex dedupes the identical
 * subscription across components, so calling this on multiple pages is cheap.
 */
export function useReadSet(): Set<string> {
  const interactions = useQuery(api.interactions.listMyInteractions);
  return useMemo(() => {
    const s = new Set<string>();
    for (const interaction of interactions ?? []) {
      if (isArticleRead(interaction)) {
        s.add(interaction.articleId.toString());
      }
    }
    return s;
  }, [interactions]);
}
