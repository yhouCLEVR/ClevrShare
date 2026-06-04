import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { requireContentCreator, requireAuth } from "./authHelpers";

function assertDomainAccess(user: Doc<"users">, domainId: Id<"domains">) {
  if ((user.roles ?? []).includes("admin")) return;
  const allowed = user.curatorDomainIds;
  if (!allowed || allowed.length === 0) {
    throw new Error("You have no assigned curator domains. Contact an admin.");
  }
  if (!allowed.includes(domainId)) {
    throw new Error("You do not have curator access to this domain.");
  }
}

// Character limits for article fields
const FIELD_LIMITS = {
  title: 150,
  description: 500,
  curatorNote: 300,
} as const;

function validateFieldLimits(args: {
  title?: string;
  description?: string;
  curatorNote?: string;
}) {
  if (args.title !== undefined && args.title.length > FIELD_LIMITS.title) {
    throw new Error(
      `Title must be ${FIELD_LIMITS.title} characters or fewer (currently ${args.title.length}).`
    );
  }
  if (
    args.description !== undefined &&
    args.description.length > FIELD_LIMITS.description
  ) {
    throw new Error(
      `Description must be ${FIELD_LIMITS.description} characters or fewer (currently ${args.description.length}).`
    );
  }
  if (
    args.curatorNote !== undefined &&
    args.curatorNote.length > FIELD_LIMITS.curatorNote
  ) {
    throw new Error(
      `Curator note must be ${FIELD_LIMITS.curatorNote} characters or fewer (currently ${args.curatorNote.length}).`
    );
  }
}

const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ["published", "scheduled"],
  scheduled: ["published", "draft"],
  published: ["pushed", "archived", "deprecated"],
  pushed: ["published", "archived"],
  deprecated: ["published", "archived"],
  archived: ["published"],
};

export const list = query({
  args: {
    domainId: v.optional(v.id("domains")),
    status: v.optional(v.string()),
    difficulty: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;

    let articlesQuery;
    if (args.domainId && args.status) {
      articlesQuery = ctx.db
        .query("articles")
        .withIndex("by_domain_and_status", (q) =>
          q.eq("domainId", args.domainId!).eq("status", args.status as any)
        );
    } else if (args.domainId) {
      articlesQuery = ctx.db
        .query("articles")
        .withIndex("by_domain", (q) => q.eq("domainId", args.domainId!));
    } else if (args.status) {
      articlesQuery = ctx.db
        .query("articles")
        .withIndex("by_status", (q) => q.eq("status", args.status as any));
    } else {
      articlesQuery = ctx.db.query("articles");
    }

    let articles = await articlesQuery.order("desc").take(limit);

    if (args.difficulty) {
      articles = articles.filter((a) => a.difficulty === args.difficulty);
    }

    const results = await Promise.all(
      articles.map(async (article) => {
        const domain = await ctx.db.get(article.domainId);
        return { ...article, domainName: domain?.name ?? "Unknown" };
      })
    );

    return results;
  },
});

export const getById = query({
  args: { id: v.id("articles") },
  handler: async (ctx, args) => {
    const article = await ctx.db.get(args.id);
    if (!article) return null;

    const domain = await ctx.db.get(article.domainId);
    const creator = await ctx.db.get(article.createdBy);

    const articleTagRecords = await ctx.db
      .query("articleTags")
      .withIndex("by_article", (q) => q.eq("articleId", args.id))
      .collect();

    const tags = await Promise.all(
      articleTagRecords.map(async (at) => {
        const tag = await ctx.db.get(at.tagId);
        return tag ? { _id: tag._id, name: tag.name, slug: tag.slug } : null;
      })
    );

    return {
      ...article,
      domainName: domain?.name ?? "Unknown",
      creatorName: creator?.name ?? "Unknown",
      tags: tags.filter((t): t is NonNullable<typeof t> => t !== null),
    };
  },
});

