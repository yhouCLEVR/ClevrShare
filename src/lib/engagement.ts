// Shared "read" rule for article engagement.
// Mirrors the server-side logic in `bookmarks.listWithEngagement`
// (convex/bookmarks.ts) so client-side card dimming stays aligned with
// the bookmarks page.

type InteractionLike =
  | {
      markedAsRead?: boolean;
      clicked?: boolean;
      engagementLevel?: string;
    }
  | null
  | undefined;

/**
 * Returns true if the user has already read/opened/finished the article.
 * Unified signal: opened-the-link (clicked), explicitly marked as read, or
 * engaged/completed (partial/full) — the latter covers learning-path items
 * marked "Done" (which write a full-engagement interaction).
 */
export function isArticleRead(interaction: InteractionLike): boolean {
  if (!interaction) return false;
  return (
    !!interaction.markedAsRead ||
    !!interaction.clicked ||
    interaction.engagementLevel === "partial" ||
    interaction.engagementLevel === "full"
  );
}
