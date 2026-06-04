import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth } from "./authHelpers";

export const generateShareLink = mutation({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const token =
      Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

    await ctx.db.insert("shareLinks", {
      articleId: args.articleId,
      sharedBy: user._id,
      token,
      clickCount: 0,
      createdAt: Date.now(),
    });

    // Update user interaction: set shared=true
    const existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { shared: true, updatedAt: Date.now() });
    } else {
      await ctx.db.insert("userArticleInteractions", {
        userId: user._id,
        articleId: args.articleId,
        shared: true,
        engagementLevel: "none",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    // Increment shareCount on the article
    const article = await ctx.db.get(args.articleId);
    if (article) {
      await ctx.db.patch(args.articleId, {
        shareCount: (article.shareCount ?? 0) + 1,
      });
    }

    return token;
  },
});

export const resolveShareLink = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const shareLink = await ctx.db
      .query("shareLinks")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!shareLink) {
      return null;
    }

    // Increment click count
    await ctx.db.patch(shareLink._id, {
      clickCount: (shareLink.clickCount ?? 0) + 1,
    });

    return {
      articleId: shareLink.articleId,
      sharedBy: shareLink.sharedBy,
    };
  },
});

export const getShareLinksForArticle = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const links = await ctx.db
      .query("shareLinks")
      .withIndex("by_article", (q) => q.eq("articleId", args.articleId))
      .collect();

    const results = await Promise.all(
      links.map(async (link) => {
        const sharer = await ctx.db.get(link.sharedBy);
        return {
          ...link,
          sharerName: sharer?.name ?? sharer?.email ?? "Unknown",
        };
      })
    );

    return results;
  },
});

export const getMyShareLinks = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const links = await ctx.db
      .query("shareLinks")
      .withIndex("by_shared_by", (q) => q.eq("sharedBy", user._id))
      .collect();

    const results = await Promise.all(
      links.map(async (link) => {
        const article = await ctx.db.get(link.articleId);
        return {
          ...link,
          articleTitle: article?.title ?? "Deleted article",
        };
      })
    );

    return results;
  },
});
