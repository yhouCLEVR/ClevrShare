import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { requireAuth, requireContentCreator } from "./authHelpers";

// ── Helpers (not exported as Convex functions) ──────────────────────────────

function calculateEngagementLevel(interaction: {
  clicked?: boolean;
  liked?: boolean;
  rating?: number;
  reactions?: string[];
}): "none" | "clicked" | "partial" | "full" {
  if (!interaction.clicked) return "none";

  const hasLiked = interaction.liked === true;
  const hasRated = (interaction.rating ?? 0) > 0;
  const hasReactions = (interaction.reactions?.length ?? 0) > 0;

  if (hasLiked && hasRated) return "full";
  if (hasLiked || hasReactions) return "partial";
  return "clicked";
}

function calculateReadingTimeCredit(
  engagementLevel: string,
  estimatedReadTime: number
): number {
  switch (engagementLevel) {
    case "clicked":
      return estimatedReadTime * 0.1;
    case "partial":
      return estimatedReadTime * 0.5;
    case "full":
      return estimatedReadTime * 1.0;
    default:
      return 0;
  }
}

// LP-04: Auto-mark learning path steps when article reaches full engagement
async function autoCompleteLearningPathSteps(
  ctx: any,
  userId: Id<"users">,
  articleId: Id<"articles">,
  engagementLevel: string
) {
  if (engagementLevel !== "full") return;

  // Find all learning path items that reference this article
  const items = await ctx.db
    .query("learningPathItems")
    .withIndex("by_article", (q: any) => q.eq("articleId", articleId))
    .collect();

  for (const item of items) {
    // Check if user has started this path
    const pathProgress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_path", (q: any) =>
        q.eq("userId", userId).eq("pathId", item.pathId)
      )
      .collect();

    if (pathProgress.length === 0) continue;

    const existing = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_item", (q: any) =>
        q.eq("userId", userId).eq("itemId", item._id)
      )
      .first();

    if (existing && existing.status === "completed") continue;

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: "completed",
        completedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("userLearningPathProgress", {
        userId,
        pathId: item.pathId,
        itemId: item._id,
        status: "completed",
        startedAt: Date.now(),
        completedAt: Date.now(),
      });
    }

    // Check if all items in the path are now completed
    const allItems = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q: any) => q.eq("pathId", item.pathId))
      .collect();

    const allProg = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_path", (q: any) =>
        q.eq("userId", userId).eq("pathId", item.pathId)
      )
      .collect();

    const uniqueCompleted = new Set(
      allProg
        .filter((p: any) => p.status === "completed")
        .map((p: any) => p.itemId.toString())
    );
    uniqueCompleted.add(item._id.toString());

    if (uniqueCompleted.size >= allItems.length && allItems.length > 0) {
      const path = await ctx.db.get(item.pathId);
      if (path) {
        await ctx.db.patch(item.pathId, {
          completionCount: ((path as any).completionCount ?? 0) + 1,
        });
      }
    }
  }
}

// ── Queries ─────────────────────────────────────────────────────────────────

export const getForArticle = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const interaction = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();
    return interaction ?? null;
  },
});

export const getMyInteractions = query({
  args: { articleIds: v.array(v.id("articles")) },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const allInteractions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const articleIdSet = new Set(args.articleIds.map((id) => id.toString()));
    const result: Record<string, (typeof allInteractions)[number]> = {};
    for (const interaction of allInteractions) {
      if (articleIdSet.has(interaction.articleId.toString())) {
        result[interaction.articleId.toString()] = interaction;
      }
    }
    return result;
  },
});

export const listMyInteractions = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
  },
});

