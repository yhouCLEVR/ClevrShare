import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireContentCreator, requireManager, requireAdmin } from "./authHelpers";
import { Doc } from "./_generated/dataModel";

type Period = "week" | "month" | "allTime";

function getPeriodStart(period: Period): number {
  if (period === "allTime") return 0;
  const now = Date.now();
  if (period === "week") return now - 7 * 24 * 60 * 60 * 1000;
  // month
  return now - 30 * 24 * 60 * 60 * 1000;
}

function getPreviousPeriodRange(period: Period): { start: number; end: number } | null {
  if (period === "allTime") return null;
  const now = Date.now();
  if (period === "week") {
    const durationMs = 7 * 24 * 60 * 60 * 1000;
    return { start: now - 2 * durationMs, end: now - durationMs };
  }
  // month
  const durationMs = 30 * 24 * 60 * 60 * 1000;
  return { start: now - 2 * durationMs, end: now - durationMs };
}

function getDateBucket(timestamp: number, period: Period): string {
  const d = new Date(timestamp);
  if (period === "week") {
    // Daily buckets: YYYY-MM-DD
    return d.toISOString().slice(0, 10);
  } else if (period === "month") {
    // Weekly buckets: YYYY-Www
    const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / (24 * 60 * 60 * 1000));
    const weekNum = Math.ceil(dayOfYear / 7);
    return `${d.getFullYear()}-W${String(weekNum).padStart(2, "0")}`;
  }
  // allTime: monthly buckets YYYY-MM
  return d.toISOString().slice(0, 7);
}

// ── Creator Analytics ───────────────────────────────────────────────────

