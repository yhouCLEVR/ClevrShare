import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Id, Doc } from "./_generated/dataModel";
import { QueryCtx, MutationCtx } from "./_generated/server";
import { requireAuth, requireManager } from "./authHelpers";

async function getResourceTitle(
  ctx: QueryCtx | MutationCtx,
  resourceType: string,
  resourceId: string
): Promise<string> {
  if (resourceType === "article") {
    const article = await ctx.db.get(resourceId as Id<"articles">) as Doc<"articles"> | null;
    return article?.title ?? "Unknown article";
  } else {
    const path = await ctx.db.get(resourceId as Id<"learningPaths">) as Doc<"learningPaths"> | null;
    return path?.name ?? "Unknown learning path";
  }
}

// Helper to get article templateType for a resource
async function getResourceTemplateType(
  ctx: QueryCtx | MutationCtx,
  resourceType: string,
  resourceId: string
): Promise<string | null> {
  if (resourceType === "article") {
    const article = await ctx.db.get(resourceId as Id<"articles">) as Doc<"articles"> | null;
    return article?.templateType ?? null;
  }
  return null;
}

export const create = mutation({
  args: {
    assignedTo: v.id("users"),
    resourceType: v.union(v.literal("article"), v.literal("learningPath")),
    resourceId: v.string(),
    dueDate: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const manager = await requireManager(ctx);

    // Verify the assignee is in the manager's team
    if (!manager.teamId) {
      throw new Error("You are not assigned to a team.");
    }

    const assignee = await ctx.db.get(args.assignedTo);
    if (!assignee) {
      throw new Error("User not found.");
    }
    if (assignee.teamId !== manager.teamId) {
      throw new Error("You can only assign resources to members of your team.");
    }

    // Verify the resource exists
    if (args.resourceType === "article") {
      const article = await ctx.db.get(args.resourceId as Id<"articles">) as Doc<"articles"> | null;
      if (!article) throw new Error("Article not found.");
    } else {
      const path = await ctx.db.get(args.resourceId as Id<"learningPaths">) as Doc<"learningPaths"> | null;
      if (!path) throw new Error("Learning path not found.");
    }

    const now = Date.now();
    const assignmentId = await ctx.db.insert("assignments", {
      assignedBy: manager._id,
      assignedTo: args.assignedTo,
      resourceType: args.resourceType,
      resourceId: args.resourceId,
      dueDate: args.dueDate,
      notes: args.notes,
      status: "assigned",
      createdAt: now,
      updatedAt: now,
    });

    const resourceTitle = await getResourceTitle(ctx, args.resourceType, args.resourceId);

    // Create notification for assignee
    await ctx.db.insert("notifications", {
      userId: args.assignedTo,
      type: "assignment_new",
      title: "New Assignment",
      message: `${manager.name ?? "Your manager"} assigned you: ${resourceTitle}`,
      linkTo: "/my-tasks",
      relatedId: assignmentId,
      isRead: false,
      createdAt: now,
    });

    return assignmentId;
  },
});