export const getArticleEngagement = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const interactions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_article", (q) => q.eq("articleId", args.articleId))
      .collect();

    let totalViews = 0;
    let totalLikes = 0;
    let ratingSum = 0;
    let ratingCount = 0;
    let totalShares = 0;
    const reactionCounts: Record<string, number> = {};
    const engagedUsersRaw: {
      userId: string;
      engagementLevel: string;
      shared: boolean;
      reactions: string[];
    }[] = [];

    for (const i of interactions) {
      if (i.clicked) totalViews++;
      if (i.liked) totalLikes++;
      if (i.shared) totalShares++;
      if (i.rating && i.rating > 0) {
        ratingSum += i.rating;
        ratingCount++;
      }
      if (i.reactions) {
        for (const r of i.reactions) {
          reactionCounts[r] = (reactionCounts[r] ?? 0) + 1;
        }
      }
      engagedUsersRaw.push({
        userId: i.userId.toString(),
        engagementLevel: i.engagementLevel,
        shared: i.shared ?? false,
        reactions: i.reactions ?? [],
      });
    }

    // Resolve user names
    const engagedUsers = await Promise.all(
      engagedUsersRaw.map(async (eu) => {
        const user = await ctx.db.get(eu.userId as Id<"users">);
        return {
          ...eu,
          name: (user as any)?.name ?? (user as any)?.email ?? "Unknown",
        };
      })
    );

    return {
      totalViews,
      totalLikes,
      averageRating: ratingCount > 0 ? ratingSum / ratingCount : 0,
      ratingCount,
      totalShares,
      reactionCounts,
      engagedUsers,
    };
  },
});

export const getReactionCounts = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const interactions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_article", (q) => q.eq("articleId", args.articleId))
      .collect();

    const counts: Record<string, number> = {};
    for (const i of interactions) {
      if (i.reactions) {
        for (const r of i.reactions) {
          counts[r] = (counts[r] ?? 0) + 1;
        }
      }
    }
    return counts;
  },
});

// ── Mutations ───────────────────────────────────────────────────────────────

export const recordClick = mutation({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const now = Date.now();

    const existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    const article = await ctx.db.get(args.articleId);
    if (!article) throw new Error("Article not found.");

    if (!existing) {
      const engagementLevel = "clicked";
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );
      await ctx.db.insert("userArticleInteractions", {
        userId: user._id,
        articleId: args.articleId,
        clicked: true,
        clickedAt: now,
        engagementLevel,
        readingTimeCredit,
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.patch(args.articleId, {
        viewCount: (article.viewCount ?? 0) + 1,
      });
    } else if (!existing.clicked) {
      const updated = { ...existing, clicked: true, clickedAt: now };
      const engagementLevel = calculateEngagementLevel(updated);
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );
      await ctx.db.patch(existing._id, {
        clicked: true,
        clickedAt: now,
        engagementLevel,
        readingTimeCredit,
        updatedAt: now,
      });
      await ctx.db.patch(args.articleId, {
        viewCount: (article.viewCount ?? 0) + 1,
      });
    }
    // If already clicked, no-op

    // Trigger badge check and streak update
    await ctx.scheduler.runAfter(0, internal.gamification.internalCheckAndAwardBadges, { userId: user._id });
    await ctx.scheduler.runAfter(0, internal.gamification.internalUpdateStreak, { userId: user._id });
  },
});