export const search = query({
  args: {
    searchText: v.string(),
    domainId: v.optional(v.id("domains")),
    status: v.optional(v.string()),
    difficulty: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const articles = await ctx.db
      .query("articles")
      .withSearchIndex("search_articles", (q) => {
        let search = q.search("title", args.searchText);
        if (args.status) search = search.eq("status", args.status as any);
        if (args.domainId) search = search.eq("domainId", args.domainId);
        if (args.difficulty) search = search.eq("difficulty", args.difficulty as any);
        return search;
      })
      .take(20);

    const results = await Promise.all(
      articles.map(async (article) => {
        const domain = await ctx.db.get(article.domainId);
        return { ...article, domainName: domain?.name ?? "Unknown" };
      })
    );

    return results;
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    url: v.string(),
    description: v.optional(v.string()),
    curatorNote: v.optional(v.string()),
    domainId: v.id("domains"),
    difficulty: v.union(
      v.literal("beginner"),
      v.literal("intermediate"),
      v.literal("expert")
    ),
    templateType: v.union(
      v.literal("tutorial"),
      v.literal("quickTip"),
      v.literal("article"),
      v.literal("toolReview"),
      v.literal("podcast"),
      v.literal("video"),
      v.literal("newsletter"),
      // Legacy types for backward compatibility
      v.literal("deepDive"),
      v.literal("externalLink"),
      v.literal("blog")
    ),
    isInternal: v.optional(v.boolean()),
    targetRoles: v.optional(
      v.array(
        v.object({
          jobFunctionId: v.id("jobFunctions"),
          relevanceScore: v.number(),
        })
      )
    ),
    coverImage: v.optional(v.string()),
    estimatedReadTime: v.number(),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("scheduled"),
        v.literal("published"),
        v.literal("pushed"),
        v.literal("archived"),
        v.literal("deprecated")
      )
    ),
    scheduledFor: v.optional(v.number()),
    expiryDate: v.optional(v.number()),
    tagIds: v.optional(v.array(v.id("tags"))),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    assertDomainAccess(user, args.domainId);
    validateFieldLimits({
      title: args.title,
      description: args.description,
      curatorNote: args.curatorNote,
    });
    const now = Date.now();

    const { tagIds, ...articleFields } = args;

    const articleId = await ctx.db.insert("articles", {
      ...articleFields,
      status: args.status ?? "draft",
      createdBy: user._id,
      viewCount: 0,
      likeCount: 0,
      shareCount: 0,
      ratingCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    if (tagIds && tagIds.length > 0) {
      for (const tagId of tagIds) {
        await ctx.db.insert("articleTags", { articleId, tagId });
      }
    }

    return articleId;
  },
});

