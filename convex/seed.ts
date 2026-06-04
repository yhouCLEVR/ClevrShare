import { mutation, internalMutation } from "./_generated/server";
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

export const seedAll = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    // Seed domains
    const existingDomain = await ctx.db.query("domains").first();
    if (!existingDomain) {
      for (const domain of DEFAULT_DOMAINS) {
        await ctx.db.insert("domains", {
          ...domain,
          isActive: true,
          createdAt: Date.now(),
        });
      }
    }

    // Seed job functions
    const existingJF = await ctx.db.query("jobFunctions").first();
    if (!existingJF) {
      for (const name of DEFAULT_JOB_FUNCTIONS) {
        await ctx.db.insert("jobFunctions", {
          name,
          createdAt: Date.now(),
        });
      }
    }
  },
});

// ── Test account role mapping ──────────────────────────────────────────────
const TEST_ACCOUNT_ROLES: Record<string, ("employee" | "contentCreator" | "manager" | "admin")[]> = {
  "employee+clerk_test@clevr.dev": ["employee"],
  "creator+clerk_test@clevr.dev": ["employee", "contentCreator"],
  "manager+clerk_test@clevr.dev": ["employee", "manager"],
  "admin+clerk_test@clevr.dev": ["employee", "contentCreator", "manager", "admin"],
};

// Internal: auto-assign roles for test accounts on first sign-in
export const autoAssignTestUserRole = internalMutation({
  args: {
    userId: v.id("users"),
    email: v.string(),
  },
  handler: async (ctx, { userId, email }) => {
    const roles = TEST_ACCOUNT_ROLES[email.toLowerCase()];
    if (!roles) return;

    await ctx.db.patch(userId, {
      roles,
      updatedAt: Date.now(),
    });
  },
});

// Admin: manually assign roles to all test accounts
export const seedTestUsers = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    let updated = 0;
    for (const [email, roles] of Object.entries(TEST_ACCOUNT_ROLES)) {
      const user = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email))
        .first();
      if (user) {
        await ctx.db.patch(user._id, { roles, updatedAt: Date.now() });
        updated++;
      }
    }

    return { updated, total: Object.keys(TEST_ACCOUNT_ROLES).length };
  },
});