export const getCreatorAnalytics = query({
  args: {
    period: v.optional(
      v.union(v.literal("week"), v.literal("month"), v.literal("allTime"))
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const period = args.period ?? "allTime";
    const periodStart = getPeriodStart(period);

    // Get articles created by this user
    const allArticles = await ctx.db
      .query("articles")
      .withIndex("by_created_by", (q) => q.eq("createdBy", user._id))
      .collect();

    const articles = period === "allTime"
      ? allArticles
      : allArticles.filter((a: Doc<"articles">) => a.createdAt >= periodStart);

    // Get interactions for each article
    const articleStats = await Promise.all(
      articles.map(async (article: Doc<"articles">) => {
        const interactions = await ctx.db
          .query("userArticleInteractions")
          .withIndex("by_article", (q) => q.eq("articleId", article._id))
          .collect();

        const filteredInteractions = period === "allTime"
          ? interactions
          : interactions.filter((i: Doc<"userArticleInteractions">) => i.createdAt >= periodStart);

        // Reaction breakdown
        const reactionBreakdown: Record<string, number> = {};
        for (const interaction of filteredInteractions) {
          if (interaction.reactions) {
            for (const r of interaction.reactions) {
              reactionBreakdown[r] = (reactionBreakdown[r] || 0) + 1;
            }
          }
        }

        // Engagement funnel
        const clicked = filteredInteractions.filter(
          (i: Doc<"userArticleInteractions">) => i.clicked
        ).length;
        const partial = filteredInteractions.filter(
          (i: Doc<"userArticleInteractions">) => i.engagementLevel === "partial"
        ).length;
        const full = filteredInteractions.filter(
          (i: Doc<"userArticleInteractions">) => i.engagementLevel === "full"
        ).length;
        const shared = filteredInteractions.filter(
          (i: Doc<"userArticleInteractions">) => i.shared
        ).length;

        // Get domain name
        const domain = await ctx.db.get(article.domainId);

        return {
          _id: article._id,
          title: article.title,
          status: article.status,
          domainName: domain?.name ?? "Unknown",
          difficulty: article.difficulty,
          viewCount: article.viewCount ?? 0,
          likeCount: article.likeCount ?? 0,
          avgRating: article.avgRating ?? 0,
          ratingCount: article.ratingCount ?? 0,
          shareCount: article.shareCount ?? 0,
          reactionBreakdown,
          engagementFunnel: { clicked, partial, full, shared },
        };
      })
    );

    // Totals
    const totalViews = articleStats.reduce((s, a) => s + a.viewCount, 0);
    const totalLikes = articleStats.reduce((s, a) => s + a.likeCount, 0);
    const totalShares = articleStats.reduce((s, a) => s + a.shareCount, 0);
    const ratedArticles = articleStats.filter((a) => a.ratingCount > 0);
    const avgRating =
      ratedArticles.length > 0
        ? ratedArticles.reduce((s, a) => s + a.avgRating, 0) / ratedArticles.length
        : 0;

    // Top 5 by views
    const topArticles = [...articleStats]
      .sort((a, b) => b.viewCount - a.viewCount)
      .slice(0, 5);

    return {
      articles: articleStats,
      totals: { totalViews, totalLikes, avgRating, totalShares },
      topArticles,
    };
  },
});

// ── Manager Analytics ───────────────────────────────────────────────────

export const getManagerAnalytics = query({
  args: {
    period: v.optional(
      v.union(v.literal("week"), v.literal("month"), v.literal("allTime"))
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireManager(ctx);
    const period = args.period ?? "allTime";
    const periodStart = getPeriodStart(period);
    const prevRange = getPreviousPeriodRange(period);

    // Get team members
    const teamId = user.teamId;
    if (!teamId) {
      return {
        teamOverview: {
          totalEngagements: 0, avgEngagementLevel: 0, avgStreak: 0,
          prevTotalEngagements: null as number | null,
          prevAvgEngagementLevel: null as number | null,
          prevAvgStreak: null as number | null,
        },
        members: [],
        domainBreakdown: [] as { domainName: string; domainColor: string; count: number }[],
        allDomains: [] as { name: string; color: string }[],
        engagementTimeSeries: [] as { date: string; engagements: number; avgLevel: number }[],
        engagementFunnel: { clicked: 0, partial: 0, full: 0, shared: 0 },
        assignmentStats: { total: 0, completed: 0, inProgress: 0, overdue: 0, completionRate: 0 },
      };
    }

    const teamMembers = await ctx.db
      .query("users")
      .withIndex("by_team", (q) => q.eq("teamId", teamId))
      .collect();

    // Get all domains for lookup
    const allDomainsRaw = await ctx.db.query("domains").collect();
    const domainMap = new Map(allDomainsRaw.map((d: Doc<"domains">) => [d._id.toString(), d]));

    const domainCounts: Record<string, { name: string; color: string; count: number }> = {};
    let totalEngagements = 0;
    let engagementLevelSum = 0;
    let streakSum = 0;

    // Previous period accumulators
    let prevTotalEngagements = 0;
    let prevEngagementLevelSum = 0;
    let prevStreakSum = 0;

    // Funnel accumulators
    let funnelClicked = 0;
    let funnelPartial = 0;
    let funnelFull = 0;
    let funnelShared = 0;

    // Time series accumulator
    const timeSeriesBuckets: Record<string, { engagements: number; levelSum: number }> = {};

    const engagementLevelToNum: Record<string, number> = {
      none: 0, clicked: 1, partial: 2, full: 3,
    };

    const memberStats = await Promise.all(
      teamMembers.map(async (member: Doc<"users">) => {
        const interactions = await ctx.db
          .query("userArticleInteractions")
          .withIndex("by_user", (q) => q.eq("userId", member._id))
          .collect();

        const filtered = period === "allTime"
          ? interactions
          : interactions.filter((i: Doc<"userArticleInteractions">) => i.createdAt >= periodStart);

        // Previous period interactions for this member
        const prevFiltered = prevRange
          ? interactions.filter((i: Doc<"userArticleInteractions">) =>
              i.createdAt >= prevRange.start && i.createdAt < prevRange.end
            )
          : [];

        const articlesEngaged = filtered.length;
        totalEngagements += articlesEngaged;
        prevTotalEngagements += prevFiltered.length;

        const readingTime = filtered.reduce(
          (s: number, i: Doc<"userArticleInteractions">) => s + (i.readingTimeCredit ?? 0),
          0
        );

        const avgLevel =
          filtered.length > 0
            ? filtered.reduce(
                (s: number, i: Doc<"userArticleInteractions">) =>
                  s + (engagementLevelToNum[i.engagementLevel] ?? 0),
                0
              ) / filtered.length
            : 0;
        engagementLevelSum += avgLevel;

        // Previous period avg level for this member
        const prevAvgLevel =
          prevFiltered.length > 0
            ? prevFiltered.reduce(
                (s: number, i: Doc<"userArticleInteractions">) =>
                  s + (engagementLevelToNum[i.engagementLevel] ?? 0),
                0
              ) / prevFiltered.length
            : 0;
        prevEngagementLevelSum += prevAvgLevel;

        const streak = member.streakCount ?? 0;
        streakSum += streak;
        prevStreakSum += streak; // Streaks don't have historical snapshots

        // Engagement level breakdown for this member
        let memberClicked = 0;
        let memberPartial = 0;
        let memberFull = 0;

        // Engagement score: full=3, partial=1, share=1
        let engagementScore = 0;

        // Track domains engaged + time series + funnel
        const memberDomainCounts: Record<string, number> = {};
        for (const interaction of filtered) {
          // Funnel counts
          if (interaction.clicked) funnelClicked++;
          if (interaction.engagementLevel === "partial") funnelPartial++;
          if (interaction.engagementLevel === "full") funnelFull++;
          if (interaction.shared) funnelShared++;

          // Per-member breakdown
          if (interaction.engagementLevel === "clicked") memberClicked++;
          if (interaction.engagementLevel === "partial") { memberPartial++; engagementScore += 1; }
          if (interaction.engagementLevel === "full") { memberFull++; engagementScore += 3; }
          if (interaction.shared) engagementScore += 1;

          // Time series
          const bucket = getDateBucket(interaction.createdAt, period);
          if (!timeSeriesBuckets[bucket]) {
            timeSeriesBuckets[bucket] = { engagements: 0, levelSum: 0 };
          }
          timeSeriesBuckets[bucket].engagements++;
          timeSeriesBuckets[bucket].levelSum += engagementLevelToNum[interaction.engagementLevel] ?? 0;

          // Domain tracking
          const article = await ctx.db.get(interaction.articleId);
          if (article) {
            const domain = domainMap.get(article.domainId.toString());
            const domainName = domain?.name ?? "Unknown";
            const domainColor = domain?.color ?? "#94B8BF";
            memberDomainCounts[domainName] = (memberDomainCounts[domainName] || 0) + 1;
            if (!domainCounts[domainName]) {
              domainCounts[domainName] = { name: domainName, color: domainColor, count: 0 };
            }
            domainCounts[domainName].count++;
          }
        }

        // Top domain for this member
        const topDomain = Object.entries(memberDomainCounts).sort(
          (a, b) => b[1] - a[1]
        )[0];

        return {
          _id: member._id,
          name: member.name ?? member.email,
          avatarUrl: member.avatarUrl ?? null,
          articlesEngaged,
          readingTime: Math.round(readingTime * 10) / 10,
          streak,
          topDomain: topDomain ? topDomain[0] : "N/A",
          engagementScore,
          prevArticlesEngaged: prevFiltered.length,
          engagementLevelBreakdown: {
            clicked: memberClicked,
            partial: memberPartial,
            full: memberFull,
          },
        };
      })
    );

    const memberCount = teamMembers.length || 1;

    // Build time series array sorted by date
    const engagementTimeSeries = Object.entries(timeSeriesBuckets)
      .map(([date, data]) => ({
        date,
        engagements: data.engagements,
        avgLevel: data.engagements > 0
          ? Math.round((data.levelSum / data.engagements) * 100) / 100
          : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Build domain breakdown array
    const domainBreakdown = Object.values(domainCounts)
      .map((d) => ({ domainName: d.name, domainColor: d.color, count: d.count }))
      .sort((a, b) => b.count - a.count);

    // All domains for knowledge gap analysis
    const allDomains = allDomainsRaw.map((d: Doc<"domains">) => ({
      name: d.name,
      color: d.color ?? "#94B8BF",
    }));

    // Assignment stats for team members
    const memberIds = new Set(teamMembers.map((m: Doc<"users">) => m._id.toString()));
    const allAssignments = await ctx.db.query("assignments").collect();
    const teamAssignments = allAssignments.filter(
      (a) => memberIds.has(a.assignedTo.toString()) || a.assignedBy.toString() === user._id.toString()
    );
    const assignmentStats = {
      total: teamAssignments.length,
      completed: teamAssignments.filter((a) => a.status === "completed").length,
      inProgress: teamAssignments.filter((a) => a.status === "in_progress" || a.status === "assigned").length,
      overdue: teamAssignments.filter((a) => a.status === "overdue").length,
      completionRate: teamAssignments.length > 0
        ? Math.round((teamAssignments.filter((a) => a.status === "completed").length / teamAssignments.length) * 100)
        : 0,
    };

    return {
      teamOverview: {
        totalEngagements,
        avgEngagementLevel: Math.round((engagementLevelSum / memberCount) * 100) / 100,
        avgStreak: Math.round((streakSum / memberCount) * 10) / 10,
        prevTotalEngagements: prevRange ? prevTotalEngagements : null,
        prevAvgEngagementLevel: prevRange
          ? Math.round((prevEngagementLevelSum / memberCount) * 100) / 100
          : null,
        prevAvgStreak: prevRange
          ? Math.round((prevStreakSum / memberCount) * 10) / 10
          : null,
      },
      members: memberStats,
      domainBreakdown,
      allDomains,
      engagementTimeSeries,
      engagementFunnel: {
        clicked: funnelClicked,
        partial: funnelPartial,
        full: funnelFull,
        shared: funnelShared,
      },
      assignmentStats,
    };
  },
});

// ── Team Member Detail (Spotlight) ───────────────────────────────────────

export const getTeamMemberDetail = query({
  args: {
    memberId: v.id("users"),
    period: v.optional(
      v.union(v.literal("week"), v.literal("month"), v.literal("allTime"))
    ),
  },
  handler: async (ctx, args) => {
    const manager = await requireManager(ctx);
    const period = args.period ?? "allTime";
    const periodStart = getPeriodStart(period);

    const member = await ctx.db.get(args.memberId);
    if (!member) throw new Error("Member not found");

    // Verify same team
    if (manager.teamId && member.teamId !== manager.teamId) {
      throw new Error("Member is not on your team");
    }

    const interactions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", args.memberId))
      .collect();

    const filtered = period === "allTime"
      ? interactions
      : interactions.filter((i: Doc<"userArticleInteractions">) => i.createdAt >= periodStart);

    const allDomainsRaw = await ctx.db.query("domains").collect();
    const domainMap = new Map(allDomainsRaw.map((d: Doc<"domains">) => [d._id.toString(), d]));

    // Domain breakdown
    const domainCounts: Record<string, { name: string; count: number; color: string }> = {};

    // Time series
    const timeBuckets: Record<string, number> = {};

    // Recent activity
    const recentInteractions = [...filtered]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 10);

    const recentActivity = await Promise.all(
      recentInteractions.map(async (interaction) => {
        const article = await ctx.db.get(interaction.articleId);
        const domain = article ? domainMap.get(article.domainId.toString()) : null;
        return {
          title: article?.title ?? "Unknown",
          domain: domain?.name ?? "Unknown",
          engagementLevel: interaction.engagementLevel,
          date: interaction.createdAt,
        };
      })
    );

    for (const interaction of filtered) {
      // Time series
      const bucket = getDateBucket(interaction.createdAt, period);
      timeBuckets[bucket] = (timeBuckets[bucket] || 0) + 1;

      // Domain tracking
      const article = await ctx.db.get(interaction.articleId);
      if (article) {
        const domain = domainMap.get(article.domainId.toString());
        const name = domain?.name ?? "Unknown";
        const color = domain?.color ?? "#94B8BF";
        if (!domainCounts[name]) domainCounts[name] = { name, count: 0, color };
        domainCounts[name].count++;
      }
    }

    // Badges
    const userBadges = await ctx.db
      .query("userBadges")
      .withIndex("by_user", (q) => q.eq("userId", args.memberId))
      .collect();

    const badges = await Promise.all(
      userBadges.map(async (ub) => {
        const badge = await ctx.db.get(ub.badgeId);
        return {
          badgeId: badge?.badgeId ?? "",
          label: badge?.label ?? "",
          icon: badge?.icon ?? "",
          earnedAt: ub.earnedAt,
        };
      })
    );

    // Assignments
    const allAssignments = await ctx.db
      .query("assignments")
      .withIndex("by_assigned_to", (q) => q.eq("assignedTo", args.memberId))
      .collect();

    return {
      member: {
        name: member.name ?? member.email,
        email: member.email,
        avatarUrl: member.avatarUrl ?? null,
      },
      streak: member.streakCount ?? 0,
      domainBreakdown: Object.values(domainCounts).sort((a, b) => b.count - a.count),
      engagementTimeSeries: Object.entries(timeBuckets)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      recentActivity,
      badges,
      assignments: {
        total: allAssignments.length,
        completed: allAssignments.filter((a) => a.status === "completed").length,
        inProgress: allAssignments.filter((a) => a.status === "in_progress" || a.status === "assigned").length,
        overdue: allAssignments.filter((a) => a.status === "overdue").length,
      },
    };
  },
});

// ── Admin Analytics ─────────────────────────────────────────────────────

export const getAdminAnalytics = query({
  args: {
    period: v.optional(
      v.union(v.literal("week"), v.literal("month"), v.literal("allTime"))
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const period = args.period ?? "allTime";
    const periodStart = getPeriodStart(period);

    // All users
    const allUsers = await ctx.db.query("users").collect();

    // All articles
    const allArticles = await ctx.db.query("articles").collect();
    const articlesInPeriod = period === "allTime"
      ? allArticles
      : allArticles.filter((a: Doc<"articles">) => a.createdAt >= periodStart);

    const publishedArticles = articlesInPeriod.filter(
      (a: Doc<"articles">) => a.status === "published" || a.status === "pushed"
    );

    // All interactions
    const allInteractions = await ctx.db.query("userArticleInteractions").collect();
    const interactionsInPeriod = period === "allTime"
      ? allInteractions
      : allInteractions.filter((i: Doc<"userArticleInteractions">) => i.createdAt >= periodStart);

    // Active users (users with at least 1 interaction in period)
    const activeUserIds = new Set(
      interactionsInPeriod.map((i: Doc<"userArticleInteractions">) => i.userId.toString())
    );

    // Avg streak
    const totalStreak = allUsers.reduce(
      (s: number, u: Doc<"users">) => s + (u.streakCount ?? 0),
      0
    );
    const avgStreak = allUsers.length > 0 ? totalStreak / allUsers.length : 0;

    // ── Team comparison ─────────────────────────────────────────────
    const allTeams = await ctx.db.query("teams").collect();
    const teamComparison = await Promise.all(
      allTeams.map(async (team: Doc<"teams">) => {
        const members = allUsers.filter(
          (u: Doc<"users">) => u.teamId?.toString() === team._id.toString()
        );
        const memberIds = new Set(members.map((m: Doc<"users">) => m._id.toString()));
        const teamInteractions = interactionsInPeriod.filter(
          (i: Doc<"userArticleInteractions">) => memberIds.has(i.userId.toString())
        );
        const activeMembers = new Set(
          teamInteractions.map((i: Doc<"userArticleInteractions">) => i.userId.toString())
        ).size;

        const engagementLevelToNum: Record<string, number> = {
          none: 0, clicked: 1, partial: 2, full: 3,
        };
        const avgEngagement =
          teamInteractions.length > 0
            ? teamInteractions.reduce(
                (s: number, i: Doc<"userArticleInteractions">) =>
                  s + (engagementLevelToNum[i.engagementLevel] ?? 0),
                0
              ) / teamInteractions.length
            : 0;

        return {
          _id: team._id,
          name: team.name,
          totalEngagements: teamInteractions.length,
          avgEngagement: Math.round(avgEngagement * 100) / 100,
          activeMembers,
          totalMembers: members.length,
        };
      })
    );

    // ── Domain stats ────────────────────────────────────────────────
    const allDomains = await ctx.db.query("domains").collect();
    const domainStats = allDomains.map((domain: Doc<"domains">) => {
      const domainArticles = articlesInPeriod.filter(
        (a: Doc<"articles">) => a.domainId.toString() === domain._id.toString()
      );
      const domainArticleIds = new Set(
        domainArticles.map((a: Doc<"articles">) => a._id.toString())
      );
      const domainInteractions = interactionsInPeriod.filter(
        (i: Doc<"userArticleInteractions">) => domainArticleIds.has(i.articleId.toString())
      );
      const engagementRate =
        domainArticles.length > 0
          ? domainInteractions.length / domainArticles.length
          : 0;

      return {
        _id: domain._id,
        name: domain.name,
        articleCount: domainArticles.length,
        engagementCount: domainInteractions.length,
        engagementRate: Math.round(engagementRate * 100) / 100,
      };
    });

    // ── Content health ──────────────────────────────────────────────
    const now = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    const expiringSoon = allArticles.filter(
      (a: Doc<"articles">) =>
        a.expiryDate &&
        a.expiryDate > now &&
        a.expiryDate < now + thirtyDaysMs &&
        a.status !== "archived" &&
        a.status !== "deprecated"
    ).length;

    const deprecated = allArticles.filter(
      (a: Doc<"articles">) => a.status === "deprecated"
    ).length;

    const lowEngagement = allArticles.filter(
      (a: Doc<"articles">) =>
        (a.status === "published" || a.status === "pushed") &&
        (a.viewCount ?? 0) < 5
    ).length;

    return {
      overview: {
        activeUsers: activeUserIds.size,
        totalArticles: publishedArticles.length,
        totalEngagements: interactionsInPeriod.length,
        avgStreak: Math.round(avgStreak * 10) / 10,
      },
      teamComparison,
      domainStats,
      contentHealth: {
        expiringSoon,
        deprecated,
        lowEngagement,
      },
    };
  },
});
