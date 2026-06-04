import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { Doc } from "./_generated/dataModel";
import { requireAuth, requireContentCreator } from "./authHelpers";

// ── Report a Problem ────────────────────────────────────────────────────────

export const report = mutation({
  args: {
    resourceId: v.id("articles"),
    type: v.union(
      v.literal("problem"),
      v.literal("suggestion"),
      v.literal("stale_content"),
      v.literal("broken_link")
    ),
    description: v.string(),
    severity: v.optional(
      v.union(v.literal("low"), v.literal("medium"), v.literal("high"))
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const article = await ctx.db.get(args.resourceId);
    if (!article) throw new Error("Article not found.");

    const now = Date.now();
    const taskId = await ctx.db.insert("resourceTasks", {
      type: args.type,
      resourceId: args.resourceId,
      reportedBy: user._id,
      categoryId: article.domainId,
      description: args.description,
      severity: args.severity,
      status: "reported",
      createdAt: now,
      updatedAt: now,
    });

    return taskId;
  },
});

// ── List Tasks by Category (curator-scoped) ─────────────────────────────────

export const listByCategory = query({
  args: {
    categoryId: v.optional(v.id("domains")),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const isAdmin = (user.roles ?? []).includes("admin");

    let tasks: Doc<"resourceTasks">[];

    if (args.categoryId) {
      tasks = await ctx.db
        .query("resourceTasks")
        .withIndex("by_category", (q) => q.eq("categoryId", args.categoryId))
        .order("desc")
        .collect();
    } else {
      tasks = await ctx.db.query("resourceTasks").order("desc").collect();
    }

    // Filter by curator domain access
    if (!isAdmin) {
      const allowed = user.curatorDomainIds ?? [];
      tasks = tasks.filter(
        (t) => t.categoryId && allowed.includes(t.categoryId)
      );
    }

    // Filter by status
    if (args.status) {
      tasks = tasks.filter((t) => t.status === args.status);
    }

    // Enrich with article title and reporter name
    const enriched = await Promise.all(
      tasks.map(async (task) => {
        const article = await ctx.db.get(task.resourceId);
        const reporter = await ctx.db.get(task.reportedBy);
        return {
          ...task,
          articleTitle: article?.title ?? "Unknown",
          reporterName: reporter?.name ?? "Unknown",
        };
      })
    );

    return enriched;
  },
});

// ── List Tasks for a specific Article ───────────────────────────────────────

export const listByResource = query({
  args: { resourceId: v.id("articles") },
  handler: async (ctx, args) => {
    const tasks = await ctx.db
      .query("resourceTasks")
      .withIndex("by_resource", (q) => q.eq("resourceId", args.resourceId))
      .order("desc")
      .collect();

    const enriched = await Promise.all(
      tasks.map(async (task) => {
        const reporter = await ctx.db.get(task.reportedBy);
        return {
          ...task,
          reporterName: reporter?.name ?? "Unknown",
        };
      })
    );

    return enriched;
  },
});

// ── List Tasks reported by current user ─────────────────────────────────────

export const listForReporter = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const tasks = await ctx.db
      .query("resourceTasks")
      .withIndex("by_reported_by", (q) => q.eq("reportedBy", user._id))
      .order("desc")
      .collect();

    const enriched = await Promise.all(
      tasks.map(async (task) => {
        const article = await ctx.db.get(task.resourceId);
        return {
          ...task,
          articleTitle: article?.title ?? "Unknown",
        };
      })
    );

    return enriched;
  },
});

// ── Update Task Status ──────────────────────────────────────────────────────

const VALID_TASK_TRANSITIONS: Record<string, string[]> = {
  reported: ["in_progress", "closed"],
  in_progress: ["closed", "reported"], // B-08: Allow reverting to reported
};

export const updateStatus = mutation({
  args: {
    id: v.id("resourceTasks"),
    newStatus: v.union(
      v.literal("reported"),
      v.literal("in_progress"),
      v.literal("closed")
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);

    const task = await ctx.db.get(args.id);
    if (!task) throw new Error("Task not found.");

    const allowed = VALID_TASK_TRANSITIONS[task.status];
    if (!allowed || !allowed.includes(args.newStatus)) {
      throw new Error(
        `Invalid status transition: "${task.status}" -> "${args.newStatus}".`
      );
    }

    await ctx.db.patch(args.id, {
      status: args.newStatus,
      // Assign to current user when starting; clear assignment when reverting to reported
      assignedTo: args.newStatus === "in_progress"
        ? user._id
        : args.newStatus === "reported"
          ? undefined
          : task.assignedTo,
      updatedAt: Date.now(),
    });
  },
});

// ── Add Resolution ──────────────────────────────────────────────────────────

export const addResolution = mutation({
  args: {
    id: v.id("resourceTasks"),
    resolution: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);

    const task = await ctx.db.get(args.id);
    if (!task) throw new Error("Task not found.");

    const now = Date.now();
    await ctx.db.patch(args.id, {
      resolution: args.resolution,
      resolvedAt: now,
      status: "closed",
      updatedAt: now,
    });

    // Notify the reporter
    await ctx.scheduler.runAfter(0, internal.notifications.create, {
      userId: task.reportedBy,
      type: "task_resolved",
      title: "Your reported issue has been resolved",
      message: args.resolution,
      linkTo: `/articles/${task.resourceId}`,
      relatedId: task._id,
    });
  },
});

// ── B-07: Check if articles have open high-severity tasks ───────────────────

export const getHighSeverityFlags = query({
  args: {
    articleIds: v.array(v.id("articles")),
  },
  handler: async (ctx, args) => {
    const flagged = new Set<string>();

    for (const articleId of args.articleIds) {
      const tasks = await ctx.db
        .query("resourceTasks")
        .withIndex("by_resource", (q) => q.eq("resourceId", articleId))
        .collect();

      const hasOpenHighSeverity = tasks.some(
        (t) =>
          t.severity === "high" &&
          (t.status === "reported" || t.status === "in_progress")
      );

      if (hasOpenHighSeverity) {
        flagged.add(articleId);
      }
    }

    return Array.from(flagged);
  },
});

// ── Get Stats ───────────────────────────────────────────────────────────────

export const getStats = query({
  args: {
    categoryId: v.optional(v.id("domains")),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const isAdmin = (user.roles ?? []).includes("admin");

    let tasks: Doc<"resourceTasks">[];

    if (args.categoryId) {
      tasks = await ctx.db
        .query("resourceTasks")
        .withIndex("by_category", (q) => q.eq("categoryId", args.categoryId))
        .collect();
    } else {
      tasks = await ctx.db.query("resourceTasks").collect();
    }

    // Scope to curator domains
    if (!isAdmin) {
      const allowed = user.curatorDomainIds ?? [];
      tasks = tasks.filter(
        (t) => t.categoryId && allowed.includes(t.categoryId)
      );
    }

    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

    return {
      reported: tasks.filter((t) => t.status === "reported").length,
      in_progress: tasks.filter((t) => t.status === "in_progress").length,
      closed: tasks.filter((t) => t.status === "closed").length,
      resolvedThisMonth: tasks.filter(
        (t) => t.status === "closed" && t.resolvedAt && t.resolvedAt >= thirtyDaysAgo
      ).length,
    };
  },
});
