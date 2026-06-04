import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth, requireContentCreator } from "./authHelpers";

export const submit = mutation({
  args: {
    url: v.string(),
    note: v.optional(v.string()),
    suggestedDomainId: v.optional(v.id("domains")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const now = Date.now();
    return await ctx.db.insert("articleSubmissions", {
      url: args.url,
      note: args.note,
      suggestedDomainId: args.suggestedDomainId,
      submittedBy: user._id,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const listPending = query({
  args: {},
  handler: async (ctx) => {
    await requireContentCreator(ctx);

    const submissions = await ctx.db
      .query("articleSubmissions")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .collect();

    // Resolve submitter names
    const results = await Promise.all(
      submissions.map(async (s) => {
        const submitter = await ctx.db.get(s.submittedBy);
        return { ...s, submitterName: submitter?.name ?? submitter?.email ?? "Unknown" };
      })
    );

    return results;
  },
});

export const listMy = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return await ctx.db
      .query("articleSubmissions")
      .withIndex("by_submitted_by", (q) => q.eq("submittedBy", user._id))
      .collect();
  },
});

export const listReviewed = query({
  args: {},
  handler: async (ctx) => {
    await requireContentCreator(ctx);

    const approved = await ctx.db
      .query("articleSubmissions")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .collect();

    const rejected = await ctx.db
      .query("articleSubmissions")
      .withIndex("by_status", (q) => q.eq("status", "rejected"))
      .collect();

    const all = [...approved, ...rejected];

    const results = await Promise.all(
      all.map(async (s) => {
        const submitter = await ctx.db.get(s.submittedBy);
        const reviewer = s.reviewedBy ? await ctx.db.get(s.reviewedBy) : null;
        return {
          ...s,
          submitterName: submitter?.name ?? submitter?.email ?? "Unknown",
          reviewerName: reviewer?.name ?? reviewer?.email ?? undefined,
        };
      })
    );

    return results;
  },
});

export const approve = mutation({
  args: {
    id: v.id("articleSubmissions"),
    reviewNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    await ctx.db.patch(args.id, {
      status: "approved",
      reviewedBy: user._id,
      reviewNote: args.reviewNote,
      updatedAt: Date.now(),
    });
  },
});

export const reject = mutation({
  args: {
    id: v.id("articleSubmissions"),
    reviewNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    await ctx.db.patch(args.id, {
      status: "rejected",
      reviewedBy: user._id,
      reviewNote: args.reviewNote,
      updatedAt: Date.now(),
    });
  },
});
