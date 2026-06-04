import { query, mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth, requireAdmin } from "./authHelpers";
import { Id } from "./_generated/dataModel";

// ── Badge Definitions ───────────────────────────────────────────────────────

const BADGE_DEFINITIONS = [
  { badgeId: "first_open", label: "First Steps", description: "Open your first article", icon: "BookOpen" },
  { badgeId: "first_full", label: "Engaged Reader", description: "Complete a full engagement (green ring)", icon: "CheckCircle" },
  { badgeId: "first_share", label: "Champion Sharer", description: "Share your first article", icon: "Share2" },
  { badgeId: "streak_7", label: "Streak Starter", description: "7-day reading streak", icon: "Flame" },
  { badgeId: "streak_30", label: "Streak Master", description: "30-day reading streak", icon: "Flame" },
  { badgeId: "streak_100", label: "Streak Legend", description: "100-day reading streak", icon: "Trophy" },
  { badgeId: "all_domains", label: "Domain Explorer", description: "Read in every domain", icon: "Compass" },
  { badgeId: "rate_50", label: "Feedback Guru", description: "Rate 50 articles", icon: "Star" },
  { badgeId: "read_100", label: "Bookworm", description: "Open 100 articles", icon: "Library" },
  { badgeId: "share_25", label: "Top Contributor", description: "Share 25 articles", icon: "Share" },
  { badgeId: "expert_20", label: "Expert Seeker", description: "Read 20 expert-level articles", icon: "GraduationCap" },
  { badgeId: "beginner_20", label: "Quick Learner", description: "Read 20 beginner-level articles", icon: "Rocket" },
] as const;

// ── Helpers ─────────────────────────────────────────────────────────────────

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function getYesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
}

// ── Seed Badges ─────────────────────────────────────────────────────────────

export const seedBadges = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.query("badges").first();
    if (existing) {
      return { seeded: false, message: "Badges already exist." };
    }

    const now = Date.now();
    for (const badge of BADGE_DEFINITIONS) {
      await ctx.db.insert("badges", {
        badgeId: badge.badgeId,
        label: badge.label,
        description: badge.description,
        icon: badge.icon,
        createdAt: now,
      });
    }

    return { seeded: true, message: `Seeded ${BADGE_DEFINITIONS.length} badges.` };
  },
});

// ── Get User Badges ─────────────────────────────────────────────────────────

export const getUserBadges = query({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const currentUser = await requireAuth(ctx);
    const targetUserId = args.userId ?? currentUser._id;

    const userBadges = await ctx.db
      .query("userBadges")
      .withIndex("by_user", (q) => q.eq("userId", targetUserId))
      .collect();

    const results = [];
    for (const ub of userBadges) {
      const badge = await ctx.db.get(ub.badgeId);
      if (badge) {
        results.push({
          _id: ub._id,
          badgeId: badge.badgeId,
          label: badge.label,
          description: badge.description,
          icon: badge.icon,
          earnedAt: ub.earnedAt,
        });
      }
    }

    return results;
  },
});

// ── Get Badge Progress ──────────────────────────────────────────────────────
// PRF-02: Returns progress toward each badge for the current user

