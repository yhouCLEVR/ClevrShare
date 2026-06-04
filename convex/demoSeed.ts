import { mutation, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireAdmin } from "./authHelpers";
import { Id } from "./_generated/dataModel";
import { ARTICLE_DOMAINS, ARTICLES_DATA } from "./seedData";

// ── Constants ────────────────────────────────────────────────────────────────

const DEMO_USER_EMAILS = [
  "employee+clerk_test@clevr.dev",
  "creator+clerk_test@clevr.dev",
  "manager+clerk_test@clevr.dev",
  "admin+clerk_test@clevr.dev",
];

const FAKE_USERS = [
  { name: "Lotte van den Berg", email: "lotte.vandenberg@clevr-demo.dev" },
  { name: "Daan Bakker", email: "daan.bakker@clevr-demo.dev" },
  { name: "Sophie Visser", email: "sophie.visser@clevr-demo.dev" },
  { name: "Bram de Groot", email: "bram.degroot@clevr-demo.dev" },
  { name: "Eva Jansen", email: "eva.jansen@clevr-demo.dev" },
  { name: "Lars Mulder", email: "lars.mulder@clevr-demo.dev" },
  { name: "Anna Smit", email: "anna.smit@clevr-demo.dev" },
  { name: "Thijs de Boer", email: "thijs.deboer@clevr-demo.dev" },
  { name: "Mila Hendriks", email: "mila.hendriks@clevr-demo.dev" },
  { name: "Ruben Peters", email: "ruben.peters@clevr-demo.dev" },
  { name: "Nora Dekker", email: "nora.dekker@clevr-demo.dev" },
  { name: "Finn van Dijk", email: "finn.vandijk@clevr-demo.dev" },
  { name: "Julia Meijer", email: "julia.meijer@clevr-demo.dev" },
  { name: "Sven de Vries", email: "sven.devries@clevr-demo.dev" },
  { name: "Lisa Vermeer", email: "lisa.vermeer@clevr-demo.dev" },
  { name: "Kai Dijkstra", email: "kai.dijkstra@clevr-demo.dev" },
  { name: "Fenna Bos", email: "fenna.bos@clevr-demo.dev" },
  { name: "Max van Leeuwen", email: "max.vanleeuwen@clevr-demo.dev" },
  { name: "Iris Kok", email: "iris.kok@clevr-demo.dev" },
  { name: "Sem Brouwer", email: "sem.brouwer@clevr-demo.dev" },
];

const JOB_FUNCTION_NAMES = [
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

const DEMO_USER_JOB_MAP: Record<string, string> = {
  "employee+clerk_test@clevr.dev": "Full-Stack Developer",
  "creator+clerk_test@clevr.dev": "UX Designer",
  "manager+clerk_test@clevr.dev": "Project Manager",
  "admin+clerk_test@clevr.dev": "Solution Architect",
};

const EMOJI_REACTIONS = ["helpful", "mindBlown", "fire", "love", "clap", "think"];

// Deterministic PRNG (mulberry32)
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Tables to clear ──────────────────────────────────────────────────────────

const TABLES_TO_CLEAR = [
  "userArticleInteractions",
  "bookmarks",
  "learningPathBookmarks",
  "articleTags",
  "shareLinks",
  "collectionArticles",
  "collections",
  "articleSubmissions",
  "notifications",
  "newsletterDigests",
  "fileMetadata",
  "learningPathItems",
  "userLearningPathProgress",
  "learningPaths",
  "assignments",
  "resourceTasks",
  "subscriptions",
  "feedbackItems",
  "userBadges",
  "tags",
  "articles",
] as const;

// ── Public mutations ─────────────────────────────────────────────────────────

export const clearDemoEnv = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    await ctx.scheduler.runAfter(0, internal.demoSeed.internalClearDemoEnv, {});
    return { status: "Clearing demo environment... This may take a few seconds." };
  },
});

export const populateDemoEnv = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const existingArticle = await ctx.db.query("articles").first();
    if (existingArticle) {
      throw new Error("Articles table is not empty. Please clear the demo environment first.");
    }
    await ctx.scheduler.runAfter(0, internal.demoSeed.phase1_usersAndTeam, {});
    return { status: "Populating demo environment... All 6 phases will run automatically (~20s)." };
  },
});

// ── Internal: Clear ──────────────────────────────────────────────────────────

export const internalClearDemoEnv = internalMutation({
  args: {},
  handler: async (ctx) => {
    // 1. Delete rows from all content tables
    for (const table of TABLES_TO_CLEAR) {
      const rows = await ctx.db.query(table).collect();
      for (const row of rows) {
        await ctx.db.delete(row._id);
      }
    }

    // 2. Delete all teams
    const teams = await ctx.db.query("teams").collect();
    for (const team of teams) {
      await ctx.db.delete(team._id);
    }

    // 3. Delete non-demo users
    const allUsers = await ctx.db.query("users").collect();
    for (const user of allUsers) {
      if (!user.email || !DEMO_USER_EMAILS.includes(user.email.toLowerCase())) {
        await ctx.db.delete(user._id);
      } else {
        // Reset demo users
        await ctx.db.patch(user._id, {
          streakCount: 0,
          lastStreakDate: undefined,
          teamId: undefined,
          updatedAt: Date.now(),
        });
      }
    }
  },
});