export const toggleLike = mutation({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const now = Date.now();

    const article = await ctx.db.get(args.articleId);
    if (!article) throw new Error("Article not found.");

    let existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    if (!existing) {
      // Auto-click on first interaction
      const newLiked = true;
      const engagementLevel = calculateEngagementLevel({
        clicked: true,
        liked: newLiked,
      });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );
      await ctx.db.insert("userArticleInteractions", {
        userId: user._id,
        articleId: args.articleId,
        clicked: true,
        clickedAt: now,
        liked: newLiked,
        engagementLevel,
        readingTimeCredit,
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.patch(args.articleId, {
        viewCount: (article.viewCount ?? 0) + 1,
        likeCount: (article.likeCount ?? 0) + 1,
      });

      // LP-04: Auto-complete learning path steps on full engagement
      await autoCompleteLearningPathSteps(ctx, user._id, args.articleId, engagementLevel);
    } else {
      const newLiked = !existing.liked;
      // Auto-click if not already clicked
      const clicked = existing.clicked || true;
      const wasClicked = existing.clicked;

      const engagementLevel = calculateEngagementLevel({
        clicked,
        liked: newLiked,
        rating: existing.rating,
        reactions: existing.reactions,
      });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );

      await ctx.db.patch(existing._id, {
        liked: newLiked,
        clicked,
        clickedAt: existing.clickedAt ?? now,
        engagementLevel,
        readingTimeCredit,
        updatedAt: now,
      });

      const likeDelta = newLiked ? 1 : -1;
      const patches: Record<string, number> = {
        likeCount: (article.likeCount ?? 0) + likeDelta,
      };
      if (!wasClicked) {
        patches.viewCount = (article.viewCount ?? 0) + 1;
      }
      await ctx.db.patch(args.articleId, patches);

      // LP-04: Auto-complete learning path steps on full engagement
      await autoCompleteLearningPathSteps(ctx, user._id, args.articleId, engagementLevel);
    }

    // Trigger badge check and streak update
    await ctx.scheduler.runAfter(0, internal.gamification.internalCheckAndAwardBadges, { userId: user._id });
    await ctx.scheduler.runAfter(0, internal.gamification.internalUpdateStreak, { userId: user._id });
  },
});

export const setRating = mutation({
  args: {
    articleId: v.id("articles"),
    rating: v.number(),
  },
  handler: async (ctx, args) => {
    if (args.rating < 1 || args.rating > 5) {
      throw new Error("Rating must be between 1 and 5.");
    }

    const user = await requireAuth(ctx);
    const now = Date.now();

    const article = await ctx.db.get(args.articleId);
    if (!article) throw new Error("Article not found.");

    let existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    const currentRatingCount = article.ratingCount ?? 0;
    const currentAvgRating = article.avgRating ?? 0;

    if (!existing) {
      // Auto-click
      const engagementLevel = calculateEngagementLevel({
        clicked: true,
        rating: args.rating,
      });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );
      await ctx.db.insert("userArticleInteractions", {
        userId: user._id,
        articleId: args.articleId,
        clicked: true,
        clickedAt: now,
        rating: args.rating,
        engagementLevel,
        readingTimeCredit,
        createdAt: now,
        updatedAt: now,
      });

      const newRatingCount = currentRatingCount + 1;
      const newAvgRating =
        (currentAvgRating * currentRatingCount + args.rating) / newRatingCount;

      await ctx.db.patch(args.articleId, {
        viewCount: (article.viewCount ?? 0) + 1,
        ratingCount: newRatingCount,
        avgRating: newAvgRating,
      });

      // LP-04: Auto-complete learning path steps on full engagement
      await autoCompleteLearningPathSteps(ctx, user._id, args.articleId, engagementLevel);
    } else {
      const wasClicked = existing.clicked;
      const hadRating = (existing.rating ?? 0) > 0;

      const engagementLevel = calculateEngagementLevel({
        clicked: true,
        liked: existing.liked,
        rating: args.rating,
        reactions: existing.reactions,
      });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );

      await ctx.db.patch(existing._id, {
        rating: args.rating,
        clicked: true,
        clickedAt: existing.clickedAt ?? now,
        engagementLevel,
        readingTimeCredit,
        updatedAt: now,
      });

      let newRatingCount: number;
      let newAvgRating: number;

      if (hadRating) {
        // Updating existing rating: adjust average
        newRatingCount = currentRatingCount;
        newAvgRating =
          currentRatingCount > 0
            ? (currentAvgRating * currentRatingCount -
                existing.rating! +
                args.rating) /
              currentRatingCount
            : args.rating;
      } else {
        // New rating
        newRatingCount = currentRatingCount + 1;
        newAvgRating =
          (currentAvgRating * currentRatingCount + args.rating) /
          newRatingCount;
      }

      const patches: Record<string, number> = {
        ratingCount: newRatingCount,
        avgRating: newAvgRating,
      };
      if (!wasClicked) {
        patches.viewCount = (article.viewCount ?? 0) + 1;
      }
      await ctx.db.patch(args.articleId, patches);

      // LP-04: Auto-complete learning path steps on full engagement
      await autoCompleteLearningPathSteps(ctx, user._id, args.articleId, engagementLevel);
    }

    // Trigger badge check and streak update
    await ctx.scheduler.runAfter(0, internal.gamification.internalCheckAndAwardBadges, { userId: user._id });
    await ctx.scheduler.runAfter(0, internal.gamification.internalUpdateStreak, { userId: user._id });
  },
});