export const getBadgeProgress = query({
  args: { userId: v.optional(v.id("users")) },
  handler: async (ctx, args) => {
    const currentUser = await requireAuth(ctx);
    const targetUserId = args.userId ?? currentUser._id;

    const user = await ctx.db.get(targetUserId);
    if (!user) return [];

    // Get all badge definitions
    const allBadges = await ctx.db.query("badges").collect();

    // Get user's existing awarded badges
    const existingUserBadges = await ctx.db
      .query("userBadges")
      .withIndex("by_user", (q) => q.eq("userId", targetUserId))
      .collect();
    const earnedBadgeMap = new Map<string, number>();
    for (const ub of existingUserBadges) {
      const badge = await ctx.db.get(ub.badgeId);
      if (badge) earnedBadgeMap.set(badge.badgeId, ub.earnedAt);
    }

    // Get all user interactions for counting
    const interactions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", targetUserId))
      .collect();

    const clickedCount = interactions.filter((i) => i.clicked).length;
    const fullCount = interactions.filter((i) => i.engagementLevel === "full").length;
    const sharedCount = interactions.filter((i) => i.shared).length;
    const ratedCount = interactions.filter((i) => (i.rating ?? 0) > 0).length;
    const streakCount = user.streakCount ?? 0;

    // Count difficulty-based reads
    let expertCount = 0;
    let beginnerCount = 0;
    const clickedInteractions = interactions.filter((i) => i.clicked);
    for (const interaction of clickedInteractions) {
      const article = await ctx.db.get(interaction.articleId);
      if (!article) continue;
      if (article.difficulty === "expert") expertCount++;
      if (article.difficulty === "beginner") beginnerCount++;
    }

    // Count domains covered
    const userDomainIds = new Set<string>();
    for (const interaction of clickedInteractions) {
      const article = await ctx.db.get(interaction.articleId);
      if (article) userDomainIds.add(article.domainId.toString());
    }
    const allDomains = await ctx.db.query("domains").collect();
    const totalDomainCount = allDomains.length;

    // Build progress for each badge
    const CRITERIA: Record<string, { current: number; target: number }> = {
      first_open: { current: Math.min(clickedCount, 1), target: 1 },
      first_full: { current: Math.min(fullCount, 1), target: 1 },
      first_share: { current: Math.min(sharedCount, 1), target: 1 },
      streak_7: { current: Math.min(streakCount, 7), target: 7 },
      streak_30: { current: Math.min(streakCount, 30), target: 30 },
      streak_100: { current: Math.min(streakCount, 100), target: 100 },
      read_100: { current: Math.min(clickedCount, 100), target: 100 },
      rate_50: { current: Math.min(ratedCount, 50), target: 50 },
      share_25: { current: Math.min(sharedCount, 25), target: 25 },
      expert_20: { current: Math.min(expertCount, 20), target: 20 },
      beginner_20: { current: Math.min(beginnerCount, 20), target: 20 },
      all_domains: {
        current: Math.min(userDomainIds.size, totalDomainCount),
        target: totalDomainCount || 1,
      },
    };

    return allBadges.map((badge) => {
      const progress = CRITERIA[badge.badgeId] ?? { current: 0, target: 1 };
      const earnedAt = earnedBadgeMap.get(badge.badgeId);
      return {
        badgeId: badge.badgeId,
        label: badge.label,
        description: badge.description,
        icon: badge.icon,
        current: progress.current,
        target: progress.target,
        percent: Math.round((progress.current / progress.target) * 100),
        earnedAt,
      };
    });
  },
});

// ── Check and Award Badges ──────────────────────────────────────────────────

