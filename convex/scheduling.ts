import { mutation } from "./_generated/server";

export const publishScheduledArticles = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const scheduledArticles = await ctx.db
      .query("articles")
      .withIndex("by_status", (q) => q.eq("status", "scheduled"))
      .collect();

    let count = 0;
    for (const article of scheduledArticles) {
      if (article.scheduledFor && article.scheduledFor <= now) {
        await ctx.db.patch(article._id, {
          status: "published",
          updatedAt: now,
        });
        count++;
      }
    }

    return count;
  },
});

export const checkExpiredArticles = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const publishedArticles = await ctx.db
      .query("articles")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();

    let count = 0;
    for (const article of publishedArticles) {
      if (article.expiryDate && article.expiryDate <= now) {
        await ctx.db.patch(article._id, {
          status: "deprecated",
          updatedAt: now,
        });
        count++;
      }
    }

    return count;
  },
});
