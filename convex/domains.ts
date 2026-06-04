import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./authHelpers";

const DEFAULT_DOMAINS = [
  { name: "Development", slug: "development", icon: "Code", color: "#94B8BF" },
  { name: "CSS / UI / UX", slug: "css-ui-ux", icon: "Palette", color: "#EE8D8F" },
  { name: "Testing", slug: "testing", icon: "TestTube", color: "#7DAAB4" },
  { name: "AI / ML", slug: "ai-ml", icon: "Brain", color: "#B9AC8D" },
  { name: "DevOps / Platform", slug: "devops-platform", icon: "Server", color: "#5D7582" },
  { name: "Architecture", slug: "architecture", icon: "Layers", color: "#203B4C" },
  { name: "Accessibility", slug: "accessibility", icon: "Eye", color: "#7DAAB4" },
  { name: "Performance", slug: "performance", icon: "Gauge", color: "#E8943A" },
  { name: "Management", slug: "management", icon: "Users", color: "#163D50" },
];

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("domains").collect();
  },
});

export const search = query({
  args: { searchText: v.string() },
  handler: async (ctx, args) => {
    const all = await ctx.db.query("domains").collect();
    const lower = args.searchText.toLowerCase();
    return all.filter((d) => d.name.toLowerCase().includes(lower));
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("domains")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
    icon: v.optional(v.string()),
    color: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("domains", {
      name: args.name,
      slug: args.slug,
      icon: args.icon,
      color: args.color,
      description: args.description,
      isActive: true,
      createdAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("domains"),
    name: v.optional(v.string()),
    slug: v.optional(v.string()),
    icon: v.optional(v.string()),
    color: v.optional(v.string()),
    description: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { id, ...updates } = args;
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) {
        patch[key] = value;
      }
    }
    patch.updatedAt = Date.now();
    await ctx.db.patch(id, patch);
  },
});

export const remove = mutation({
  args: { id: v.id("domains") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.id);
  },
});

export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("domains").first();
    if (existing) return;
    for (const domain of DEFAULT_DOMAINS) {
      await ctx.db.insert("domains", {
        ...domain,
        isActive: true,
        createdAt: Date.now(),
      });
    }
  },
});