export const checkAndAwardBadges = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found.");

    // Get all badge definitions from db
    const allBadges = await ctx.db.query("badges").collect();
    const badgeMap = new Map(allBadges.map((b) => [b.badgeId, b]));

    // Get user's existing awarded badges
    const existingUserBadges = await ctx.db
      .query("userBadges")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    const earnedBadgeIds = new Set(
      await Promise.all(
        existingUserBadges.map(async (ub) => {
          const badge = await ctx.db.get(ub.badgeId);
          return badge?.badgeId;
        })
      )
    );

    // Get all user interactions
    const interactions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const now = Date.now();
    const newlyEarned: string[] = [];

    // Helper to award a badge
    const award = async (badgeStringId: string) => {
      const badgeDoc = badgeMap.get(badgeStringId);
      if (!badgeDoc) return;
      await ctx.db.insert("userBadges", {
        userId: args.userId,
        badgeId: badgeDoc._id,
        earnedAt: now,
      });
      newlyEarned.push(badgeStringId);
    };

    // Pre-compute common counts
    const clickedCount = interactions.filter((i) => i.clicked).length;
    const fullCount = interactions.filter((i) => i.engagementLevel === "full").length;
    const sharedCount = interactions.filter((i) => i.shared).length;
    const ratedCount = interactions.filter((i) => (i.rating ?? 0) > 0).length;

    // ── Simple threshold badges ──
    if (!earnedBadgeIds.has("first_open") && clickedCount >= 1) {
      await award("first_open");
    }
    if (!earnedBadgeIds.has("first_full") && fullCount >= 1) {
      await award("first_full");
    }
    if (!earnedBadgeIds.has("first_share") && sharedCount >= 1) {
      await award("first_share");
    }
    if (!earnedBadgeIds.has("read_100") && clickedCount >= 100) {
      await award("read_100");
    }
    if (!earnedBadgeIds.has("rate_50") && ratedCount >= 50) {
      await award("rate_50");
    }
    if (!earnedBadgeIds.has("share_25") && sharedCount >= 25) {
      await award("share_25");
    }

    // ── Streak badges ──
    const streakCount = user.streakCount ?? 0;
    if (!earnedBadgeIds.has("streak_7") && streakCount >= 7) {
      await award("streak_7");
    }
    if (!earnedBadgeIds.has("streak_30") && streakCount >= 30) {
      await award("streak_30");
    }
    if (!earnedBadgeIds.has("streak_100") && streakCount >= 100) {
      await award("streak_100");
    }

    // ── Difficulty-based badges (need article lookups) ──
    if (!earnedBadgeIds.has("expert_20") || !earnedBadgeIds.has("beginner_20")) {
      const clickedInteractions = interactions.filter((i) => i.clicked);
      let expertCount = 0;
      let beginnerCount = 0;

      for (const interaction of clickedInteractions) {
        const article = await ctx.db.get(interaction.articleId);
        if (!article) continue;
        if (article.difficulty === "expert") expertCount++;
        if (article.difficulty === "beginner") beginnerCount++;
      }

      if (!earnedBadgeIds.has("expert_20") && expertCount >= 20) {
        await award("expert_20");
      }
      if (!earnedBadgeIds.has("beginner_20") && beginnerCount >= 20) {
        await award("beginner_20");
      }
    }

    // ── All domains badge ──
    if (!earnedBadgeIds.has("all_domains")) {
      const allDomains = await ctx.db.query("domains").collect();
      const totalDomainCount = allDomains.length;

      if (totalDomainCount > 0) {
        const clickedInteractions = interactions.filter((i) => i.clicked);
        const userDomainIds = new Set<string>();

        for (const interaction of clickedInteractions) {
          const article = await ctx.db.get(interaction.articleId);
          if (article) {
            userDomainIds.add(article.domainId.toString());
          }
        }

        if (userDomainIds.size >= totalDomainCount) {
          await award("all_domains");
        }
      }
    }

    return newlyEarned;
  },
});

// ── Update Streak ───────────────────────────────────────────────────────────

export const updateStreak = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found.");

    const today = getToday();
    const yesterday = getYesterday();

    // Check if user had qualifying engagement today
    const todayStart = new Date(today).getTime();
    const todayEnd = todayStart + 24 * 60 * 60 * 1000;

    const todayInteractions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const hasQualifyingEngagement = todayInteractions.some(
      (i) =>
        i.updatedAt >= todayStart &&
        i.updatedAt < todayEnd &&
        (i.engagementLevel === "partial" || i.engagementLevel === "full")
    );

    if (!hasQualifyingEngagement) return;

    const lastStreakDate = user.lastStreakDate;

    if (lastStreakDate === today) {
      // Already counted today
      return;
    } else if (lastStreakDate === yesterday) {
      // Continue streak
      await ctx.db.patch(args.userId, {
        streakCount: (user.streakCount ?? 0) + 1,
        lastStreakDate: today,
        updatedAt: Date.now(),
      });
    } else {
      // Start new streak (no previous or gap)
      await ctx.db.patch(args.userId, {
        streakCount: 1,
        lastStreakDate: today,
        updatedAt: Date.now(),
      });
    }
  },
});

// ── Reset Stale Streaks (for cron job) ──────────────────────────────────────

export const resetStaleStreaks = mutation({
  args: {},
  handler: async (ctx) => {
    const yesterday = getYesterday();

    // Get all users with a lastStreakDate set
    const allUsers = await ctx.db.query("users").collect();

    let resetCount = 0;
    for (const user of allUsers) {
      if (
        user.lastStreakDate &&
        user.lastStreakDate < yesterday &&
        (user.streakCount ?? 0) > 0
      ) {
        await ctx.db.patch(user._id, {
          streakCount: 0,
          updatedAt: Date.now(),
        });
        resetCount++;
      }
    }

    return { resetCount };
  },
});