export const toggleReaction = mutation({
  args: {
    articleId: v.id("articles"),
    reaction: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const now = Date.now();

    const article = await ctx.db.get(args.articleId);
    if (!article) throw new Error("Article not found.");

    let existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    if (!existing) {
      // Auto-click
      const reactions = [args.reaction];
      const engagementLevel = calculateEngagementLevel({
        clicked: true,
        reactions,
      });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );
      await ctx.db.insert("userArticleInteractions", {
        userId: user._id,
        articleId: args.articleId,
        clicked: true,
        clickedAt: now,
        reactions,
        engagementLevel,
        readingTimeCredit,
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.patch(args.articleId, {
        viewCount: (article.viewCount ?? 0) + 1,
      });
    } else {
      const wasClicked = existing.clicked;
      const currentReactions = existing.reactions ?? [];
      let newReactions: string[];

      if (currentReactions.includes(args.reaction)) {
        newReactions = currentReactions.filter((r) => r !== args.reaction);
      } else {
        newReactions = [...currentReactions, args.reaction];
      }

      const engagementLevel = calculateEngagementLevel({
        clicked: true,
        liked: existing.liked,
        rating: existing.rating,
        reactions: newReactions,
      });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );

      await ctx.db.patch(existing._id, {
        reactions: newReactions,
        clicked: true,
        clickedAt: existing.clickedAt ?? now,
        engagementLevel,
        readingTimeCredit,
        updatedAt: now,
      });

      if (!wasClicked) {
        await ctx.db.patch(args.articleId, {
          viewCount: (article.viewCount ?? 0) + 1,
        });
      }
    }

    // Trigger badge check and streak update
    await ctx.scheduler.runAfter(0, internal.gamification.internalCheckAndAwardBadges, { userId: user._id });
    await ctx.scheduler.runAfter(0, internal.gamification.internalUpdateStreak, { userId: user._id });
  },
});

export const recordShare = mutation({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const now = Date.now();

    const article = await ctx.db.get(args.articleId);
    if (!article) throw new Error("Article not found.");

    let existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    if (!existing) {
      // Auto-click
      const engagementLevel = calculateEngagementLevel({ clicked: true });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );
      await ctx.db.insert("userArticleInteractions", {
        userId: user._id,
        articleId: args.articleId,
        clicked: true,
        clickedAt: now,
        shared: true,
        engagementLevel,
        readingTimeCredit,
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.patch(args.articleId, {
        viewCount: (article.viewCount ?? 0) + 1,
        shareCount: (article.shareCount ?? 0) + 1,
      });
    } else if (!existing.shared) {
      const wasClicked = existing.clicked;
      await ctx.db.patch(existing._id, {
        shared: true,
        clicked: true,
        clickedAt: existing.clickedAt ?? now,
        updatedAt: now,
      });

      const patches: Record<string, number> = {
        shareCount: (article.shareCount ?? 0) + 1,
      };
      if (!wasClicked) {
        patches.viewCount = (article.viewCount ?? 0) + 1;
      }
      await ctx.db.patch(args.articleId, patches);
    }
    // If already shared, no-op

    // Trigger badge check and streak update
    await ctx.scheduler.runAfter(0, internal.gamification.internalCheckAndAwardBadges, { userId: user._id });
    await ctx.scheduler.runAfter(0, internal.gamification.internalUpdateStreak, { userId: user._id });
  },
});

