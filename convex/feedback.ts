import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth, requireAdmin } from "./authHelpers";

// ── Submit Feedback ──────────────────────────────────────────────────────────

export const submit = mutation({
  args: {
    category: v.union(
      v.literal("bug"),
      v.literal("suggestion"),
      v.literal("question")
    ),
    description: v.string(),
    page: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    return await ctx.db.insert("feedbackItems", {
      userId: user._id,
      category: args.category,
      description: args.description,
      page: args.page,
      status: "new",
      createdAt: Date.now(),
    });
  },
});

// ── List Feedback (Admin) ────────────────────────────────────────────────────

export const list = query({
  args: {
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    let items;
    if (args.status) {
      items = await ctx.db
        .query("feedbackItems")
        .withIndex("by_status", (q) => q.eq("status", args.status as "new" | "reviewed" | "resolved"))
        .order("desc")
        .collect();
    } else {
      items = await ctx.db
        .query("feedbackItems")
        .order("desc")
        .collect();
    }

    const enriched = await Promise.all(
      items.map(async (item) => {
        const user = await ctx.db.get(item.userId);
        return {
          ...item,
          userName: user?.name ?? user?.email ?? "Unknown",
        };
      })
    );

    return enriched;
  },
});

// ── Update Feedback Status (Admin) ───────────────────────────────────────────

export const updateStatus = mutation({
  args: {
    id: v.id("feedbackItems"),
    status: v.union(
      v.literal("new"),
      v.literal("reviewed"),
      v.literal("resolved")
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.id, { status: args.status });
  },
});