// ── Leaderboard ─────────────────────────────────────────────────────────────

export const getLeaderboard = query({
  args: {
    period: v.union(
      v.literal("week"),
      v.literal("month"),
      v.literal("allTime")
    ),
    scope: v.union(v.literal("company"), v.literal("team")),
    teamId: v.optional(v.id("teams")),
    domainId: v.optional(v.id("domains")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const resultLimit = args.limit ?? 20;

    // Determine time filter
    let periodStart = 0;
    if (args.period !== "allTime") {
      const now = new Date();
      if (args.period === "week") {
        now.setDate(now.getDate() - 7);
      } else {
        now.setMonth(now.getMonth() - 1);
      }
      periodStart = now.getTime();
    }

    // Get all users
    let users = await ctx.db.query("users").collect();

    // Filter by team if scope is "team"
    if (args.scope === "team") {
      if (!args.teamId) {
        throw new Error("teamId is required when scope is 'team'.");
      }
      users = users.filter(
        (u) => u.teamId?.toString() === args.teamId!.toString()
      );
    }

    // Build a set of article IDs in the target domain (if filtering by domain)
    let domainArticleIds: Set<string> | null = null;
    if (args.domainId) {
      const domainArticles = await ctx.db
        .query("articles")
        .withIndex("by_domain", (q) => q.eq("domainId", args.domainId!))
        .collect();
      domainArticleIds = new Set(domainArticles.map((a) => a._id.toString()));
    }

    // Calculate scores for each user
    const scores: {
      userId: Id<"users">;
      name: string;
      score: number;
      streakCount: number;
      engagementCount: number;
    }[] = [];

    for (const user of users) {
      let interactions = await ctx.db
        .query("userArticleInteractions")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .collect();

      // Filter by period
      if (periodStart > 0) {
        interactions = interactions.filter((i) => i.createdAt >= periodStart);
      }

      // Filter by domain
      if (domainArticleIds) {
        interactions = interactions.filter((i) =>
          domainArticleIds!.has(i.articleId.toString())
        );
      }

      // Calculate raw score
      let rawScore = 0;
      let engagementCount = 0;

      for (const i of interactions) {
        if (i.engagementLevel === "full") {
          rawScore += 3;
          engagementCount++;
        } else if (i.engagementLevel === "partial") {
          rawScore += 1;
          engagementCount++;
        } else if (i.engagementLevel === "clicked") {
          engagementCount++;
        }
        if (i.shared) {
          rawScore += 1;
        }
      }

      // Apply streak multiplier
      const streakCount = user.streakCount ?? 0;
      let multiplier = 1.0;
      if (streakCount >= 30) {
        multiplier = 1.25;
      } else if (streakCount >= 7) {
        multiplier = 1.1;
      }

      const finalScore = Math.round(rawScore * multiplier * 100) / 100;

      if (finalScore > 0 || engagementCount > 0) {
        scores.push({
          userId: user._id,
          name: user.name ?? user.email ?? "Unknown",
          score: finalScore,
          streakCount,
          engagementCount,
        });
      }
    }

    // Sort by score descending
    scores.sort((a, b) => b.score - a.score);

    return scores.slice(0, resultLimit);
  },
});

// ── Internal Mutations (called via scheduler from interactions) ────────────

export const internalCheckAndAwardBadges = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return;

    const allBadges = await ctx.db.query("badges").collect();
    const badgeMap = new Map(allBadges.map((b) => [b.badgeId, b]));

    const existingUserBadges = await ctx.db
      .query("userBadges")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();
    const earnedBadgeIds = new Set(
      await Promise.all(
        existingUserBadges.map(async (ub) => {
          const badge = await ctx.db.get(ub.badgeId);
          return badge?.badgeId;
        })
      )
    );

    const interactions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const now = Date.now();

    const award = async (badgeStringId: string) => {
      const badgeDoc = badgeMap.get(badgeStringId);
      if (!badgeDoc) return;
      await ctx.db.insert("userBadges", {
        userId: args.userId,
        badgeId: badgeDoc._id,
        earnedAt: now,
      });
    };

    const clickedCount = interactions.filter((i) => i.clicked).length;
    const fullCount = interactions.filter((i) => i.engagementLevel === "full").length;
    const sharedCount = interactions.filter((i) => i.shared).length;
    const ratedCount = interactions.filter((i) => (i.rating ?? 0) > 0).length;

    if (!earnedBadgeIds.has("first_open") && clickedCount >= 1) await award("first_open");
    if (!earnedBadgeIds.has("first_full") && fullCount >= 1) await award("first_full");
    if (!earnedBadgeIds.has("first_share") && sharedCount >= 1) await award("first_share");
    if (!earnedBadgeIds.has("read_100") && clickedCount >= 100) await award("read_100");
    if (!earnedBadgeIds.has("rate_50") && ratedCount >= 50) await award("rate_50");
    if (!earnedBadgeIds.has("share_25") && sharedCount >= 25) await award("share_25");

    const streakCount = user.streakCount ?? 0;
    if (!earnedBadgeIds.has("streak_7") && streakCount >= 7) await award("streak_7");
    if (!earnedBadgeIds.has("streak_30") && streakCount >= 30) await award("streak_30");
    if (!earnedBadgeIds.has("streak_100") && streakCount >= 100) await award("streak_100");

    if (!earnedBadgeIds.has("expert_20") || !earnedBadgeIds.has("beginner_20")) {
      const clickedInteractions = interactions.filter((i) => i.clicked);
      let expertCount = 0;
      let beginnerCount = 0;
      for (const interaction of clickedInteractions) {
        const article = await ctx.db.get(interaction.articleId);
        if (!article) continue;
        if (article.difficulty === "expert") expertCount++;
        if (article.difficulty === "beginner") beginnerCount++;
      }
      if (!earnedBadgeIds.has("expert_20") && expertCount >= 20) await award("expert_20");
      if (!earnedBadgeIds.has("beginner_20") && beginnerCount >= 20) await award("beginner_20");
    }

    if (!earnedBadgeIds.has("all_domains")) {
      const allDomains = await ctx.db.query("domains").collect();
      const totalDomainCount = allDomains.length;
      if (totalDomainCount > 0) {
        const clickedInteractions = interactions.filter((i) => i.clicked);
        const userDomainIds = new Set<string>();
        for (const interaction of clickedInteractions) {
          const article = await ctx.db.get(interaction.articleId);
          if (article) userDomainIds.add(article.domainId.toString());
        }
        if (userDomainIds.size >= totalDomainCount) await award("all_domains");
      }
    }
  },
});