// ── Mark as Read ────────────────────────────────────────────────────────────

export const toggleMarkAsRead = mutation({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const now = Date.now();

    const existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    if (!existing) {
      // Create new interaction with markedAsRead = true
      const article = await ctx.db.get(args.articleId);
      if (!article) throw new Error("Article not found.");
      const engagementLevel = "clicked";
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );
      await ctx.db.insert("userArticleInteractions", {
        userId: user._id,
        articleId: args.articleId,
        clicked: true,
        clickedAt: now,
        markedAsRead: true,
        engagementLevel,
        readingTimeCredit,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await ctx.db.patch(existing._id, {
        markedAsRead: !existing.markedAsRead,
        updatedAt: now,
      });
    }

    // Trigger badge check and streak update
    await ctx.scheduler.runAfter(0, internal.gamification.internalCheckAndAwardBadges, { userId: user._id });
    await ctx.scheduler.runAfter(0, internal.gamification.internalUpdateStreak, { userId: user._id });
  },
});

// ── Text Feedback ───────────────────────────────────────────────────────────

export const setTextFeedback = mutation({
  args: {
    articleId: v.id("articles"),
    textFeedback: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    if (!existing) {
      throw new Error("You must interact with the article before leaving feedback.");
    }

    await ctx.db.patch(existing._id, {
      textFeedback: args.textFeedback,
      updatedAt: Date.now(),
    });
  },
});

// ── Rate and Complete Learning Path Item (atomic) ────────────────────────────

