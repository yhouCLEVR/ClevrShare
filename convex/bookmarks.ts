import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth } from "./authHelpers";

export const toggle = mutation({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const existing = await ctx.db
      .query("bookmarks")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
      return { bookmarked: false };
    }

    await ctx.db.insert("bookmarks", {
      userId: user._id,
      articleId: args.articleId,
      createdAt: Date.now(),
    });
    return { bookmarked: true };
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const results = await Promise.all(
      bookmarks.map(async (bm) => {
        const article = await ctx.db.get(bm.articleId);
        return article ? { ...bm, article } : null;
      })
    );

    return results.filter((r): r is NonNullable<typeof r> => r !== null);
  },
});

export const isBookmarked = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const existing = await ctx.db
      .query("bookmarks")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    return existing !== null;
  },
});

export const listWithDomains = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const limit = args.limit ?? 6;

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(limit);

    const results = await Promise.all(
      bookmarks.map(async (bm) => {
        const article = await ctx.db.get(bm.articleId);
        if (!article) return null;
        const domain = await ctx.db.get(article.domainId);
        return {
          ...article,
          domain: domain ? { name: domain.name, color: domain.color } : null,
        };
      })
    );

    return results.filter((r): r is NonNullable<typeof r> => r !== null);
  },
});

export const getMyBookmarkedIds = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    return bookmarks.map((bm) => bm.articleId);
  },
});

// BKM-02: Get count of unread (not fully engaged) bookmarked articles
export const getUnreadCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    let unreadCount = 0;
    for (const bm of bookmarks) {
      // B-12: Only count bookmarks for articles that still exist and are visible
      const article = await ctx.db.get(bm.articleId);
      if (
        !article ||
        (article.status !== "published" && article.status !== "pushed")
      ) {
        continue;
      }

      const interaction = await ctx.db
        .query("userArticleInteractions")
        .withIndex("by_user_and_article", (q) =>
          q.eq("userId", user._id).eq("articleId", bm.articleId)
        )
        .first();

      // "Unread" = no interaction, or not clicked/marked-as-read and engagement below partial
      const isRead =
        interaction &&
        (interaction.markedAsRead ||
          interaction.clicked ||
          interaction.engagementLevel === "partial" ||
          interaction.engagementLevel === "full");
      if (!isRead) {
        unreadCount++;
      }
    }

    return unreadCount;
  },
});

// LP-07: Toggle bookmark for a learning path
export const toggleLearningPath = mutation({
  args: { learningPathId: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const existing = await ctx.db
      .query("learningPathBookmarks")
      .withIndex("by_user_and_path", (q) =>
        q.eq("userId", user._id).eq("learningPathId", args.learningPathId)
      )
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
      return { bookmarked: false };
    }

    await ctx.db.insert("learningPathBookmarks", {
      userId: user._id,
      learningPathId: args.learningPathId,
      createdAt: Date.now(),
    });
    return { bookmarked: true };
  },
});

// LP-07: Check if a learning path is bookmarked
export const isLearningPathBookmarked = query({
  args: { learningPathId: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const existing = await ctx.db
      .query("learningPathBookmarks")
      .withIndex("by_user_and_path", (q) =>
        q.eq("userId", user._id).eq("learningPathId", args.learningPathId)
      )
      .first();

    return existing !== null;
  },
});

// LP-07: List bookmarked learning paths
export const listLearningPathBookmarks = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const bookmarks = await ctx.db
      .query("learningPathBookmarks")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();

    const results = await Promise.all(
      bookmarks.map(async (bm) => {
        const path = await ctx.db.get(bm.learningPathId);
        if (!path) return null;

        const domain = await ctx.db.get(path.domainId);
        const items = await ctx.db
          .query("learningPathItems")
          .withIndex("by_path", (q) => q.eq("pathId", path._id))
          .collect();

        return {
          ...bm,
          learningPath: {
            ...path,
            domainName: domain?.name ?? "Unknown",
            domainColor: domain?.color,
            itemCount: items.length,
          },
        };
      })
    );

    return results.filter((r): r is NonNullable<typeof r> => r !== null);
  },
});

// LP-07: Get IDs of bookmarked learning paths for the current user
export const getMyBookmarkedLearningPathIds = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const bookmarks = await ctx.db
      .query("learningPathBookmarks")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    return bookmarks.map((bm) => bm.learningPathId);
  },
});

// BKM-01: List bookmarks with engagement status and domain info
export const listWithEngagement = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();

    const results = await Promise.all(
      bookmarks.map(async (bm) => {
        const article = await ctx.db.get(bm.articleId);
        if (!article) return null;

        const domain = await ctx.db.get(article.domainId);

        const interaction = await ctx.db
          .query("userArticleInteractions")
          .withIndex("by_user_and_article", (q) =>
            q.eq("userId", user._id).eq("articleId", bm.articleId)
          )
          .first();

        const engagementLevel = interaction?.engagementLevel ?? "none";
        const isRead =
          !!interaction?.markedAsRead ||
          !!interaction?.clicked ||
          engagementLevel === "partial" ||
          engagementLevel === "full";

        return {
          ...bm,
          article: {
            ...article,
            domain: domain
              ? { name: domain.name, color: domain.color }
              : null,
          },
          engagementLevel,
          isRead,
          shared: interaction?.shared ?? false,
        };
      })
    );

    return results.filter((r): r is NonNullable<typeof r> => r !== null);
  },
});