export const internalUpdateStreak = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return;

    const today = getToday();
    const yesterday = getYesterday();

    const todayStart = new Date(today).getTime();
    const todayEnd = todayStart + 24 * 60 * 60 * 1000;

    const todayInteractions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .collect();

    const hasQualifyingEngagement = todayInteractions.some(
      (i) =>
        i.updatedAt >= todayStart &&
        i.updatedAt < todayEnd &&
        (i.engagementLevel === "partial" || i.engagementLevel === "full")
    );

    if (!hasQualifyingEngagement) return;

    const lastStreakDate = user.lastStreakDate;

    if (lastStreakDate === today) {
      return;
    } else if (lastStreakDate === yesterday) {
      await ctx.db.patch(args.userId, {
        streakCount: (user.streakCount ?? 0) + 1,
        lastStreakDate: today,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.patch(args.userId, {
        streakCount: 1,
        lastStreakDate: today,
        updatedAt: Date.now(),
      });
    }
  },
});

// Internal seed badges (callable from CLI without auth)
export const internalSeedBadges = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("badges").first();
    if (existing) {
      return { seeded: false, message: "Badges already exist." };
    }
    const now = Date.now();
    for (const badge of BADGE_DEFINITIONS) {
      await ctx.db.insert("badges", {
        badgeId: badge.badgeId,
        label: badge.label,
        description: badge.description,
        icon: badge.icon,
        createdAt: now,
      });
    }
    return { seeded: true, message: `Seeded ${BADGE_DEFINITIONS.length} badges.` };
  },
});

