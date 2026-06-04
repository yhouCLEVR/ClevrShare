import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth, requireContentCreator } from "./authHelpers";

export const list = query({
  args: {
    visibility: v.optional(
      v.union(v.literal("private"), v.literal("public"), v.literal("validated"))
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (args.visibility) {
      return await ctx.db
        .query("collections")
        .withIndex("by_visibility", (q) => q.eq("visibility", args.visibility!))
        .collect();
    }

    // Return user's own collections + all public/validated ones
    const own = await ctx.db
      .query("collections")
      .withIndex("by_created_by", (q) => q.eq("createdBy", user._id))
      .collect();

    const publicColls = await ctx.db
      .query("collections")
      .withIndex("by_visibility", (q) => q.eq("visibility", "public"))
      .collect();

    const validated = await ctx.db
      .query("collections")
      .withIndex("by_visibility", (q) => q.eq("visibility", "validated"))
      .collect();

    // Merge and deduplicate
    const seen = new Set<string>();
    const result = [];
    for (const c of [...own, ...publicColls, ...validated]) {
      if (!seen.has(c._id)) {
        seen.add(c._id);
        result.push(c);
      }
    }
    return result;
  },
});

export const getById = query({
  args: { id: v.id("collections") },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const collection = await ctx.db.get(args.id);
    if (!collection) return null;

    const collectionArticles = await ctx.db
      .query("collectionArticles")
      .withIndex("by_collection", (q) => q.eq("collectionId", args.id))
      .collect();

    // Sort by order
    collectionArticles.sort((a, b) => a.order - b.order);

    // Resolve article details
    const articles = await Promise.all(
      collectionArticles.map(async (ca) => {
        const article = await ctx.db.get(ca.articleId);
        return article ? { ...article, order: ca.order, collectionArticleId: ca._id } : null;
      })
    );

    return {
      ...collection,
      articles: articles.filter((a): a is NonNullable<typeof a> => a !== null),
    };
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    visibility: v.union(
      v.literal("private"),
      v.literal("public"),
      v.literal("validated")
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const now = Date.now();
    return await ctx.db.insert("collections", {
      name: args.name,
      description: args.description,
      createdBy: user._id,
      visibility: args.visibility,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("collections"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    visibility: v.optional(
      v.union(v.literal("private"), v.literal("public"), v.literal("validated"))
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const collection = await ctx.db.get(args.id);
    if (!collection) throw new Error("Collection not found");
    if (
      collection.createdBy !== user._id &&
      !(user.roles ?? []).includes("admin")
    ) {
      throw new Error("Not authorized to update this collection");
    }

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.name !== undefined) updates.name = args.name;
    if (args.description !== undefined) updates.description = args.description;
    if (args.visibility !== undefined) updates.visibility = args.visibility;

    await ctx.db.patch(args.id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id("collections") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const collection = await ctx.db.get(args.id);
    if (!collection) throw new Error("Collection not found");
    if (
      collection.createdBy !== user._id &&
      !(user.roles ?? []).includes("admin")
    ) {
      throw new Error("Not authorized to delete this collection");
    }

    // Delete all collectionArticles for this collection
    const items = await ctx.db
      .query("collectionArticles")
      .withIndex("by_collection", (q) => q.eq("collectionId", args.id))
      .collect();
    for (const item of items) {
      await ctx.db.delete(item._id);
    }

    await ctx.db.delete(args.id);
  },
});

export const addArticle = mutation({
  args: {
    collectionId: v.id("collections"),
    articleId: v.id("articles"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const collection = await ctx.db.get(args.collectionId);
    if (!collection) throw new Error("Collection not found");
    if (collection.createdBy !== user._id) {
      throw new Error("Only the collection owner can add articles");
    }

    // Check not already in collection
    const existing = await ctx.db
      .query("collectionArticles")
      .withIndex("by_collection", (q) => q.eq("collectionId", args.collectionId))
      .collect();

    if (existing.some((ca) => ca.articleId === args.articleId)) {
      throw new Error("Article already in collection");
    }

    const maxOrder = existing.reduce((max, ca) => Math.max(max, ca.order), 0);

    await ctx.db.insert("collectionArticles", {
      collectionId: args.collectionId,
      articleId: args.articleId,
      order: maxOrder + 1,
      addedAt: Date.now(),
    });
  },
});

export const removeArticle = mutation({
  args: {
    collectionId: v.id("collections"),
    articleId: v.id("articles"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const collection = await ctx.db.get(args.collectionId);
    if (!collection) throw new Error("Collection not found");
    if (collection.createdBy !== user._id) {
      throw new Error("Only the collection owner can remove articles");
    }

    const items = await ctx.db
      .query("collectionArticles")
      .withIndex("by_collection", (q) => q.eq("collectionId", args.collectionId))
      .collect();

    const toDelete = items.find((ca) => ca.articleId === args.articleId);
    if (toDelete) {
      await ctx.db.delete(toDelete._id);
    }
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return await ctx.db
      .query("collections")
      .withIndex("by_created_by", (q) => q.eq("createdBy", user._id))
      .collect();
  },
});

export const getMyCollectionsForArticle = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const cas = await ctx.db
      .query("collectionArticles")
      .withIndex("by_article", (q) => q.eq("articleId", args.articleId))
      .collect();

    const collectionIds: string[] = [];
    for (const ca of cas) {
      const collection = await ctx.db.get(ca.collectionId);
      if (collection && collection.createdBy === user._id) {
        collectionIds.push(collection._id);
      }
    }

    return collectionIds;
  },
});

export const validate = mutation({
  args: { id: v.id("collections") },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    await ctx.db.patch(args.id, {
      visibility: "validated",
      validatedBy: user._id,
      updatedAt: Date.now(),
    });
  },
});

// COL-01: Promote a collection to a learning path
export const promoteToLearningPath = mutation({
  args: {
    collectionId: v.id("collections"),
    domainId: v.id("domains"),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);

    const collection = await ctx.db.get(args.collectionId);
    if (!collection) throw new Error("Collection not found");

    // Get all articles in the collection
    const collectionArticles = await ctx.db
      .query("collectionArticles")
      .withIndex("by_collection", (q) => q.eq("collectionId", args.collectionId))
      .collect();

    collectionArticles.sort((a, b) => a.order - b.order);

    // Generate slug from collection name
    const slug = collection.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const now = Date.now();

    // Create the learning path
    const pathId = await ctx.db.insert("learningPaths", {
      name: collection.name,
      slug: `${slug}-${now}`,
      description: collection.description,
      domainId: args.domainId,
      status: "draft",
      completionCount: 0,
      createdBy: user._id,
      createdAt: now,
      updatedAt: now,
    });

    // Add each article as a learning path item
    let totalTime = 0;
    for (let i = 0; i < collectionArticles.length; i++) {
      const ca = collectionArticles[i];
      const article = await ctx.db.get(ca.articleId);
      const readTime = article?.estimatedReadTime ?? 5;
      totalTime += readTime;

      await ctx.db.insert("learningPathItems", {
        pathId,
        articleId: ca.articleId,
        order: i + 1,
        estimatedTime: readTime,
      });
    }

    // Update estimated duration
    if (totalTime > 0) {
      await ctx.db.patch(pathId, { estimatedDuration: totalTime });
    }

    return pathId;
  },
});
