import { mutation } from "./_generated/server";
import { requireAdmin } from "./authHelpers";
import { Id } from "./_generated/dataModel";
import { ARTICLE_DOMAINS, ARTICLES_DATA, ArticleInput } from "./seedData";

/** Delete all articles, interactions, and related data so seedArticles can run fresh. */
export const clearArticlesForReseed = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    // Delete interactions first (foreign key to articles)
    const interactions = await ctx.db.query("userArticleInteractions").collect();
    for (const i of interactions) {
      await ctx.db.delete(i._id);
    }

    // Delete bookmarks
    const bookmarks = await ctx.db.query("bookmarks").collect();
    for (const b of bookmarks) {
      await ctx.db.delete(b._id);
    }

    // Delete article tags
    const articleTags = await ctx.db.query("articleTags").collect();
    for (const t of articleTags) {
      await ctx.db.delete(t._id);
    }

    // Delete share links
    const shareLinks = await ctx.db.query("shareLinks").collect();
    for (const s of shareLinks) {
      await ctx.db.delete(s._id);
    }

    // Delete collection articles
    const collectionArticles = await ctx.db.query("collectionArticles").collect();
    for (const c of collectionArticles) {
      await ctx.db.delete(c._id);
    }

    // Delete learning path items
    const lpItems = await ctx.db.query("learningPathItems").collect();
    for (const item of lpItems) {
      await ctx.db.delete(item._id);
    }

    // Delete learning path progress
    const lpProgress = await ctx.db.query("userLearningPathProgress").collect();
    for (const p of lpProgress) {
      await ctx.db.delete(p._id);
    }

    // Delete learning paths
    const lps = await ctx.db.query("learningPaths").collect();
    for (const lp of lps) {
      await ctx.db.delete(lp._id);
    }

    // Delete articles
    const articles = await ctx.db.query("articles").collect();
    for (const a of articles) {
      await ctx.db.delete(a._id);
    }

    return {
      deleted: {
        articles: articles.length,
        interactions: interactions.length,
        bookmarks: bookmarks.length,
        articleTags: articleTags.length,
        shareLinks: shareLinks.length,
        collectionArticles: collectionArticles.length,
        learningPathItems: lpItems.length,
        learningPathProgress: lpProgress.length,
        learningPaths: lps.length,
      },
    };
  },
});

export const seedArticles = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireAdmin(ctx);
    const now = Date.now();

    const articles: ArticleInput[] = ARTICLES_DATA;

    // ── Step 1: Ensure all required domains exist ─────────────────────
    // Build a slug → Id map so we can resolve domainId for each article
    const domainMap = new Map<string, Id<"domains">>();

    // Collect all unique domain slugs from articles
    const neededSlugs = Array.from(new Set(articles.map((a: ArticleInput) => a.domainSlug)));

    for (const slug of neededSlugs) {
      // Check if domain already exists
      const existing = await ctx.db
        .query("domains")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();

      if (existing) {
        domainMap.set(slug, existing._id);
      } else {
        // Create the domain
        const meta = ARTICLE_DOMAINS[slug];
        if (!meta) {
          throw new Error(`Unknown domain slug: ${slug}`);
        }
        const id = await ctx.db.insert("domains", {
          name: meta.name,
          slug,
          icon: meta.icon,
          color: meta.color,
          description: meta.description,
          isActive: true,
          createdAt: now,
        });
        domainMap.set(slug, id);
      }
    }

    // ── Step 2: Collect existing article URLs to skip duplicates ──────
    const allArticles = await ctx.db.query("articles").collect();
    const existingUrls = new Set(allArticles.map((a: { url: string }) => a.url));

    // ── Step 3: Insert articles that don't already exist ─────────────
    let created = 0;
    let skipped = 0;

    for (const article of articles) {
      if (existingUrls.has(article.url)) {
        skipped++;
        continue;
      }

      const domainId = domainMap.get(article.domainSlug);
      if (!domainId) {
        throw new Error(
          `Domain not found for slug: ${article.domainSlug}`
        );
      }

      const articleCreatedAt = article.daysAgo
        ? now - article.daysAgo * 24 * 60 * 60 * 1000
        : now;

      await ctx.db.insert("articles", {
        title: article.title,
        url: article.url,
        description: article.description,
        curatorNote: article.curatorNote,
        domainId,
        difficulty: article.difficulty,
        templateType: article.templateType,
        isInternal: article.isInternal,
        estimatedReadTime: article.estimatedReadTime,
        status: article.status,
        createdBy: user._id,
        coverImage: article.coverImage,
        viewCount: article.viewCount ?? 0,
        likeCount: article.likeCount ?? 0,
        avgRating: article.avgRating ?? 0,
        ratingCount: article.ratingCount ?? 0,
        shareCount: article.shareCount ?? 0,
        createdAt: articleCreatedAt,
        updatedAt: now,
      });

      created++;
    }

    return {
      articlesCreated: created,
      articlesSkipped: skipped,
      totalProcessed: articles.length,
    };
  },
});