export const rateAndCompleteLearningPathItem = mutation({
  args: {
    articleId: v.id("articles"),
    itemId: v.id("learningPathItems"),
    rating: v.number(),
    liked: v.boolean(),
    textFeedback: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.rating < 1 || args.rating > 5) {
      throw new Error("Rating must be between 1 and 5.");
    }

    const user = await requireAuth(ctx);
    const now = Date.now();

    const article = await ctx.db.get(args.articleId);
    if (!article) throw new Error("Article not found.");

    const item = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Learning path item not found.");

    // ── 1. Upsert interaction with rating + like + optional feedback ──

    let existing = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user_and_article", (q) =>
        q.eq("userId", user._id).eq("articleId", args.articleId)
      )
      .first();

    const currentRatingCount = article.ratingCount ?? 0;
    const currentAvgRating = article.avgRating ?? 0;

    if (!existing) {
      const engagementLevel = calculateEngagementLevel({
        clicked: true,
        liked: args.liked,
        rating: args.rating,
      });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );
      await ctx.db.insert("userArticleInteractions", {
        userId: user._id,
        articleId: args.articleId,
        clicked: true,
        clickedAt: now,
        liked: args.liked,
        rating: args.rating,
        textFeedback: args.textFeedback,
        engagementLevel,
        readingTimeCredit,
        createdAt: now,
        updatedAt: now,
      });

      const newRatingCount = currentRatingCount + 1;
      const newAvgRating =
        (currentAvgRating * currentRatingCount + args.rating) / newRatingCount;

      const articlePatches: Record<string, number> = {
        viewCount: (article.viewCount ?? 0) + 1,
        ratingCount: newRatingCount,
        avgRating: newAvgRating,
      };
      if (args.liked) {
        articlePatches.likeCount = (article.likeCount ?? 0) + 1;
      }
      await ctx.db.patch(args.articleId, articlePatches);
    } else {
      const wasClicked = existing.clicked;
      const hadRating = (existing.rating ?? 0) > 0;
      const wasLiked = existing.liked === true;

      const engagementLevel = calculateEngagementLevel({
        clicked: true,
        liked: args.liked,
        rating: args.rating,
        reactions: existing.reactions,
      });
      const readingTimeCredit = calculateReadingTimeCredit(
        engagementLevel,
        article.estimatedReadTime
      );

      const interactionPatch: Record<string, any> = {
        rating: args.rating,
        liked: args.liked,
        clicked: true,
        clickedAt: existing.clickedAt ?? now,
        engagementLevel,
        readingTimeCredit,
        updatedAt: now,
      };
      if (args.textFeedback !== undefined) {
        interactionPatch.textFeedback = args.textFeedback;
      }
      await ctx.db.patch(existing._id, interactionPatch);

      // Update article rating stats
      let newRatingCount: number;
      let newAvgRating: number;
      if (hadRating) {
        newRatingCount = currentRatingCount;
        newAvgRating =
          currentRatingCount > 0
            ? (currentAvgRating * currentRatingCount -
                existing.rating! +
                args.rating) /
              currentRatingCount
            : args.rating;
      } else {
        newRatingCount = currentRatingCount + 1;
        newAvgRating =
          (currentAvgRating * currentRatingCount + args.rating) /
          newRatingCount;
      }

      const articlePatches: Record<string, number> = {
        ratingCount: newRatingCount,
        avgRating: newAvgRating,
      };
      if (!wasClicked) {
        articlePatches.viewCount = (article.viewCount ?? 0) + 1;
      }
      // Handle like delta
      if (args.liked && !wasLiked) {
        articlePatches.likeCount = (article.likeCount ?? 0) + 1;
      } else if (!args.liked && wasLiked) {
        articlePatches.likeCount = Math.max(0, (article.likeCount ?? 0) - 1);
      }
      await ctx.db.patch(args.articleId, articlePatches);
    }

    // ── 2. Mark learning path item as completed ──

    // F-02: Get path version for tracking
    const path_for_version = await ctx.db.get(item.pathId);
    const currentVersion = (path_for_version as any)?.version ?? 1;

    const existingProgress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_item", (q) =>
        q.eq("userId", user._id).eq("itemId", args.itemId)
      )
      .first();

    if (existingProgress) {
      await ctx.db.patch(existingProgress._id, {
        status: "completed",
        completedAt: now,
        completedOnVersion: currentVersion,
      });
    } else {
      await ctx.db.insert("userLearningPathProgress", {
        userId: user._id,
        pathId: item.pathId,
        itemId: args.itemId,
        status: "completed",
        startedAt: now,
        completedAt: now,
        completedOnVersion: currentVersion,
      });
    }

    // Check if all items in the path are now completed
    const allItems = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", item.pathId))
      .collect();

    const allProgress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_path", (q) =>
        q.eq("userId", user._id).eq("pathId", item.pathId)
      )
      .collect();

    const uniqueCompleted = new Set(
      allProgress
        .filter((p) => p.status === "completed")
        .map((p) => p.itemId.toString())
    );
    uniqueCompleted.add(args.itemId.toString());

    if (uniqueCompleted.size >= allItems.length && allItems.length > 0) {
      const path = await ctx.db.get(item.pathId);
      if (path) {
        await ctx.db.patch(item.pathId, {
          completionCount: (path.completionCount ?? 0) + 1,
        });
      }
    }

    // ── 3. Trigger badge/streak checks ──
    await ctx.scheduler.runAfter(0, internal.gamification.internalCheckAndAwardBadges, { userId: user._id });
    await ctx.scheduler.runAfter(0, internal.gamification.internalUpdateStreak, { userId: user._id });
  },
});

export const getArticleFeedback = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    await requireContentCreator(ctx);

    const interactions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_article", (q) => q.eq("articleId", args.articleId))
      .collect();

    const feedbackEntries = interactions.filter(
      (i) => i.textFeedback && i.textFeedback.trim().length > 0
    );

    const enriched = await Promise.all(
      feedbackEntries.map(async (i) => {
        const user = await ctx.db.get(i.userId);
        return {
          userId: i.userId,
          userName: user?.name ?? user?.email ?? "Unknown",
          textFeedback: i.textFeedback!,
          rating: i.rating,
          createdAt: i.updatedAt,
        };
      })
    );

    return enriched.sort((a, b) => b.createdAt - a.createdAt);
  },
});