export const update = mutation({
  args: {
    id: v.id("articles"),
    title: v.optional(v.string()),
    url: v.optional(v.string()),
    description: v.optional(v.string()),
    curatorNote: v.optional(v.string()),
    domainId: v.optional(v.id("domains")),
    difficulty: v.optional(
      v.union(
        v.literal("beginner"),
        v.literal("intermediate"),
        v.literal("expert")
      )
    ),
    templateType: v.optional(
      v.union(
        v.literal("tutorial"),
        v.literal("quickTip"),
        v.literal("article"),
        v.literal("toolReview"),
        v.literal("podcast"),
        v.literal("video"),
        v.literal("newsletter"),
        // Legacy types for backward compatibility
        v.literal("deepDive"),
        v.literal("externalLink"),
        v.literal("blog")
      )
    ),
    isInternal: v.optional(v.boolean()),
    targetRoles: v.optional(
      v.array(
        v.object({
          jobFunctionId: v.id("jobFunctions"),
          relevanceScore: v.number(),
        })
      )
    ),
    coverImage: v.optional(v.string()),
    estimatedReadTime: v.optional(v.number()),
    expiryDate: v.optional(v.number()),
    tagIds: v.optional(v.array(v.id("tags"))),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const article = await ctx.db.get(args.id);
    if (!article) {
      throw new Error("Article not found.");
    }
    assertDomainAccess(user, article.domainId);
    if (args.domainId && args.domainId !== article.domainId) {
      assertDomainAccess(user, args.domainId);
    }
    validateFieldLimits({
      title: args.title,
      description: args.description,
      curatorNote: args.curatorNote,
    });

    const { id, tagIds, ...updates } = args;

    await ctx.db.patch(id, {
      ...updates,
      updatedAt: Date.now(),
    });

    if (tagIds !== undefined) {
      const existingTags = await ctx.db
        .query("articleTags")
        .withIndex("by_article", (q) => q.eq("articleId", id))
        .collect();
      for (const at of existingTags) {
        await ctx.db.delete(at._id);
      }
      for (const tagId of tagIds) {
        await ctx.db.insert("articleTags", { articleId: id, tagId });
      }
    }
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("articles"),
    newStatus: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const article = await ctx.db.get(args.id);
    if (!article) {
      throw new Error("Article not found.");
    }
    assertDomainAccess(user, article.domainId);

    const allowed = VALID_STATUS_TRANSITIONS[article.status];
    if (!allowed || !allowed.includes(args.newStatus)) {
      throw new Error(
        `Invalid status transition: "${article.status}" -> "${args.newStatus}". Allowed: ${(allowed ?? []).join(", ")}`
      );
    }

    if (args.newStatus === "pushed") {
      const existingPushed = await ctx.db
        .query("articles")
        .withIndex("by_domain_and_status", (q) =>
          q.eq("domainId", article.domainId).eq("status", "pushed")
        )
        .first();

      if (existingPushed && existingPushed._id !== args.id) {
        await ctx.db.patch(existingPushed._id, {
          status: "published",
          updatedAt: Date.now(),
        });
      }
    }

    await ctx.db.patch(args.id, {
      status: args.newStatus as any,
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const article = await ctx.db.get(args.id);
    if (!article) {
      throw new Error("Article not found.");
    }
    assertDomainAccess(user, article.domainId);

    const articleTags = await ctx.db
      .query("articleTags")
      .withIndex("by_article", (q) => q.eq("articleId", args.id))
      .collect();
    for (const at of articleTags) {
      await ctx.db.delete(at._id);
    }

    await ctx.db.delete(args.id);
  },
});

export const getByDomain = query({
  args: {
    domainId: v.id("domains"),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.status) {
      return await ctx.db
        .query("articles")
        .withIndex("by_domain_and_status", (q) =>
          q.eq("domainId", args.domainId).eq("status", args.status as any)
        )
        .collect();
    }
    return await ctx.db
      .query("articles")
      .withIndex("by_domain", (q) => q.eq("domainId", args.domainId))
      .collect();
  },
});

export const getPushedByDomain = query({
  args: { domainId: v.id("domains") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("articles")
      .withIndex("by_domain_and_status", (q) =>
        q.eq("domainId", args.domainId).eq("status", "pushed")
      )
      .first();
  },
});

// ── Needs Attention (stale or low-rated articles) ───────────────────────────

export const getNeedsAttention = query({
  args: {
    domainId: v.optional(v.id("domains")),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const isAdmin = (user.roles ?? []).includes("admin");

    let articles: Doc<"articles">[];

    if (args.domainId) {
      articles = await ctx.db
        .query("articles")
        .withIndex("by_domain", (q) => q.eq("domainId", args.domainId!))
        .collect();
    } else {
      articles = await ctx.db.query("articles").collect();
    }

    // Scope to curator domains
    if (!isAdmin) {
      const allowed = user.curatorDomainIds ?? [];
      articles = articles.filter((a) => allowed.includes(a.domainId));
    }

    const now = Date.now();
    const ninetyDaysAgo = now - 90 * 24 * 60 * 60 * 1000;

    const results: Array<{
      article: Doc<"articles">;
      domainName: string;
      reasons: string[];
    }> = [];

    for (const article of articles) {
      const reasons: string[] = [];

      // Stale: updatedAt > 90 days ago AND published/pushed
      if (
        article.updatedAt < ninetyDaysAgo &&
        (article.status === "published" || article.status === "pushed")
      ) {
        reasons.push("stale");
      }

      // Low rated: avgRating < 2.5 AND ratingCount >= 3
      if (
        article.avgRating !== undefined &&
        article.avgRating < 2.5 &&
        (article.ratingCount ?? 0) >= 3
      ) {
        reasons.push("low_rated");
      }

      if (reasons.length > 0) {
        const domain = await ctx.db.get(article.domainId);
        results.push({
          article,
          domainName: domain?.name ?? "Unknown",
          reasons,
        });
      }
    }

    return results;
  },
});

// ── Duplicate Article ───────────────────────────────────────────────────────

export const duplicate = mutation({
  args: { id: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);

    const article = await ctx.db.get(args.id);
    if (!article) throw new Error("Article not found.");
    assertDomainAccess(user, article.domainId);

    const now = Date.now();
    const newArticleId = await ctx.db.insert("articles", {
      title: `${article.title} (Copy)`,
      url: article.url,
      description: article.description,
      curatorNote: article.curatorNote,
      domainId: article.domainId,
      difficulty: article.difficulty,
      templateType: article.templateType,
      isInternal: article.isInternal,
      targetRoles: article.targetRoles,
      coverImage: article.coverImage,
      estimatedReadTime: article.estimatedReadTime,
      status: "draft",
      createdBy: user._id,
      viewCount: 0,
      likeCount: 0,
      shareCount: 0,
      ratingCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    // Copy tags
    const articleTags = await ctx.db
      .query("articleTags")
      .withIndex("by_article", (q) => q.eq("articleId", args.id))
      .collect();
    for (const at of articleTags) {
      await ctx.db.insert("articleTags", {
        articleId: newArticleId,
        tagId: at.tagId,
      });
    }

    return newArticleId;
  },
});