export const list = query({
  args: {
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const manager = await requireManager(ctx);

    let assignments = await ctx.db
      .query("assignments")
      .withIndex("by_assigned_by", (q) => q.eq("assignedBy", manager._id))
      .collect();

    if (args.status) {
      assignments = assignments.filter((a) => a.status === args.status);
    }

    // Enrich with assignee name, resource title, and markedAsRead status
    const enriched = await Promise.all(
      assignments.map(async (a) => {
        const assignee = await ctx.db.get(a.assignedTo);
        const resourceTitle = await getResourceTitle(ctx, a.resourceType, a.resourceId);

        // Check if article is marked as read by the assignee
        let markedAsRead = false;
        if (a.resourceType === "article") {
          const interaction = await ctx.db
            .query("userArticleInteractions")
            .withIndex("by_user_and_article", (q) =>
              q.eq("userId", a.assignedTo).eq("articleId", a.resourceId as Id<"articles">)
            )
            .first();
          markedAsRead = interaction?.markedAsRead === true;
        }

        return {
          ...a,
          assigneeName: assignee?.name ?? assignee?.email ?? "Unknown",
          resourceTitle,
          markedAsRead,
        };
      })
    );

    return enriched.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const getByUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const assignments = await ctx.db
      .query("assignments")
      .withIndex("by_assigned_to", (q) => q.eq("assignedTo", user._id))
      .collect();

    const enriched = await Promise.all(
      assignments.map(async (a) => {
        const assigner = await ctx.db.get(a.assignedBy);
        const resourceTitle = await getResourceTitle(ctx, a.resourceType, a.resourceId);
        const templateType = await getResourceTemplateType(ctx, a.resourceType, a.resourceId);

        // F-06: Get engagement info for the assignee
        let engagementLevel: string | null = null;
        let lpCompleted = false;

        if (a.resourceType === "article") {
          const interaction = await ctx.db
            .query("userArticleInteractions")
            .withIndex("by_user_and_article", (q) =>
              q.eq("userId", user._id).eq("articleId", a.resourceId as Id<"articles">)
            )
            .first();
          engagementLevel = interaction?.engagementLevel ?? "none";
        } else {
          // Check learning path completion
          const items = await ctx.db
            .query("learningPathItems")
            .withIndex("by_path", (q) => q.eq("pathId", a.resourceId as Id<"learningPaths">))
            .collect();

          const progress = await ctx.db
            .query("userLearningPathProgress")
            .withIndex("by_user_and_path", (q) =>
              q.eq("userId", user._id).eq("pathId", a.resourceId as Id<"learningPaths">)
            )
            .collect();

          const completedCount = progress.filter((p) => p.status === "completed").length;
          lpCompleted = items.length > 0 && completedCount >= items.length;
        }

        return {
          ...a,
          assignerName: assigner?.name ?? assigner?.email ?? "Unknown",
          resourceTitle,
          templateType,
          engagementLevel,
          lpCompleted,
        };
      })
    );

    return enriched.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("assignments"),
    newStatus: v.union(
      v.literal("assigned"),
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("ignored")
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const assignment = await ctx.db.get(args.id);
    if (!assignment) throw new Error("Assignment not found.");

    // Only the assignee can update status
    if (assignment.assignedTo !== user._id) {
      throw new Error("You can only update your own assignments.");
    }

    // B-04: Allow in_progress -> assigned (revert start)
    // F-05: Allow transitions to/from ignored
    // Validate transitions
    const validTransitions: Record<string, string[]> = {
      assigned: ["in_progress", "completed", "ignored"],
      in_progress: ["completed", "assigned", "ignored"],
      overdue: ["completed", "in_progress", "ignored"],
      ignored: ["assigned"],
    };

    const allowed = validTransitions[assignment.status];
    if (!allowed || !allowed.includes(args.newStatus)) {
      throw new Error(
        `Invalid status transition: "${assignment.status}" -> "${args.newStatus}".`
      );
    }

    // F-06: Validate actual engagement before completing
    if (args.newStatus === "completed") {
      if (assignment.resourceType === "article") {
        const interaction = await ctx.db
          .query("userArticleInteractions")
          .withIndex("by_user_and_article", (q) =>
            q.eq("userId", user._id).eq("articleId", assignment.resourceId as Id<"articles">)
          )
          .first();

        const level = interaction?.engagementLevel ?? "none";
        if (level === "none") {
          throw new Error(
            "You must engage with the article before completing this task. Open and read the article first."
          );
        }
      } else if (assignment.resourceType === "learningPath") {
        const items = await ctx.db
          .query("learningPathItems")
          .withIndex("by_path", (q) =>
            q.eq("pathId", assignment.resourceId as Id<"learningPaths">)
          )
          .collect();

        const progress = await ctx.db
          .query("userLearningPathProgress")
          .withIndex("by_user_and_path", (q) =>
            q.eq("userId", user._id).eq("pathId", assignment.resourceId as Id<"learningPaths">)
          )
          .collect();

        const completedCount = progress.filter((p) => p.status === "completed").length;
        if (items.length > 0 && completedCount < items.length) {
          throw new Error(
            `You must complete all items in the learning path before completing this task. (${completedCount}/${items.length} done)`
          );
        }
      }
    }

    const now = Date.now();
    const patch: Record<string, unknown> = {
      status: args.newStatus,
      updatedAt: now,
    };
    if (args.newStatus === "completed") {
      patch.completedAt = now;
    }
    // Clear snoozedUntil when changing status (no longer snoozed)
    if (assignment.snoozedUntil) {
      patch.snoozedUntil = undefined;
    }

    await ctx.db.patch(args.id, patch);

    // Notify manager on completion
    if (args.newStatus === "completed") {
      const resourceTitle = await getResourceTitle(
        ctx,
        assignment.resourceType,
        assignment.resourceId
      );

      await ctx.db.insert("notifications", {
        userId: assignment.assignedBy,
        type: "assignment_completed",
        title: "Assignment Completed",
        message: `${user.name ?? "A team member"} completed: ${resourceTitle}`,
        linkTo: "/manager/assignments",
        relatedId: args.id,
        isRead: false,
        createdAt: now,
      });
    }
  },
});

// F-05: Snooze an assignment for a duration
export const snooze = mutation({
  args: {
    id: v.id("assignments"),
    snoozeDurationMs: v.number(), // duration in milliseconds
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const assignment = await ctx.db.get(args.id);
    if (!assignment) throw new Error("Assignment not found.");

    if (assignment.assignedTo !== user._id) {
      throw new Error("You can only snooze your own assignments.");
    }

    // Can only snooze active (non-completed, non-ignored) tasks
    if (assignment.status === "completed" || assignment.status === "ignored") {
      throw new Error("Cannot snooze a completed or ignored task.");
    }

    const now = Date.now();
    await ctx.db.patch(args.id, {
      snoozedUntil: now + args.snoozeDurationMs,
      updatedAt: now,
    });
  },
});

// F-05: Unsnooze - clear snoozedUntil
export const unsnooze = mutation({
  args: {
    id: v.id("assignments"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const assignment = await ctx.db.get(args.id);
    if (!assignment) throw new Error("Assignment not found.");

    if (assignment.assignedTo !== user._id) {
      throw new Error("You can only unsnooze your own assignments.");
    }

    await ctx.db.patch(args.id, {
      snoozedUntil: undefined,
      updatedAt: Date.now(),
    });
  },
});

// F-04: Get completion percentage for a specific user on a learning path
export const getUserLpCompletion = query({
  args: {
    userId: v.id("users"),
    pathId: v.id("learningPaths"),
  },
  handler: async (ctx, args) => {
    await requireManager(ctx);

    const items = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    if (items.length === 0) {
      return { completionPercent: 0, completedItems: 0, totalItems: 0 };
    }

    const progress = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_user_and_path", (q) =>
        q.eq("userId", args.userId).eq("pathId", args.pathId)
      )
      .collect();

    const completedItems = progress.filter((p) => p.status === "completed").length;
    const completionPercent = Math.round((completedItems / items.length) * 100);

    return { completionPercent, completedItems, totalItems: items.length };
  },
});

// B-09: List browsable articles for assignment picker
export const listAssignableArticles = query({
  args: {
    domainId: v.optional(v.id("domains")),
    searchText: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireManager(ctx);

    let articles: Doc<"articles">[];

    // If search text provided, use search index
    if (args.searchText && args.searchText.length >= 2) {
      articles = await ctx.db
        .query("articles")
        .withSearchIndex("search_articles", (q) => {
          let search = q.search("title", args.searchText!);
          search = search.eq("status", "published");
          if (args.domainId) search = search.eq("domainId", args.domainId);
          return search;
        })
        .take(30);
    } else if (args.domainId) {
      articles = await ctx.db
        .query("articles")
        .withIndex("by_domain_and_status", (q) =>
          q.eq("domainId", args.domainId!).eq("status", "published")
        )
        .order("desc")
        .take(30);
    } else {
      articles = await ctx.db
        .query("articles")
        .withIndex("by_status", (q) => q.eq("status", "published"))
        .order("desc")
        .take(30);
    }

    const enriched = await Promise.all(
      articles.map(async (a) => {
        const domain = await ctx.db.get(a.domainId);
        return {
          _id: a._id,
          title: a.title,
          domainId: a.domainId,
          domainName: domain?.name ?? "Unknown",
          difficulty: a.difficulty,
          templateType: a.templateType,
          estimatedReadTime: a.estimatedReadTime,
        };
      })
    );

    return enriched;
  },
});

// B-09: List browsable learning paths for assignment picker
export const listAssignableLearningPaths = query({
  args: {
    domainId: v.optional(v.id("domains")),
    searchText: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireManager(ctx);

    let paths: Doc<"learningPaths">[];

    if (args.domainId) {
      paths = await ctx.db
        .query("learningPaths")
        .withIndex("by_domain", (q) => q.eq("domainId", args.domainId!))
        .order("desc")
        .collect();
      // Filter to active only
      paths = paths.filter((p) => p.status === "active");
    } else {
      paths = await ctx.db
        .query("learningPaths")
        .withIndex("by_status", (q) => q.eq("status", "active"))
        .order("desc")
        .take(30);
    }

    // Apply text filter if provided
    if (args.searchText && args.searchText.length >= 2) {
      const lower = args.searchText.toLowerCase();
      paths = paths.filter((p) => p.name.toLowerCase().includes(lower));
    }

    const enriched = await Promise.all(
      paths.map(async (p) => {
        const domain = await ctx.db.get(p.domainId);
        const items = await ctx.db
          .query("learningPathItems")
          .withIndex("by_path", (q) => q.eq("pathId", p._id))
          .collect();
        return {
          _id: p._id,
          name: p.name,
          domainId: p.domainId,
          domainName: domain?.name ?? "Unknown",
          estimatedDuration: p.estimatedDuration,
          itemCount: items.length,
        };
      })
    );

    return enriched;
  },
});

export const getCompletionDashboard = query({
  args: {},
  handler: async (ctx) => {
    const manager = await requireManager(ctx);

    const assignments = await ctx.db
      .query("assignments")
      .withIndex("by_assigned_by", (q) => q.eq("assignedBy", manager._id))
      .collect();

    const total = assignments.length;
    const completed = assignments.filter((a) => a.status === "completed").length;
    const overdue = assignments.filter((a) => a.status === "overdue").length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Per-employee breakdown
    const employeeMap = new Map<
      string,
      { total: number; completed: number; name: string }
    >();

    for (const a of assignments) {
      const key = a.assignedTo.toString();
      if (!employeeMap.has(key)) {
        const user = await ctx.db.get(a.assignedTo);
        employeeMap.set(key, {
          total: 0,
          completed: 0,
          name: user?.name ?? user?.email ?? "Unknown",
        });
      }
      const entry = employeeMap.get(key)!;
      entry.total++;
      if (a.status === "completed") entry.completed++;
    }

    const perEmployee = Array.from(employeeMap.values());

    return {
      total,
      completed,
      overdue,
      completionRate,
      perEmployee,
    };
  },
});

export const checkOverdue = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // Check assigned assignments
    const assigned = await ctx.db
      .query("assignments")
      .withIndex("by_status", (q) => q.eq("status", "assigned"))
      .collect();

    const inProgress = await ctx.db
      .query("assignments")
      .withIndex("by_status", (q) => q.eq("status", "in_progress"))
      .collect();

    const toCheck = [...assigned, ...inProgress];

    for (const a of toCheck) {
      if (a.dueDate && a.dueDate < now) {
        await ctx.db.patch(a._id, {
          status: "overdue",
          updatedAt: now,
        });
      }
    }

    // F-05: Unsnooze expired snoozes - clear snoozedUntil for tasks whose snooze has expired
    // (They remain in their current status but become visible again)
    const allStatuses = ["assigned", "in_progress", "overdue"] as const;
    for (const status of allStatuses) {
      const tasks = await ctx.db
        .query("assignments")
        .withIndex("by_status", (q) => q.eq("status", status))
        .collect();

      for (const a of tasks) {
        if (a.snoozedUntil && a.snoozedUntil <= now) {
          await ctx.db.patch(a._id, {
            snoozedUntil: undefined,
            updatedAt: now,
          });
        }
      }
    }
  },
});
