import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireAuth } from "./authHelpers";
import { Doc, Id } from "./_generated/dataModel";

export const getPersonalizedFeed = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    // Fetch all published and pushed articles
    const publishedArticles = await ctx.db
      .query("articles")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();
    const pushedArticles = await ctx.db
      .query("articles")
      .withIndex("by_status", (q) => q.eq("status", "pushed"))
      .collect();
    const allArticles = [...publishedArticles, ...pushedArticles];

    // Fetch user's interactions
    const myInteractions = await ctx.db
      .query("userArticleInteractions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const interactionByArticle = new Map(
      myInteractions.map((i) => [i.articleId.toString(), i])
    );

    const userDomainIds = new Set(
      (user.interestDomainIds ?? []).map((id: Id<"domains">) => id.toString())
    );

    // ── 1. Pushed ──────────────────────────────────────────────────────
    // B-10: Only articles with status === "pushed" appear here (already
    // guaranteed by the pushedArticles query). When the user has domain
    // preferences, scope to those domains; otherwise show all pushed.
    const hasUserDomains = userDomainIds.size > 0;
    const pushed = pushedArticles
      .filter(
        (a) => !hasUserDomains || userDomainIds.has(a.domainId.toString())
      )
      .slice(0, 3);

    // ── 2. Continue Reading ────────────────────────────────────────────
    const clickedInteractions = myInteractions.filter(
      (i) => i.engagementLevel === "clicked"
    );
    const continueReadingArticles: Doc<"articles">[] = [];
    for (const interaction of clickedInteractions) {
      if (continueReadingArticles.length >= 5) break;
      const article = await ctx.db.get(interaction.articleId);
      if (
        article &&
        (article.status === "published" || article.status === "pushed")
      ) {
        continueReadingArticles.push(article);
      }
    }

    // ── 3. New For You ─────────────────────────────────────────────────
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const dayAgo = now - 24 * 60 * 60 * 1000;
    const threeDaysAgo = now - 3 * 24 * 60 * 60 * 1000;

    // B-11: Consider both createdAt and updatedAt for recency eligibility.
    // An article is "recent" if it was created OR updated within the last 7 days.
    const recentArticles = allArticles.filter(
      (a) => a.createdAt >= weekAgo || a.updatedAt >= weekAgo
    );

    // PRF-01: Build per-domain difficulty map for scoring
    const domainDifficultyMap = new Map<string, string>();
    if (user.domainDifficulties) {
      for (const dd of user.domainDifficulties) {
        domainDifficultyMap.set(dd.domainId.toString(), dd.difficulty);
      }
    }

    // B-13: When the user has domain preferences, only include articles from
    // those domains in the "New For You" section.
    const forYouCandidates = hasUserDomains
      ? recentArticles.filter((a) =>
          userDomainIds.has(a.domainId.toString())
        )
      : recentArticles;

    const scored = forYouCandidates.map((article) => {
      let score = 0;

      // Domain Match (+3) — always true when hasUserDomains (pre-filtered),
      // but still useful for the no-preferences case to boost subscribed domains.
      if (userDomainIds.has(article.domainId.toString())) {
        score += 3;
      }

      // B-14: Difficulty Match — check per-domain preference first, fallback
      // to global. +2 for match; -2 penalty for mismatch when user has a pref.
      const domainDifficulty = domainDifficultyMap.get(article.domainId.toString());
      const preferredDiff = domainDifficulty ?? user.preferredDifficulty;
      if (preferredDiff) {
        if (article.difficulty === preferredDiff) {
          score += 2;
        } else {
          score -= 2;
        }
      }

      // B-11: Recency Boost — use the most recent of createdAt / updatedAt
      const latestTimestamp = Math.max(article.createdAt, article.updatedAt);
      if (latestTimestamp >= dayAgo) {
        score += 3;
      } else if (latestTimestamp >= threeDaysAgo) {
        score += 2;
      } else {
        score += 1;
      }

      // Pushed Status (+5)
      if (article.status === "pushed") {
        score += 5;
      }

      return { article, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const newForYou = scored.slice(0, 10).map((s) => s.article);

    // ── 4. Popular This Week ───────────────────────────────────────────
    const popularSorted = [...recentArticles].sort((a, b) => {
      const scoreA =
        (a.viewCount ?? 0) + (a.likeCount ?? 0) * 2 + (a.shareCount ?? 0) * 3;
      const scoreB =
        (b.viewCount ?? 0) + (b.likeCount ?? 0) * 2 + (b.shareCount ?? 0) * 3;
      return scoreB - scoreA;
    });
    const popularThisWeek = popularSorted.slice(0, 10);

    // ── 5. From Your Team ──────────────────────────────────────────────
    let fromYourTeam: Doc<"articles">[] = [];

    if (user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_team", (q) => q.eq("teamId", user.teamId!))
        .collect();

      const teammateIds = teamMembers
        .filter((m) => m._id.toString() !== user._id.toString())
        .map((m) => m._id);

      const seenArticleIds = new Set<string>();

      for (const teammateId of teammateIds) {
        const teammateInteractions = await ctx.db
          .query("userArticleInteractions")
          .withIndex("by_user_and_engagement", (q) =>
            q.eq("userId", teammateId).eq("engagementLevel", "full")
          )
          .collect();

        for (const interaction of teammateInteractions) {
          const articleIdStr = interaction.articleId.toString();
          if (seenArticleIds.has(articleIdStr)) continue;
          seenArticleIds.add(articleIdStr);

          const article = await ctx.db.get(interaction.articleId);
          if (
            article &&
            (article.status === "published" || article.status === "pushed")
          ) {
            fromYourTeam.push(article);
          }
          if (fromYourTeam.length >= 5) break;
        }
        if (fromYourTeam.length >= 5) break;
      }
    }

    // Enrich all articles with domain data for card rendering
    const enrichWithDomain = async (articles: Doc<"articles">[]) => {
      return Promise.all(
        articles.map(async (article) => {
          const domain = await ctx.db.get(article.domainId);
          return {
            ...article,
            domain: domain
              ? { name: domain.name, color: domain.color }
              : null,
          };
        })
      );
    };

    return {
      pushed: await enrichWithDomain(pushed),
      continueReading: await enrichWithDomain(continueReadingArticles),
      newForYou: await enrichWithDomain(newForYou),
      popularThisWeek: await enrichWithDomain(popularThisWeek),
      fromYourTeam: await enrichWithDomain(fromYourTeam),
    };
  },
});

