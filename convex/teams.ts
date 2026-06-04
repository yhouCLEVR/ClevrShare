import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./authHelpers";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const teams = await ctx.db.query("teams").collect();
    const resolved = await Promise.all(
      teams.map(async (team) => {
        const managers = await Promise.all(
          team.managerIds.map((id) => ctx.db.get(id))
        );
        return {
          ...team,
          managers: managers
            .filter((m): m is NonNullable<typeof m> => m !== null)
            .map((m) => ({ _id: m._id, name: m.name, email: m.email })),
        };
      })
    );
    return resolved;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    managerIds: v.array(v.id("users")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("teams", {
      name: args.name,
      managerIds: args.managerIds,
      createdAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("teams"),
    name: v.optional(v.string()),
    managerIds: v.optional(v.array(v.id("users"))),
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
  args: { id: v.id("teams") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    // Unset teamId on any users in this team
    const users = await ctx.db
      .query("users")
      .withIndex("by_team", (q) => q.eq("teamId", args.id))
      .collect();
    for (const user of users) {
      await ctx.db.patch(user._id, { teamId: undefined, updatedAt: Date.now() });
    }
    await ctx.db.delete(args.id);
  },
});

export const getMembers = query({
  args: { teamId: v.id("teams") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .collect();
  },
});