// ── Phase 1: Users & Team ────────────────────────────────────────────────────

export const phase1_usersAndTeam = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rand = seededRandom(42);

    // Seed job functions if missing any
    const existingJFs = await ctx.db.query("jobFunctions").collect();
    const existingJFNames = new Set(existingJFs.map((jf) => jf.name));
    for (const name of JOB_FUNCTION_NAMES) {
      if (!existingJFNames.has(name)) {
        await ctx.db.insert("jobFunctions", { name, createdAt: now });
      }
    }

    // Build job function lookup
    const allJobFunctions = await ctx.db.query("jobFunctions").collect();
    const jobFunctionByName = new Map(allJobFunctions.map((jf) => [jf.name, jf._id]));
    const jobFunctionIds = allJobFunctions.map((jf) => jf._id);

    // Find demo manager
    const managerUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "manager+clerk_test@clevr.dev"))
      .first();

    const adminUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "admin+clerk_test@clevr.dev"))
      .first();

    const teamManager = managerUser ?? adminUser;
    if (!teamManager) {
      throw new Error("No demo manager or admin user found. Sign in with test accounts first.");
    }

    // Create team
    const teamId = await ctx.db.insert("teams", {
      name: "Digital Solutions",
      managerIds: [teamManager._id],
      createdAt: now,
    });

    // Get all domains for random assignment
    const domains = await ctx.db.query("domains").collect();
    const domainIds = domains.map((d) => d._id);
    const difficulties: ("beginner" | "intermediate" | "expert")[] = ["beginner", "intermediate", "expert"];

    // Insert 20 fake users
    const fakeUserIds: Id<"users">[] = [];
    for (const fakeUser of FAKE_USERS) {
      // Random 2-5 interest domains
      const numDomains = 2 + Math.floor(rand() * 4);
      const shuffled = [...domainIds].sort(() => rand() - 0.5);
      const interestDomainIds = shuffled.slice(0, Math.min(numDomains, shuffled.length));

      const streakCount = Math.floor(rand() * 15); // 0-14

      // Pick 1 random job function
      const randomJfId = jobFunctionIds[Math.floor(rand() * jobFunctionIds.length)];

      const userId = await ctx.db.insert("users", {
        name: fakeUser.name,
        email: fakeUser.email,
        roles: ["employee"],
        teamId,
        jobFunctionIds: [randomJfId],
        interestDomainIds,
        preferredDifficulty: difficulties[Math.floor(rand() * 3)],
        onboardingCompleted: true,
        streakCount,
        lastStreakDate: streakCount > 0
          ? new Date(now - Math.floor(rand() * 2) * 86400000).toISOString().split("T")[0]
          : undefined,
        createdAt: now - 30 * 86400000,
        updatedAt: now,
      });
      fakeUserIds.push(userId);
    }

    // Assign demo users to team + job functions
    const demoUsers = await ctx.db.query("users").collect();
    for (const user of demoUsers) {
      if (user.email && DEMO_USER_EMAILS.includes(user.email.toLowerCase())) {
        const jfName = DEMO_USER_JOB_MAP[user.email.toLowerCase()];
        const jfId = jfName ? jobFunctionByName.get(jfName) : undefined;
        await ctx.db.patch(user._id, {
          teamId,
          ...(jfId ? { jobFunctionIds: [jfId] } : {}),
          updatedAt: now,
        });
      }
    }

    await ctx.scheduler.runAfter(0, internal.demoSeed.phase2_articles, {});
  },
});

// ── Phase 2: Articles ────────────────────────────────────────────────────────

export const phase2_articles = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // Find creator user
    const creatorUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "creator+clerk_test@clevr.dev"))
      .first();
    const adminUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "admin+clerk_test@clevr.dev"))
      .first();
    const createdBy = (creatorUser ?? adminUser)?._id;
    if (!createdBy) {
      throw new Error("No creator or admin user found.");
    }

    // Ensure all domains exist
    const domainMap = new Map<string, Id<"domains">>();
    const neededSlugs = Array.from(new Set(ARTICLES_DATA.map((a) => a.domainSlug)));

    for (const slug of neededSlugs) {
      const existing = await ctx.db
        .query("domains")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();

      if (existing) {
        domainMap.set(slug, existing._id);
      } else {
        const meta = ARTICLE_DOMAINS[slug];
        if (!meta) throw new Error(`Unknown domain slug: ${slug}`);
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

    // Insert articles with ZERO counters
    for (const article of ARTICLES_DATA) {
      const domainId = domainMap.get(article.domainSlug)!;
      const articleCreatedAt = article.daysAgo
        ? now - article.daysAgo * 86400000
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
        createdBy,
        coverImage: article.coverImage,
        viewCount: 0,
        likeCount: 0,
        avgRating: 0,
        ratingCount: 0,
        shareCount: 0,
        createdAt: articleCreatedAt,
        updatedAt: now,
      });
    }

    await ctx.scheduler.runAfter(0, internal.demoSeed.phase3_interactions_batch1, {});
  },
});