export const getPreviewArticles = query({
  args: { domainIds: v.array(v.id("domains")) },
  handler: async (ctx, args) => {
    await requireAuth(ctx);
    if (args.domainIds.length === 0) return [];

    const results: Doc<"articles">[] = [];
    for (const domainId of args.domainIds) {
      const articles = await ctx.db
        .query("articles")
        .withIndex("by_domain_and_status", (q: any) =>
          q.eq("domainId", domainId).eq("status", "published")
        )
        .take(2);
      results.push(...articles);
    }

    // Deduplicate, limit to 4, enrich with domain data
    const seen = new Set<string>();
    const unique = results
      .filter((a) => {
        if (seen.has(a._id.toString())) return false;
        seen.add(a._id.toString());
        return true;
      })
      .slice(0, 4);

    return Promise.all(
      unique.map(async (article) => {
        const domain = await ctx.db.get(article.domainId);
        return {
          ...article,
          domain: domain ? { name: domain.name, color: domain.color } : null,
        };
      })
    );
  },
});

export const getDomainSummaries = query({
  args: {},
  handler: async (ctx) => {
    const domains = await ctx.db.query("domains").collect();

    const summaries = await Promise.all(
      domains.map(async (domain) => {
        const publishedArticles = await ctx.db
          .query("articles")
          .withIndex("by_domain_and_status", (q) =>
            q.eq("domainId", domain._id).eq("status", "published")
          )
          .collect();
        const pushedArticles = await ctx.db
          .query("articles")
          .withIndex("by_domain_and_status", (q) =>
            q.eq("domainId", domain._id).eq("status", "pushed")
          )
          .collect();

        return {
          domainId: domain._id,
          name: domain.name,
          slug: domain.slug,
          color: domain.color,
          icon: domain.icon,
          articleCount: publishedArticles.length + pushedArticles.length,
        };
      })
    );

    return summaries;
  },
});
