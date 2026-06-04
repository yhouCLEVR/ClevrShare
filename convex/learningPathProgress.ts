import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Id, Doc } from "./_generated/dataModel";
import { requireAuth } from "./authHelpers";

export const getProgress = query({
  args: { pathId: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const progress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_path", (q) =>
        q.eq("userId", user._id).eq("pathId", args.pathId)
      )
      .collect();

    return progress;
  },
});

export const getUserPathSummary = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const allProgress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    // Group by pathId
    const pathMap = new Map<
      string,
      { total: number; completed: number; inProgress: number }
    >();
    for (const record of allProgress) {
      const pathId = record.pathId;
      const existing = pathMap.get(pathId) ?? {
        total: 0,
        completed: 0,
        inProgress: 0,
      };
      existing.total++;
      if (record.status === "completed") existing.completed++;
      if (record.status === "in_progress") existing.inProgress++;
      pathMap.set(pathId, existing);
    }

    // Enrich with path details
    const summaries = await Promise.all(
      Array.from(pathMap.entries()).map(async ([pathId, stats]) => {
        const path = await ctx.db.get(pathId as Id<"learningPaths">) as Doc<"learningPaths"> | null;
        if (!path) return null;

        const items = await ctx.db
          .query("learningPathItems")
          .withIndex("by_path", (q) => q.eq("pathId", path._id))
          .collect();

        const totalItems = items.length;
        const completionPercent =
          totalItems > 0
            ? Math.round((stats.completed / totalItems) * 100)
            : 0;

        const domain = await ctx.db.get(path.domainId) as Doc<"domains"> | null;

        return {
          pathId: path._id,
          pathName: path.name,
          domainName: domain?.name ?? "Unknown",
          domainColor: domain?.color ?? undefined,
          totalItems,
          completedItems: stats.completed,
          inProgressItems: stats.inProgress,
          completionPercent,
        };
      })
    );

    return summaries.filter(
      (s): s is NonNullable<typeof s> => s !== null
    );
  },
});

export const markItemStarted = mutation({
  args: { itemId: v.id("learningPathItems") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const item = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Learning path item not found.");

    // Check if progress record exists
    const existing = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_item", (q) =>
        q.eq("userId", user._id).eq("itemId", args.itemId)
      )
      .first();

    if (existing) {
      // Only update if not already completed
      if (existing.status !== "completed") {
        await ctx.db.patch(existing._id, {
          status: "in_progress",
          startedAt: existing.startedAt ?? Date.now(),
        });
      }
    } else {
      await ctx.db.insert("userLearningPathProgress", {
        userId: user._id,
        pathId: item.pathId,
        itemId: args.itemId,
        status: "in_progress",
        startedAt: Date.now(),
      });
    }
  },
});

export const markItemCompleted = mutation({
  args: { itemId: v.id("learningPathItems") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const item = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Learning path item not found.");

    // F-02: Get path version for tracking
    const path = await ctx.db.get(item.pathId);
    const currentVersion = path?.version ?? 1;

    // Check if progress record exists
    const existing = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_item", (q) =>
        q.eq("userId", user._id).eq("itemId", args.itemId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: "completed",
        completedAt: Date.now(),
        completedOnVersion: currentVersion,
      });
    } else {
      await ctx.db.insert("userLearningPathProgress", {
        userId: user._id,
        pathId: item.pathId,
        itemId: args.itemId,
        status: "completed",
        startedAt: Date.now(),
        completedAt: Date.now(),
        completedOnVersion: currentVersion,
      });
    }

    // Check if all items in the path are completed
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

    // Deduplicate: the item we just completed might be double counted
    const uniqueCompleted = new Set(
      allProgress
        .filter((p) => p.status === "completed")
        .map((p) => p.itemId.toString())
    );
    uniqueCompleted.add(args.itemId.toString());

    if (uniqueCompleted.size >= allItems.length && allItems.length > 0) {
      // All items completed - increment completionCount
      if (path) {
        await ctx.db.patch(item.pathId, {
          completionCount: (path.completionCount ?? 0) + 1,
        });
      }
    }
  },
});