// ── Phase 3: Interactions batch 1 (users 0-11) ──────────────────────────────

export const phase3_interactions_batch1 = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rand = seededRandom(1337);

    // Get all users on the team (fake + demo)
    const allUsers = await ctx.db.query("users").collect();
    const teamUsers = allUsers.filter(
      (u) => u.email?.endsWith("@clevr-demo.dev") || (u.email ? DEMO_USER_EMAILS.includes(u.email.toLowerCase()) : false)
    );
    const batch1Users = teamUsers.slice(0, 12);

    // Get published/pushed articles
    const allArticles = await ctx.db.query("articles").collect();
    const publishedArticles = allArticles.filter(
      (a) => a.status === "published" || a.status === "pushed"
    );

    if (publishedArticles.length === 0) return;

    // Track counter updates
    const counterUpdates = new Map<string, { views: number; likes: number; shares: number; ratings: number[]; }>();
    for (const a of publishedArticles) {
      counterUpdates.set(a._id, { views: 0, likes: 0, shares: 0, ratings: [] });
    }

    for (const user of batch1Users) {
      // Pick 15-40 random articles
      const numArticles = 15 + Math.floor(rand() * 26);
      const shuffled = [...publishedArticles].sort(() => rand() - 0.5);
      const selectedArticles = shuffled.slice(0, Math.min(numArticles, shuffled.length));

      for (const article of selectedArticles) {
        const roll = rand();
        const daysAgo = Math.floor(rand() * 30);
        const createdAt = now - daysAgo * 86400000;

        let engagementLevel: "clicked" | "partial" | "full";
        let liked = false;
        let rating: number | undefined;
        let reactions: string[] | undefined;
        let readingTimeCredit: number;
        let shared = false;
        let markedAsRead = false;

        if (roll < 0.40) {
          // Clicked only
          engagementLevel = "clicked";
          readingTimeCredit = Math.round(article.estimatedReadTime * 0.1);
        } else if (roll < 0.65) {
          // Partial
          engagementLevel = "partial";
          readingTimeCredit = Math.round(article.estimatedReadTime * 0.5);
          if (rand() > 0.5) {
            liked = true;
          } else {
            const numReactions = 1 + Math.floor(rand() * 2);
            reactions = [];
            for (let r = 0; r < numReactions; r++) {
              reactions.push(EMOJI_REACTIONS[Math.floor(rand() * EMOJI_REACTIONS.length)]);
            }
          }
        } else if (roll < 0.90) {
          // Full
          engagementLevel = "full";
          readingTimeCredit = article.estimatedReadTime;
          liked = true;
          rating = 3 + Math.floor(rand() * 3); // 3-5
          if (rand() > 0.6) {
            reactions = [EMOJI_REACTIONS[Math.floor(rand() * EMOJI_REACTIONS.length)]];
          }
          markedAsRead = true;
        } else {
          // Clicked + shared
          engagementLevel = "clicked";
          readingTimeCredit = Math.round(article.estimatedReadTime * 0.1);
          shared = true;
        }

        // 10% bonus share on non-shared
        if (!shared && rand() < 0.10) {
          shared = true;
        }

        // 30% chance marked as read for non-full
        if (!markedAsRead && rand() < 0.30) {
          markedAsRead = true;
        }

        await ctx.db.insert("userArticleInteractions", {
          userId: user._id,
          articleId: article._id,
          clicked: true,
          clickedAt: createdAt,
          liked: liked || undefined,
          rating,
          reactions: reactions && reactions.length > 0 ? reactions : undefined,
          shared: shared || undefined,
          markedAsRead: markedAsRead || undefined,
          engagementLevel,
          readingTimeCredit,
          createdAt,
          updatedAt: createdAt,
        });

        // Track counters
        const counters = counterUpdates.get(article._id)!;
        counters.views++;
        if (liked) counters.likes++;
        if (shared) counters.shares++;
        if (rating) counters.ratings.push(rating);
      }
    }

    // Update article counters
    for (const [articleId, counters] of counterUpdates) {
      if (counters.views === 0) continue;
      const article = await ctx.db.get(articleId as Id<"articles">);
      if (!article) continue;

      const avgRating = counters.ratings.length > 0
        ? Math.round((counters.ratings.reduce((a, b) => a + b, 0) / counters.ratings.length) * 10) / 10
        : 0;

      await ctx.db.patch(article._id, {
        viewCount: (article.viewCount ?? 0) + counters.views,
        likeCount: (article.likeCount ?? 0) + counters.likes,
        shareCount: (article.shareCount ?? 0) + counters.shares,
        avgRating: avgRating || article.avgRating,
        ratingCount: (article.ratingCount ?? 0) + counters.ratings.length,
        updatedAt: now,
      });
    }

    await ctx.scheduler.runAfter(0, internal.demoSeed.phase4_interactions_batch2, {});
  },
});

