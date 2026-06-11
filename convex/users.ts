import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser as getAuthUser, requireAuth, requireAdmin } from "./authHelpers";
import { internal } from "./_generated/api";

// Called from _app.tsx when a Better Auth session exists but no app user record yet.
export const provisionUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.email) return null;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", identity.email!))
      .unique();
    if (existing) return existing._id;

    const userId = await ctx.db.insert("users", {
      email: identity.email,
      name: identity.name ?? identity.email.split("@")[0],
      roles: ["employee"],
      onboardingCompleted: false,
      streakCount: 0,
      emailDigestFrequency: "weekly",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Auto-assign roles for test accounts
    const email = identity.email;
    if (email.includes("+clerk_test@")) {
      await ctx.scheduler.runAfter(0, internal.seed.autoAssignTestUserRole, {
        userId,
        email,
      });
    }

    return userId;
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    try {
      return await getAuthUser(ctx);
    } catch {
      return null;
    }
  },
});

export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    try {
      await getAuthUser(ctx);
    } catch {
      return [];
    }

    const users = await ctx.db.query("users").collect();
    return users.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      roles: u.roles,
      teamId: u.teamId,
      curatorDomainIds: u.curatorDomainIds,
    }));
  },
});

// EXP-05: Get curators for a specific domain
export const getCuratorsForDomain = query({
  args: { domainId: v.id("domains") },
  handler: async (ctx, args) => {
    const users = await ctx.db.query("users").collect();
    return users
      .filter(
        (u) =>
          u.curatorDomainIds &&
          u.curatorDomainIds.includes(args.domainId)
      )
      .map((u) => ({
        _id: u._id,
        name: u.name,
        avatarUrl: u.avatarUrl,
        email: u.email,
      }));
  },
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    jobFunctionIds: v.optional(v.array(v.id("jobFunctions"))),
    interestDomainIds: v.optional(v.array(v.id("domains"))),
    preferredDifficulty: v.optional(
      v.union(
        v.literal("beginner"),
        v.literal("intermediate"),
        v.literal("expert")
      )
    ),
    // PRF-01: Per-domain difficulty preferences
    domainDifficulties: v.optional(
      v.array(
        v.object({
          domainId: v.id("domains"),
          difficulty: v.union(
            v.literal("beginner"),
            v.literal("intermediate"),
            v.literal("expert")
          ),
        })
      )
    ),
    emailDigestFrequency: v.optional(
      v.union(v.literal("daily"), v.literal("weekly"), v.literal("none"))
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const updates: Record<string, unknown> = { updatedAt: Date.now() };

    if (args.name !== undefined) updates.name = args.name;
    if (args.jobFunctionIds !== undefined) updates.jobFunctionIds = args.jobFunctionIds;
    if (args.interestDomainIds !== undefined) updates.interestDomainIds = args.interestDomainIds;
    if (args.preferredDifficulty !== undefined) updates.preferredDifficulty = args.preferredDifficulty;
    if (args.domainDifficulties !== undefined) updates.domainDifficulties = args.domainDifficulties;
    if (args.emailDigestFrequency !== undefined) updates.emailDigestFrequency = args.emailDigestFrequency;

    await ctx.db.patch(user._id, updates);
  },
});

export const completeOnboarding = mutation({
  args: {
    interestDomainIds: v.array(v.id("domains")),
    jobFunctionIds: v.array(v.id("jobFunctions")),
    preferredDifficulty: v.union(
      v.literal("beginner"),
      v.literal("intermediate"),
      v.literal("expert")
    ),
    emailDigestFrequency: v.union(
      v.literal("daily"),
      v.literal("weekly"),
      v.literal("none")
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ctx.db.patch(user._id, {
      interestDomainIds: args.interestDomainIds,
      jobFunctionIds: args.jobFunctionIds,
      preferredDifficulty: args.preferredDifficulty,
      emailDigestFrequency: args.emailDigestFrequency,
      onboardingCompleted: true,
      updatedAt: Date.now(),
    });
  },
});

// Admin: update user roles
export const updateUserRoles = mutation({
  args: {
    userId: v.id("users"),
    roles: v.array(
      v.union(
        v.literal("employee"),
        v.literal("contentCreator"),
        v.literal("manager"),
        v.literal("admin")
      )
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.userId, {
      roles: args.roles,
      updatedAt: Date.now(),
    });
  },
});

// Admin: assign curator domains to a content creator
export const assignCuratorDomains = mutation({
  args: {
    userId: v.id("users"),
    curatorDomainIds: v.array(v.id("domains")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.userId, {
      curatorDomainIds: args.curatorDomainIds,
      updatedAt: Date.now(),
    });
  },
});

// One-shot migration: renames legacy Better Auth "user" role → "employee"
// Run via: npx convex run internal:users.migrateUserRoles
export const migrateUserRoles = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    let count = 0;
    for (const user of users) {
      if (user.roles?.includes("user" as never)) {
        const fixed = (user.roles as string[]).map((r) =>
          r === "user" ? "employee" : r
        );
        await ctx.db.patch(user._id, {
          roles: fixed as ("employee" | "contentCreator" | "manager" | "admin")[],
          updatedAt: Date.now(),
        });
        count++;
      }
    }
    return { migrated: count };
  },
});

// Admin: assign user to team
export const assignUserToTeam = mutation({
  args: {
    userId: v.id("users"),
    teamId: v.optional(v.id("teams")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.userId, {
      teamId: args.teamId,
      updatedAt: Date.now(),
    });
  },
});

