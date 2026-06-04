import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth, requireContentCreator } from "./authHelpers";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const tags = await ctx.db
      .query("tags")
      .withIndex("by_name")
      .collect();
    return tags;
  },
});

export const getByArticle = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const articleTags = await ctx.db
      .query("articleTags")
      .withIndex("by_article", (q) => q.eq("articleId", args.articleId))
      .collect();

    const tags = await Promise.all(
      articleTags.map(async (at) => {
        const tag = await ctx.db.get(at.tagId);
        return tag ? { _id: tag._id, name: tag.name, slug: tag.slug } : null;
      })
    );

    return tags.filter((t): t is NonNullable<typeof t> => t !== null);
  },
});

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const slug = args.name
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    const existing = await ctx.db
      .query("tags")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();

    if (existing) {
      return existing._id;
    }

    return await ctx.db.insert("tags", {
      name: args.name,
      slug,
      createdBy: user._id,
      createdAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("tags") },
  handler: async (ctx, args) => {
    await requireContentCreator(ctx);

    const articleTags = await ctx.db
      .query("articleTags")
      .withIndex("by_tag", (q) => q.eq("tagId", args.id))
      .collect();
    for (const at of articleTags) {
      await ctx.db.delete(at._id);
    }

    await ctx.db.delete(args.id);
  },
});

export const search = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    const allTags = await ctx.db
      .query("tags")
      .withIndex("by_name")
      .collect();

    const lowerQuery = args.query.toLowerCase();
    return allTags.filter((tag) =>
      tag.name.toLowerCase().startsWith(lowerQuery)
    );
  },
});