// ── Phase 4: Interactions batch 2 (users 12-23) ─────────────────────────────

export const phase4_interactions_batch2 = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rand = seededRandom(7777);

    const allUsers = await ctx.db.query("users").collect();
    const teamUsers = allUsers.filter(
      (u) => u.email?.endsWith("@clevr-demo.dev") || (u.email ? DEMO_USER_EMAILS.includes(u.email.toLowerCase()) : false)
    );
    const batch2Users = teamUsers.slice(12);

    const allArticles = await ctx.db.query("articles").collect();
    const publishedArticles = allArticles.filter(
      (a) => a.status === "published" || a.status === "pushed"
    );

    if (publishedArticles.length === 0) return;

    const counterUpdates = new Map<string, { views: number; likes: number; shares: number; ratings: number[]; }>();
    for (const a of publishedArticles) {
      counterUpdates.set(a._id, { views: 0, likes: 0, shares: 0, ratings: [] });
    }

    for (const user of batch2Users) {
      const numArticles = 15 + Math.floor(rand() * 26);
      const shuffled = [...publishedArticles].sort(() => rand() - 0.5);
      const selectedArticles = shuffled.slice(0, Math.min(numArticles, shuffled.length));

      for (const article of selectedArticles) {
        const roll = rand();
        const daysAgo = Math.floor(rand() * 30);
        const createdAt = now - daysAgo * 86400000;

        let engagementLevel: "clicked" | "partial" | "full";
        let liked = false;
        let rating: number | undefined;
        let reactions: string[] | undefined;
        let readingTimeCredit: number;
        let shared = false;
        let markedAsRead = false;

        if (roll < 0.40) {
          engagementLevel = "clicked";
          readingTimeCredit = Math.round(article.estimatedReadTime * 0.1);
        } else if (roll < 0.65) {
          engagementLevel = "partial";
          readingTimeCredit = Math.round(article.estimatedReadTime * 0.5);
          if (rand() > 0.5) {
            liked = true;
          } else {
            const numReactions = 1 + Math.floor(rand() * 2);
            reactions = [];
            for (let r = 0; r < numReactions; r++) {
              reactions.push(EMOJI_REACTIONS[Math.floor(rand() * EMOJI_REACTIONS.length)]);
            }
          }
        } else if (roll < 0.90) {
          engagementLevel = "full";
          readingTimeCredit = article.estimatedReadTime;
          liked = true;
          rating = 3 + Math.floor(rand() * 3);
          if (rand() > 0.6) {
            reactions = [EMOJI_REACTIONS[Math.floor(rand() * EMOJI_REACTIONS.length)]];
          }
          markedAsRead = true;
        } else {
          engagementLevel = "clicked";
          readingTimeCredit = Math.round(article.estimatedReadTime * 0.1);
          shared = true;
        }

        if (!shared && rand() < 0.10) shared = true;
        if (!markedAsRead && rand() < 0.30) markedAsRead = true;

        await ctx.db.insert("userArticleInteractions", {
          userId: user._id,
          articleId: article._id,
          clicked: true,
          clickedAt: createdAt,
          liked: liked || undefined,
          rating,
          reactions: reactions && reactions.length > 0 ? reactions : undefined,
          shared: shared || undefined,
          markedAsRead: markedAsRead || undefined,
          engagementLevel,
          readingTimeCredit,
          createdAt,
          updatedAt: createdAt,
        });

        const counters = counterUpdates.get(article._id)!;
        counters.views++;
        if (liked) counters.likes++;
        if (shared) counters.shares++;
        if (rating) counters.ratings.push(rating);
      }
    }

    // Update article counters (additive on top of batch1)
    for (const [articleId, counters] of counterUpdates) {
      if (counters.views === 0) continue;
      const article = await ctx.db.get(articleId as Id<"articles">);
      if (!article) continue;

      // Merge ratings: recalculate avg from existing + new
      const existingRatingTotal = (article.avgRating ?? 0) * (article.ratingCount ?? 0);
      const newRatingTotal = counters.ratings.reduce((a, b) => a + b, 0);
      const totalRatingCount = (article.ratingCount ?? 0) + counters.ratings.length;
      const avgRating = totalRatingCount > 0
        ? Math.round(((existingRatingTotal + newRatingTotal) / totalRatingCount) * 10) / 10
        : 0;

      await ctx.db.patch(article._id, {
        viewCount: (article.viewCount ?? 0) + counters.views,
        likeCount: (article.likeCount ?? 0) + counters.likes,
        shareCount: (article.shareCount ?? 0) + counters.shares,
        avgRating,
        ratingCount: totalRatingCount,
        updatedAt: now,
      });
    }

    await ctx.scheduler.runAfter(0, internal.demoSeed.phase5_learningPathsAndCollections, {});
  },
});

// ── Phase 5: Learning paths, collections, bookmarks ──────────────────────────

