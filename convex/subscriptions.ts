import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Id, Doc } from "./_generated/dataModel";
import { requireAuth } from "./authHelpers";

export const subscribe = mutation({
  args: {
    targetType: v.union(v.literal("domain"), v.literal("learningPath")),
    targetId: v.string(),
    channels: v.array(v.union(v.literal("inApp"), v.literal("email"))),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    // Check for existing subscription (upsert)
    const existing = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const match = existing.find(
      (s) => s.targetType === args.targetType && s.targetId === args.targetId
    );

    if (match) {
      // Update channels
      await ctx.db.patch(match._id, {
        channels: args.channels,
      });
      return match._id;
    }

    // Create new subscription
    return await ctx.db.insert("subscriptions", {
      userId: user._id,
      targetType: args.targetType,
      targetId: args.targetId,
      channels: args.channels,
      createdAt: Date.now(),
    });
  },
});

export const unsubscribe = mutation({
  args: {
    targetType: v.union(v.literal("domain"), v.literal("learningPath")),
    targetId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const subscriptions = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const match = subscriptions.find(
      (s) => s.targetType === args.targetType && s.targetId === args.targetId
    );

    if (match) {
      await ctx.db.delete(match._id);
    }
  },
});

export const getUserSubscriptions = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const subscriptions = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    // Enrich with target names
    const enriched = await Promise.all(
      subscriptions.map(async (s) => {
        let targetName = "Unknown";
        if (s.targetType === "domain") {
          const domain = await ctx.db.get(s.targetId as Id<"domains">) as Doc<"domains"> | null;
          if (domain) targetName = domain.name;
        } else {
          const path = await ctx.db.get(s.targetId as Id<"learningPaths">) as Doc<"learningPaths"> | null;
          if (path) targetName = path.name;
        }
        return {
          ...s,
          targetName,
        };
      })
    );

    return enriched;
  },
});

export const isSubscribed = query({
  args: {
    targetType: v.union(v.literal("domain"), v.literal("learningPath")),
    targetId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const subscriptions = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    return subscriptions.some(
      (s) => s.targetType === args.targetType && s.targetId === args.targetId
    );
  },
});

export const getSubscribersForTarget = query({
  args: {
    targetType: v.union(v.literal("domain"), v.literal("learningPath")),
    targetId: v.string(),
  },
  handler: async (ctx, args) => {
    const subscriptions = await ctx.db
      .query("subscriptions")
      .withIndex("by_target", (q) =>
        q.eq("targetType", args.targetType).eq("targetId", args.targetId)
      )
      .collect();

    return subscriptions.map((s) => s.userId);
  },
});

export const getAvailableTargets = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const subscriptions = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const subscribedDomainIds = new Set(
      subscriptions
        .filter((s) => s.targetType === "domain")
        .map((s) => s.targetId)
    );
    const subscribedPathIds = new Set(
      subscriptions
        .filter((s) => s.targetType === "learningPath")
        .map((s) => s.targetId)
    );

    // Get all active domains
    const allDomains = await ctx.db.query("domains").collect();
    const availableDomains = allDomains
      .filter((d) => (d.isActive !== false) && !subscribedDomainIds.has(d._id))
      .map((d) => ({ _id: d._id, name: d.name }));

    // Get all active learning paths
    const allPaths = await ctx.db
      .query("learningPaths")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    const availablePaths = allPaths
      .filter((p) => !subscribedPathIds.has(p._id))
      .map((p) => ({ _id: p._id, name: p.name }));

    return { domains: availableDomains, learningPaths: availablePaths };
  },
});
