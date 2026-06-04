import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./authHelpers";

const DEFAULT_JOB_FUNCTIONS = [
  "Frontend Developer",
  "Backend Developer",
  "Full-Stack Developer",
  "UX Designer",
  "QA Engineer",
  "DevOps Engineer",
  "Project Manager",
  "Business Analyst",
  "Scrum Master",
  "Data Engineer",
  "Solution Architect",
];

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("jobFunctions").collect();
  },
});

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("jobFunctions", {
      name: args.name,
      createdAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("jobFunctions") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
  },
});

export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("jobFunctions").first();
    if (existing) return;
    for (const name of DEFAULT_JOB_FUNCTIONS) {
      await ctx.db.insert("jobFunctions", {
        name,
        createdAt: Date.now(),
      });
    }
  },
});