export const phase5_learningPathsAndCollections = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rand = seededRandom(9999);

    // Get creator
    const creatorUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "creator+clerk_test@clevr.dev"))
      .first();
    const adminUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", "admin+clerk_test@clevr.dev"))
      .first();
    const creator = creatorUser ?? adminUser;
    if (!creator) throw new Error("No creator user found.");

    const allArticles = await ctx.db.query("articles").collect();
    const publishedArticles = allArticles.filter(
      (a) => a.status === "published" || a.status === "pushed"
    );
    const domains = await ctx.db.query("domains").collect();

    // ── Learning Paths ──
    const lpConfigs = [
      { name: "Mendix Development 101", slug: "mendix-dev-101", domainSlug: "technical-development", status: "active" as const, desc: "Get started with Mendix low-code development" },
      { name: "PLM Foundations", slug: "plm-foundations", domainSlug: "technical-plm", status: "active" as const, desc: "Essential PLM concepts for new consultants" },
      { name: "Change Management Essentials", slug: "change-mgmt-essentials", domainSlug: "consulting-change-management", status: "active" as const, desc: "Master change management frameworks" },
      { name: "Finance Automation Path", slug: "finance-auto-path", domainSlug: "finance-operations", status: "draft" as const, desc: "Learn finance workflow automation" },
      { name: "CRM Implementation Guide", slug: "crm-impl-guide", domainSlug: "sales-operations", status: "archived" as const, desc: "Complete CRM implementation methodology" },
    ];

    const learningPathIds: Id<"learningPaths">[] = [];
    const allLpItemIds: Id<"learningPathItems">[] = [];

    for (const lp of lpConfigs) {
      const domain = domains.find((d) => d.slug === lp.domainSlug);
      if (!domain) continue;

      const domainArticles = publishedArticles.filter(
        (a) => a.domainId === domain._id
      );

      const pathId = await ctx.db.insert("learningPaths", {
        name: lp.name,
        slug: lp.slug,
        description: lp.desc,
        domainId: domain._id,
        status: lp.status,
        estimatedDuration: domainArticles.slice(0, 4).reduce((sum, a) => sum + a.estimatedReadTime, 0),
        completionCount: 0,
        createdBy: creator._id,
        createdAt: now - 20 * 86400000,
        updatedAt: now,
      });
      learningPathIds.push(pathId);

      // Add 3-5 items
      const itemCount = Math.min(3 + Math.floor(rand() * 3), domainArticles.length);
      for (let i = 0; i < itemCount; i++) {
        const itemId = await ctx.db.insert("learningPathItems", {
          pathId,
          articleId: domainArticles[i]._id,
          order: i,
          notes: i === 0 ? "Start here — foundational concepts" : undefined,
        });
        allLpItemIds.push(itemId);
      }
    }

    // ── Learning Path Progress ──
    const allUsers = await ctx.db.query("users").collect();
    const teamUsers = allUsers.filter(
      (u) => u.email?.endsWith("@clevr-demo.dev") || (u.email ? DEMO_USER_EMAILS.includes(u.email.toLowerCase()) : false)
    );
    const progressUsers = teamUsers.slice(0, 10);

    for (const user of progressUsers) {
      // Pick 1-2 learning paths
      const numPaths = 1 + Math.floor(rand() * 2);
      const activePaths = learningPathIds.filter(async (_lpId, idx) => lpConfigs[idx]?.status === "active");
      const selectedPathIndices: number[] = [];
      for (let i = 0; i < Math.min(numPaths, 3); i++) {
        const idx = Math.floor(rand() * 3); // only active paths (first 3)
        if (!selectedPathIndices.includes(idx)) selectedPathIndices.push(idx);
      }

      for (const pathIdx of selectedPathIndices) {
        const pathId = learningPathIds[pathIdx];
        if (!pathId) continue;

        const items = await ctx.db
          .query("learningPathItems")
          .withIndex("by_path", (q) => q.eq("pathId", pathId))
          .collect();

        for (let i = 0; i < items.length; i++) {
          const progressRoll = rand();
          let status: "not_started" | "in_progress" | "completed";
          let startedAt: number | undefined;
          let completedAt: number | undefined;

          if (i === 0) {
            // First item always completed
            status = "completed";
            startedAt = now - 15 * 86400000;
            completedAt = now - 14 * 86400000;
          } else if (progressRoll < 0.4) {
            status = "completed";
            startedAt = now - (14 - i) * 86400000;
            completedAt = now - (13 - i) * 86400000;
          } else if (progressRoll < 0.7) {
            status = "in_progress";
            startedAt = now - 3 * 86400000;
          } else {
            status = "not_started";
          }

          await ctx.db.insert("userLearningPathProgress", {
            userId: user._id,
            pathId,
            itemId: items[i]._id,
            status,
            startedAt,
            completedAt,
          });
        }
      }
    }

    // ── Bookmarks ──
    const demoUsersList = teamUsers.filter((u) => u.email ? DEMO_USER_EMAILS.includes(u.email.toLowerCase()) : false);
    const fakeUsersList = teamUsers.filter((u) => u.email?.endsWith("@clevr-demo.dev"));

    for (const user of demoUsersList) {
      const numBookmarks = 8 + Math.floor(rand() * 8);
      const shuffled = [...publishedArticles].sort(() => rand() - 0.5);
      for (let i = 0; i < Math.min(numBookmarks, shuffled.length); i++) {
        await ctx.db.insert("bookmarks", {
          userId: user._id,
          articleId: shuffled[i]._id,
          createdAt: now - Math.floor(rand() * 20) * 86400000,
        });
      }
    }

    for (const user of fakeUsersList) {
      const numBookmarks = 3 + Math.floor(rand() * 6);
      const shuffled = [...publishedArticles].sort(() => rand() - 0.5);
      for (let i = 0; i < Math.min(numBookmarks, shuffled.length); i++) {
        await ctx.db.insert("bookmarks", {
          userId: user._id,
          articleId: shuffled[i]._id,
          createdAt: now - Math.floor(rand() * 20) * 86400000,
        });
      }
    }

    // ── Collections ──
    const collectionConfigs = [
      { name: "Getting Started at CLEVR", desc: "Essential reading for new hires", visibility: "public" as const },
      { name: "My Favorites", desc: "Personal collection of top articles", visibility: "private" as const },
      { name: "PLM Best Practices (Validated)", desc: "Curated PLM resources", visibility: "validated" as const },
    ];

    for (const config of collectionConfigs) {
      const collectionId = await ctx.db.insert("collections", {
        name: config.name,
        description: config.desc,
        createdBy: creator._id,
        visibility: config.visibility,
        validatedBy: config.visibility === "validated" ? creator._id : undefined,
        createdAt: now - 10 * 86400000,
        updatedAt: now,
      });

      // Add 4-6 articles
      const numItems = 4 + Math.floor(rand() * 3);
      const shuffled = [...publishedArticles].sort(() => rand() - 0.5);
      for (let i = 0; i < Math.min(numItems, shuffled.length); i++) {
        await ctx.db.insert("collectionArticles", {
          collectionId,
          articleId: shuffled[i]._id,
          order: i,
          addedAt: now - (10 - i) * 86400000,
        });
      }
    }

    // ── Learning Path Bookmarks ──
    for (const user of demoUsersList) {
      const numLpBookmarks = 2 + Math.floor(rand() * 2);
      const shuffledPaths = [...learningPathIds].sort(() => rand() - 0.5);
      for (let i = 0; i < Math.min(numLpBookmarks, shuffledPaths.length); i++) {
        await ctx.db.insert("learningPathBookmarks", {
          userId: user._id,
          learningPathId: shuffledPaths[i],
          createdAt: now - Math.floor(rand() * 15) * 86400000,
        });
      }
    }

    await ctx.scheduler.runAfter(0, internal.demoSeed.phase6_remaining, {});
  },
});