// LP-03: Ability to unmark/unread a step
export const markItemIncomplete = mutation({
  args: { itemId: v.id("learningPathItems") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const item = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Learning path item not found.");

    const existing = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_item", (q) =>
        q.eq("userId", user._id).eq("itemId", args.itemId)
      )
      .first();

    if (!existing) return; // nothing to unmark

    // Check if the user had completed the entire path before this unmark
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

    const wasFullyCompleted =
      allProgress.filter((p) => p.status === "completed").length >=
        allItems.length && allItems.length > 0;

    // Revert to not_started
    await ctx.db.patch(existing._id, {
      status: "not_started",
      completedAt: undefined,
    });

    // If the path was fully completed, decrement completionCount
    if (wasFullyCompleted) {
      const path = await ctx.db.get(item.pathId);
      if (path && (path.completionCount ?? 0) > 0) {
        await ctx.db.patch(item.pathId, {
          completionCount: (path.completionCount ?? 0) - 1,
        });
      }
    }
  },
});

// LP-04: Mark step complete by articleId (for unifying with article engagement)
export const markItemCompletedByArticle = mutation({
  args: {
    articleId: v.id("articles"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    // Find all learning path items that reference this article
    const items = await ctx.db
      .query("learningPathItems")
      .withIndex("by_article", (q) => q.eq("articleId", args.articleId))
      .collect();

    for (const item of items) {
      // Check if user has started this path (has any progress for this path)
      const pathProgress = await ctx.db
        .query("userLearningPathProgress")
        .withIndex("by_user_and_path", (q) =>
          q.eq("userId", user._id).eq("pathId", item.pathId)
        )
        .collect();

      // Only auto-complete if user has started the path (has at least 1 progress record)
      if (pathProgress.length === 0) continue;

      const existing = await ctx.db
        .query("userLearningPathProgress")
        .withIndex("by_user_and_item", (q) =>
          q.eq("userId", user._id).eq("itemId", item._id)
        )
        .first();

      if (existing && existing.status === "completed") continue; // already done

      if (existing) {
        await ctx.db.patch(existing._id, {
          status: "completed",
          completedAt: Date.now(),
        });
      } else {
        await ctx.db.insert("userLearningPathProgress", {
          userId: user._id,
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
        .withIndex("by_path", (q) => q.eq("pathId", item.pathId))
        .collect();

      const allProg = await ctx.db
        .query("userLearningPathProgress")
        .withIndex("by_user_and_path", (q) =>
          q.eq("userId", user._id).eq("pathId", item.pathId)
        )
        .collect();

      const uniqueCompleted = new Set(
        allProg
          .filter((p) => p.status === "completed")
          .map((p) => p.itemId.toString())
      );
      uniqueCompleted.add(item._id.toString());

      if (uniqueCompleted.size >= allItems.length && allItems.length > 0) {
        const path = await ctx.db.get(item.pathId);
        if (path) {
          await ctx.db.patch(item.pathId, {
            completionCount: (path.completionCount ?? 0) + 1,
          });
        }
      }
    }
  },
});

export const getCompletionStats = query({
  args: { pathId: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const path = await ctx.db.get(args.pathId);
    if (!path) return null;

    const items = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    const allProgress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    // Count unique users who started
    const usersStarted = new Set(allProgress.map((p) => p.userId.toString()));

    // Count users who completed all items
    const userCompletedItems = new Map<string, number>();
    for (const p of allProgress) {
      if (p.status === "completed") {
        const key = p.userId.toString();
        userCompletedItems.set(key, (userCompletedItems.get(key) ?? 0) + 1);
      }
    }

    let usersCompleted = 0;
    for (const [, count] of userCompletedItems) {
      if (count >= items.length && items.length > 0) {
        usersCompleted++;
      }
    }

    const avgCompletionRate =
      usersStarted.size > 0
        ? Math.round((usersCompleted / usersStarted.size) * 100)
        : 0;

    return {
      totalCompletions: path.completionCount ?? 0,
      usersStarted: usersStarted.size,
      usersCompleted,
      avgCompletionRate,
      totalItems: items.length,
    };
  },
});

// LP-06: Social proof - "X% of [role] have completed this path"
export const getSocialProofForPath = query({
  args: { pathId: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    // Get user's job function IDs
    const userJobFunctionIds = user.jobFunctionIds ?? [];
    if (userJobFunctionIds.length === 0) {
      return { percentage: 0, roleName: null, totalInRole: 0, completedInRole: 0 };
    }

    // Get the first job function name for display
    const jobFunction = await ctx.db.get(userJobFunctionIds[0]);
    const roleName = jobFunction?.name ?? null;

    // Get all users with the same job function
    const allUsers = await ctx.db.query("users").collect();
    const usersInRole = allUsers.filter((u) => {
      const jfIds = u.jobFunctionIds ?? [];
      return jfIds.some((jfId) => userJobFunctionIds.includes(jfId));
    });

    if (usersInRole.length === 0) {
      return { percentage: 0, roleName, totalInRole: 0, completedInRole: 0 };
    }

    // Get items count for this path
    const items = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    if (items.length === 0) {
      return { percentage: 0, roleName, totalInRole: usersInRole.length, completedInRole: 0 };
    }

    // Get all progress for this path
    const allProgress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    // Count completions by user
    const userCompletedCount = new Map<string, number>();
    for (const p of allProgress) {
      if (p.status === "completed") {
        const key = p.userId.toString();
        userCompletedCount.set(key, (userCompletedCount.get(key) ?? 0) + 1);
      }
    }

    // Count role users who completed all items
    const roleUserIds = new Set(usersInRole.map((u) => u._id.toString()));
    let completedInRole = 0;
    for (const [userId, count] of userCompletedCount) {
      if (roleUserIds.has(userId) && count >= items.length) {
        completedInRole++;
      }
    }

    const percentage =
      usersInRole.length > 0
        ? Math.round((completedInRole / usersInRole.length) * 100)
        : 0;

    return { percentage, roleName, totalInRole: usersInRole.length, completedInRole };
  },
});

// LP-06: Social proof - "X% of [role] have read this article"
export const getSocialProofForArticle = query({
  args: { articleId: v.id("articles") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const userJobFunctionIds = user.jobFunctionIds ?? [];
    if (userJobFunctionIds.length === 0) {
      return { percentage: 0, roleName: null, totalInRole: 0, readInRole: 0 };
    }

    const jobFunction = await ctx.db.get(userJobFunctionIds[0]);
    const roleName = jobFunction?.name ?? null;

    const allUsers = await ctx.db.query("users").collect();
    const usersInRole = allUsers.filter((u) => {
      const jfIds = u.jobFunctionIds ?? [];
      return jfIds.some((jfId) => userJobFunctionIds.includes(jfId));
    });

    if (usersInRole.length === 0) {
      return { percentage: 0, roleName, totalInRole: 0, readInRole: 0 };
    }

    // Get all interactions for this article
    const interactions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_article", (q) => q.eq("articleId", args.articleId))
      .collect();

    const roleUserIds = new Set(usersInRole.map((u) => u._id.toString()));
    let readInRole = 0;
    for (const interaction of interactions) {
      if (
        roleUserIds.has(interaction.userId.toString()) &&
        interaction.clicked
      ) {
        readInRole++;
      }
    }

    const percentage =
      usersInRole.length > 0
        ? Math.round((readInRole / usersInRole.length) * 100)
        : 0;

    return { percentage, roleName, totalInRole: usersInRole.length, readInRole };
  },
});

// F-03: Auto-complete 101 steps from prior reading
// Called on first load of LP detail page to sync existing article interactions
export const syncProgressFromReadingHistory = mutation({
  args: { pathId: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const path = await ctx.db.get(args.pathId);
    if (!path) return { synced: 0 };

    const items = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    if (items.length === 0) return { synced: 0 };

    let syncedCount = 0;

    for (const item of items) {
      // Check if progress already exists for this item
      const existingProgress = await ctx.db
        .query("userLearningPathProgress")
        .withIndex("by_user_and_item", (q) =>
          q.eq("userId", user._id).eq("itemId", item._id)
        )
        .first();

      // Only auto-complete if no progress exists for this item
      if (existingProgress) continue;

      // Check the user's interaction with this article
      const interaction = await ctx.db
        .query("userArticleInteractions")
        .withIndex("by_user_and_article", (q) =>
          q.eq("userId", user._id).eq("articleId", item.articleId)
        )
        .first();

      if (!interaction) continue;

      const isFullyRead =
        interaction.markedAsRead === true ||
        interaction.engagementLevel === "full";
      const isPartiallyRead =
        interaction.engagementLevel === "clicked" ||
        interaction.engagementLevel === "partial";

      if (isFullyRead) {
        await ctx.db.insert("userLearningPathProgress", {
          userId: user._id,
          pathId: args.pathId,
          itemId: item._id,
          status: "completed",
          startedAt: interaction.clickedAt ?? Date.now(),
          completedAt: interaction.updatedAt ?? Date.now(),
          autoCompleted: true,
          completedOnVersion: path.version ?? 1,
        });
        syncedCount++;
      } else if (isPartiallyRead) {
        await ctx.db.insert("userLearningPathProgress", {
          userId: user._id,
          pathId: args.pathId,
          itemId: item._id,
          status: "in_progress",
          startedAt: interaction.clickedAt ?? Date.now(),
          autoCompleted: true,
        });
        syncedCount++;
      }
    }

    // If syncing resulted in full completion, update completionCount
    if (syncedCount > 0) {
      const allProgress = await ctx.db
        .query("userLearningPathProgress")
        .withIndex("by_user_and_path", (q) =>
          q.eq("userId", user._id).eq("pathId", args.pathId)
        )
        .collect();

      const uniqueCompleted = new Set(
        allProgress
          .filter((p) => p.status === "completed")
          .map((p) => p.itemId.toString())
      );

      if (uniqueCompleted.size >= items.length && items.length > 0) {
        await ctx.db.patch(args.pathId, {
          completionCount: (path.completionCount ?? 0) + 1,
        });
      }
    }

    return { synced: syncedCount };
  },
});

// F-02: Get user's completion version for a path (used to show "Updated since completion" badge)
export const getUserCompletionInfo = query({
  args: { pathId: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const path = await ctx.db.get(args.pathId);
    if (!path) return null;

    const progress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_path", (q) =>
        q.eq("userId", user._id).eq("pathId", args.pathId)
      )
      .collect();

    if (progress.length === 0) return null;

    const items = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    const completedCount = progress.filter(
      (p) => p.status === "completed"
    ).length;
    const isFullyCompleted =
      completedCount >= items.length && items.length > 0;

    // Find the highest version any item was completed on
    const completedVersions = progress
      .filter((p) => p.completedOnVersion !== undefined)
      .map((p) => p.completedOnVersion!);
    const maxCompletedVersion =
      completedVersions.length > 0 ? Math.max(...completedVersions) : undefined;

    // Find latest completion time
    const completionTimes = progress
      .filter((p) => p.completedAt !== undefined)
      .map((p) => p.completedAt!);
    const latestCompletionAt =
      completionTimes.length > 0 ? Math.max(...completionTimes) : undefined;

    const currentVersion = path.version ?? 1;
    const updatedSinceCompletion =
      isFullyCompleted &&
      maxCompletedVersion !== undefined &&
      maxCompletedVersion < currentVersion;

    return {
      isFullyCompleted,
      completedOnVersion: maxCompletedVersion,
      currentVersion,
      updatedSinceCompletion,
      latestCompletionAt,
    };
  },
});

// F-02: Restart a learning path (reset all progress for current user)
export const restartPath = mutation({
  args: { pathId: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const path = await ctx.db.get(args.pathId);
    if (!path) throw new Error("Learning path not found.");

    // Get all progress records for this user and path
    const progress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_path", (q) =>
        q.eq("userId", user._id).eq("pathId", args.pathId)
      )
      .collect();

    // Check if user had fully completed the path
    const items = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    const completedCount = progress.filter(
      (p) => p.status === "completed"
    ).length;
    const wasFullyCompleted =
      completedCount >= items.length && items.length > 0;

    // Delete all progress records
    for (const record of progress) {
      await ctx.db.delete(record._id);
    }

    // If was fully completed, decrement completionCount
    if (wasFullyCompleted && (path.completionCount ?? 0) > 0) {
      await ctx.db.patch(args.pathId, {
        completionCount: (path.completionCount ?? 0) - 1,
      });
    }
  },
});