// ── Phase 6: Assignments, feedback, tasks, subscriptions, badges, notifications ─

export const phase6_remaining = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rand = seededRandom(5555);

    const allUsers = await ctx.db.query("users").collect();
    const managerUser = allUsers.find((u) => u.email === "manager+clerk_test@clevr.dev");
    const adminUser = allUsers.find((u) => u.email === "admin+clerk_test@clevr.dev");
    const creatorUser = allUsers.find((u) => u.email === "creator+clerk_test@clevr.dev");
    const employeeUser = allUsers.find((u) => u.email === "employee+clerk_test@clevr.dev");
    const demoUsers = [employeeUser, creatorUser, managerUser, adminUser].filter(Boolean) as typeof allUsers;
    const fakeUsers = allUsers.filter((u) => u.email?.endsWith("@clevr-demo.dev"));

    const allArticles = await ctx.db.query("articles").collect();
    const publishedArticles = allArticles.filter(
      (a) => a.status === "published" || a.status === "pushed"
    );
    const domains = await ctx.db.query("domains").collect();
    const learningPaths = await ctx.db.query("learningPaths").collect();

    if (!managerUser) return;

    // ── Assignments for fake users (10) ──
    const assignmentTargets = fakeUsers.slice(0, 10);
    const assignmentStatuses: ("completed" | "in_progress" | "assigned" | "overdue")[] = [
      "completed", "completed", "completed",
      "in_progress", "in_progress", "in_progress",
      "assigned", "assigned",
      "overdue", "overdue",
    ];

    for (let i = 0; i < Math.min(10, assignmentTargets.length); i++) {
      const target = assignmentTargets[i];
      const status = assignmentStatuses[i];
      const isLp = i >= 8; // last 2 are learning path assignments
      const resource = isLp && learningPaths.length > 0
        ? learningPaths[Math.floor(rand() * learningPaths.length)]
        : publishedArticles[Math.floor(rand() * publishedArticles.length)];
      if (!resource) continue;

      const dueDate = status === "overdue"
        ? now - 3 * 86400000
        : now + (7 + Math.floor(rand() * 14)) * 86400000;

      await ctx.db.insert("assignments", {
        assignedBy: managerUser._id,
        assignedTo: target._id,
        resourceType: isLp ? "learningPath" : "article",
        resourceId: resource._id,
        dueDate,
        status,
        completedAt: status === "completed" ? now - Math.floor(rand() * 5) * 86400000 : undefined,
        notes: i === 0 ? "Priority reading for this sprint" : undefined,
        createdAt: now - 14 * 86400000,
        updatedAt: now,
      });
    }

    // ── Assignments for employee (Sjaak) — showcases My Tasks page ──
    if (employeeUser) {
      const employeeAssignments: { status: "assigned" | "in_progress" | "completed" | "overdue"; resourceType: "article" | "learningPath"; notes?: string; dueDaysFromNow: number }[] = [
        { status: "assigned", resourceType: "article", notes: "Please review before Friday's team meeting", dueDaysFromNow: 5 },
        { status: "assigned", resourceType: "article", dueDaysFromNow: 10 },
        { status: "in_progress", resourceType: "article", notes: "Great resource for our upcoming sprint", dueDaysFromNow: 7 },
        { status: "in_progress", resourceType: "learningPath", notes: "Complete this path for your onboarding", dueDaysFromNow: 14 },
        { status: "completed", resourceType: "article", dueDaysFromNow: -2 },
        { status: "completed", resourceType: "article", notes: "Nice work finishing this!", dueDaysFromNow: -5 },
        { status: "overdue", resourceType: "article", notes: "This was due last week — please prioritize", dueDaysFromNow: -4 },
      ];

      const shuffledArticles = [...publishedArticles].sort(() => rand() - 0.5);
      let articleIdx = 0;

      for (const config of employeeAssignments) {
        let resource;
        if (config.resourceType === "learningPath" && learningPaths.length > 0) {
          const activeLps = learningPaths.filter((lp) => lp.status === "active");
          resource = activeLps.length > 0 ? activeLps[0] : learningPaths[0];
        } else {
          resource = shuffledArticles[articleIdx % shuffledArticles.length];
          articleIdx++;
        }
        if (!resource) continue;

        await ctx.db.insert("assignments", {
          assignedBy: managerUser._id,
          assignedTo: employeeUser._id,
          resourceType: config.resourceType,
          resourceId: resource._id,
          dueDate: now + config.dueDaysFromNow * 86400000,
          status: config.status,
          completedAt: config.status === "completed" ? now - Math.floor(rand() * 3) * 86400000 : undefined,
          notes: config.notes,
          createdAt: now - 14 * 86400000,
          updatedAt: now,
        });
      }
    }

    // ── Feedback Items (6) ──
    const feedbackConfigs: { category: "bug" | "suggestion" | "question"; desc: string; status: "new" | "reviewed" | "resolved"; page?: string }[] = [
      { category: "bug", desc: "Search results sometimes show archived articles", status: "new", page: "/explore" },
      { category: "suggestion", desc: "Add dark mode support for better readability", status: "reviewed", page: "/dashboard" },
      { category: "question", desc: "How do I create a learning path as a content creator?", status: "resolved", page: "/101s" },
      { category: "bug", desc: "Notification bell count doesn't update after reading", status: "new", page: "/dashboard" },
      { category: "suggestion", desc: "Allow filtering bookmarks by domain", status: "new", page: "/bookmarks" },
      { category: "question", desc: "Can I export my reading history as a report?", status: "reviewed", page: "/history" },
    ];

    const feedbackUsers = [...demoUsers, ...fakeUsers.slice(0, 2)];
    for (let i = 0; i < feedbackConfigs.length; i++) {
      const config = feedbackConfigs[i];
      const user = feedbackUsers[i % feedbackUsers.length];
      await ctx.db.insert("feedbackItems", {
        userId: user._id,
        category: config.category,
        description: config.desc,
        page: config.page,
        status: config.status,
        createdAt: now - (10 - i) * 86400000,
      });
    }

    // ── Resource Tasks (5) ──
    const taskConfigs: { type: "problem" | "suggestion" | "stale_content" | "broken_link"; desc: string; status: "reported" | "in_progress" | "closed"; severity: "low" | "medium" | "high" }[] = [
      { type: "broken_link", desc: "Link returns 404 — page may have moved", status: "reported", severity: "high" },
      { type: "stale_content", desc: "Article references 2024 data, needs update for 2026", status: "in_progress", severity: "medium" },
      { type: "problem", desc: "Video tutorial has no captions/subtitles", status: "closed", severity: "low" },
      { type: "suggestion", desc: "Would benefit from a summary section at the top", status: "reported", severity: "low" },
      { type: "stale_content", desc: "Pricing information in this article is outdated", status: "in_progress", severity: "medium" },
    ];

    const taskReporters = [employeeUser, ...fakeUsers.slice(0, 4)].filter(Boolean) as typeof allUsers;
    for (let i = 0; i < taskConfigs.length; i++) {
      const config = taskConfigs[i];
      const reporter = taskReporters[i % taskReporters.length];
      const article = publishedArticles[Math.floor(rand() * publishedArticles.length)];
      if (!article) continue;

      await ctx.db.insert("resourceTasks", {
        type: config.type,
        resourceId: article._id,
        reportedBy: reporter._id,
        categoryId: article.domainId,
        description: config.desc,
        severity: config.severity,
        status: config.status,
        assignedTo: config.status !== "reported" ? (creatorUser ?? adminUser)?._id : undefined,
        resolution: config.status === "closed" ? "Fixed — captions added by content team" : undefined,
        resolvedAt: config.status === "closed" ? now - 2 * 86400000 : undefined,
        createdAt: now - (12 - i * 2) * 86400000,
        updatedAt: now,
      });
    }

    // ── Subscriptions (18) ──
    const subUsers = [...demoUsers, ...fakeUsers.slice(0, 6)];
    for (const user of subUsers) {
      // Subscribe to 1-2 domains
      const numDomainSubs = 1 + Math.floor(rand() * 2);
      const shuffledDomains = [...domains].sort(() => rand() - 0.5);
      for (let i = 0; i < Math.min(numDomainSubs, shuffledDomains.length); i++) {
        await ctx.db.insert("subscriptions", {
          userId: user._id,
          targetType: "domain",
          targetId: shuffledDomains[i]._id,
          channels: rand() > 0.5 ? ["inApp", "email"] : ["inApp"],
          createdAt: now - Math.floor(rand() * 20) * 86400000,
        });
      }
    }

    // A few learning path subscriptions
    for (const user of demoUsers.slice(0, 3)) {
      if (learningPaths.length > 0) {
        await ctx.db.insert("subscriptions", {
          userId: user._id,
          targetType: "learningPath",
          targetId: learningPaths[Math.floor(rand() * learningPaths.length)]._id,
          channels: ["inApp"],
          createdAt: now - Math.floor(rand() * 10) * 86400000,
        });
      }
    }

    // ── Badges ──
    const allBadges = await ctx.db.query("badges").collect();
    const badgeMap = new Map(allBadges.map((b) => [b.badgeId, b._id]));

    // Award badges based on interaction data
    const teamUsers = [...demoUsers, ...fakeUsers];
    for (const user of teamUsers) {
      const interactions = await ctx.db
        .query("userArticleInteractions")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .collect();

      const clickedCount = interactions.filter((i) => i.clicked).length;
      const fullCount = interactions.filter((i) => i.engagementLevel === "full").length;
      const sharedCount = interactions.filter((i) => i.shared).length;
      const streakCount = user.streakCount ?? 0;

      if (clickedCount >= 1 && badgeMap.has("first_open")) {
        await ctx.db.insert("userBadges", {
          userId: user._id,
          badgeId: badgeMap.get("first_open")!,
          earnedAt: now - 20 * 86400000,
        });
      }
      if (fullCount >= 1 && badgeMap.has("first_full")) {
        await ctx.db.insert("userBadges", {
          userId: user._id,
          badgeId: badgeMap.get("first_full")!,
          earnedAt: now - 15 * 86400000,
        });
      }
      if (sharedCount >= 1 && badgeMap.has("first_share")) {
        await ctx.db.insert("userBadges", {
          userId: user._id,
          badgeId: badgeMap.get("first_share")!,
          earnedAt: now - 10 * 86400000,
        });
      }
      if (streakCount >= 7 && badgeMap.has("streak_7")) {
        await ctx.db.insert("userBadges", {
          userId: user._id,
          badgeId: badgeMap.get("streak_7")!,
          earnedAt: now - 5 * 86400000,
        });
      }
    }

    // ── Notifications (12 — 3 per demo user) ──
    const notifTypes = [
      { type: "new_article", title: "New article published", message: "A new article was added to a domain you follow." },
      { type: "badge_earned", title: "Badge earned!", message: "You earned the First Steps badge." },
      { type: "assignment_created", title: "New assignment", message: "Your manager assigned you a new resource." },
    ];

    for (const user of demoUsers) {
      for (let i = 0; i < 3; i++) {
        const notif = notifTypes[i];
        await ctx.db.insert("notifications", {
          userId: user._id,
          type: notif.type,
          title: notif.title,
          message: notif.message,
          isRead: i === 0, // first one is read
          createdAt: now - (5 - i) * 86400000,
        });
      }
    }

    // ── Update fake user streaks based on recent interactions ──
    for (const user of fakeUsers) {
      const interactions = await ctx.db
        .query("userArticleInteractions")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .collect();

      const recentInteractions = interactions.filter(
        (i) => (i.engagementLevel === "partial" || i.engagementLevel === "full") &&
               i.createdAt > now - 2 * 86400000
      );

      if (recentInteractions.length > 0) {
        const today = new Date(now).toISOString().split("T")[0];
        await ctx.db.patch(user._id, {
          lastStreakDate: today,
          updatedAt: now,
        });
      }
    }
  },
});
