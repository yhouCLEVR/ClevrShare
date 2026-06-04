import { mutation } from "./_generated/server";
import { requireAdmin } from "./authHelpers";

export const seedNewFeatures = mutation({
  args: {},
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx);
    const now = Date.now();
    const results = {
      learningPaths: 0,
      learningPathItems: 0,
      assignments: 0,
      resourceTasks: 0,
      subscriptions: 0,
    };

    // Check if already seeded
    const existingPath = await ctx.db.query("learningPaths").first();
    if (existingPath) {
      return { ...results, message: "Already seeded — skipped." };
    }

    // ── Gather existing data ────────────────────────────────────────────
    const allDomains = await ctx.db.query("domains").collect();
    const allArticles = await ctx.db
      .query("articles")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();
    const allUsers = await ctx.db.query("users").collect();

    if (allDomains.length === 0 || allArticles.length === 0) {
      throw new Error(
        "Please seed domains and articles first (use Seed Data + Seed Articles buttons)."
      );
    }

    // Find users by role
    const findByRole = (role: string) =>
      allUsers.find((u) => (u.roles ?? []).includes(role as any));

    const adminUser = findByRole("admin") ?? admin;
    const managerUser = findByRole("manager");
    const employeeUser = findByRole("employee");
    const creatorUser = findByRole("contentCreator") ?? adminUser;

    // Helper: get articles for a domain
    const articlesByDomain = (domainSlug: string, count: number) => {
      const domain = allDomains.find((d) => d.slug === domainSlug);
      if (!domain) return allArticles.slice(0, count);
      const matched = allArticles.filter(
        (a) => a.domainId === domain._id
      );
      return matched.length > 0
        ? matched.slice(0, count)
        : allArticles.slice(0, count);
    };

    const getDomain = (slug: string) =>
      allDomains.find((d) => d.slug === slug) ?? allDomains[0];

    // ── 1. Learning Paths ───────────────────────────────────────────────
    const pathDefs = [
      {
        name: "Frontend Development 101",
        slug: "frontend-101",
        description:
          "Get started with modern frontend development: HTML, CSS, JavaScript, React, and responsive design fundamentals.",
        domainSlug: "development",
        status: "active" as const,
        estimatedDuration: 180,
        articleDomain: "technical-development",
      },
      {
        name: "DevOps Essentials",
        slug: "devops-essentials",
        description:
          "Learn the core DevOps practices: CI/CD pipelines, containerization, infrastructure as code, and monitoring.",
        domainSlug: "devops-platform",
        status: "active" as const,
        estimatedDuration: 240,
        articleDomain: "technical-plm",
      },
      {
        name: "Consulting Fundamentals",
        slug: "consulting-fundamentals",
        description:
          "Master the basics of consulting: client communication, stakeholder management, presentation skills, and project scoping.",
        domainSlug: "management",
        status: "active" as const,
        estimatedDuration: 120,
        articleDomain: "consulting-strategy",
      },
      {
        name: "AI & Machine Learning Primer",
        slug: "ai-ml-primer",
        description:
          "Introduction to AI and ML concepts: neural networks, NLP, computer vision, and practical applications.",
        domainSlug: "ai-ml",
        status: "draft" as const,
        estimatedDuration: 300,
        articleDomain: "ai-ml",
      },
      {
        name: "Quality Assurance Bootcamp",
        slug: "qa-bootcamp",
        description:
          "Comprehensive testing guide: unit tests, integration tests, E2E testing, TDD, and test automation.",
        domainSlug: "testing",
        status: "active" as const,
        estimatedDuration: 200,
        articleDomain: "testing",
      },
    ];

    const createdPaths: Array<{ id: any; slug: string }> = [];

    for (const def of pathDefs) {
      const domain = getDomain(def.domainSlug);
      const pathId = await ctx.db.insert("learningPaths", {
        name: def.name,
        slug: def.slug,
        description: def.description,
        domainId: domain._id,
        status: def.status,
        estimatedDuration: def.estimatedDuration,
        completionCount: def.status === "active" ? Math.floor(Math.random() * 15) : 0,
        lastRefreshDate: now - 7 * 24 * 60 * 60 * 1000, // 1 week ago
        createdBy: creatorUser._id,
        createdAt: now - 30 * 24 * 60 * 60 * 1000, // 30 days ago
        updatedAt: now - 7 * 24 * 60 * 60 * 1000,
      });
      createdPaths.push({ id: pathId, slug: def.slug });
      results.learningPaths++;

      // Add items to each path
      const articles = articlesByDomain(def.articleDomain, 4);
      for (let i = 0; i < articles.length; i++) {
        await ctx.db.insert("learningPathItems", {
          pathId,
          articleId: articles[i]._id,
          order: i + 1,
          notes:
            i === 0
              ? "Start here - this covers the fundamentals."
              : undefined,
          estimatedTime: articles[i].estimatedReadTime ?? 15,
        });
        results.learningPathItems++;
      }
    }

    // ── 2. Learning Path Progress (for employee) ────────────────────────
    if (employeeUser && createdPaths.length > 0) {
      // Employee has started the first path and completed 2 of its items
      const firstPathId = createdPaths[0].id;
      const firstPathItems = await ctx.db
        .query("learningPathItems")
        .withIndex("by_path", (q) => q.eq("pathId", firstPathId))
        .collect();

      for (let i = 0; i < firstPathItems.length && i < 3; i++) {
        await ctx.db.insert("userLearningPathProgress", {
          userId: employeeUser._id,
          pathId: firstPathId,
          itemId: firstPathItems[i]._id,
          status: i < 2 ? "completed" : "in_progress",
          startedAt: now - (5 - i) * 24 * 60 * 60 * 1000,
          completedAt: i < 2 ? now - (3 - i) * 24 * 60 * 60 * 1000 : undefined,
        });
      }
    }

    // ── 3. Assignments ──────────────────────────────────────────────────
    if (managerUser && employeeUser) {
      // Ensure manager and employee share a team
      if (managerUser.teamId && employeeUser.teamId === managerUser.teamId) {
        // Good - they share a team
      } else if (managerUser.teamId && !employeeUser.teamId) {
        // Assign employee to manager's team
        await ctx.db.patch(employeeUser._id, {
          teamId: managerUser.teamId,
          updatedAt: now,
        });
      } else if (!managerUser.teamId) {
        // Create a team and assign both
        const teams = await ctx.db.query("teams").collect();
        let teamId;
        if (teams.length > 0) {
          teamId = teams[0]._id;
        } else {
          teamId = await ctx.db.insert("teams", {
            name: "Engineering",
            managerIds: [managerUser._id],
            createdAt: now,
          });
        }
        await ctx.db.patch(managerUser._id, { teamId, updatedAt: now });
        await ctx.db.patch(employeeUser._id, { teamId, updatedAt: now });
      }

      const assignmentDefs = [
        {
          resourceType: "article" as const,
          resourceId: allArticles[0]._id,
          status: "completed" as const,
          completedAt: now - 2 * 24 * 60 * 60 * 1000,
          notes: "Great introductory article - please review before Monday.",
          dueDate: now - 5 * 24 * 60 * 60 * 1000,
        },
        {
          resourceType: "article" as const,
          resourceId: allArticles.length > 1 ? allArticles[1]._id : allArticles[0]._id,
          status: "in_progress" as const,
          notes: "This will help with the upcoming project.",
          dueDate: now + 7 * 24 * 60 * 60 * 1000,
        },
        {
          resourceType: "learningPath" as const,
          resourceId: createdPaths[0]?.id,
          status: "assigned" as const,
          notes: "Complete this learning path by end of quarter.",
          dueDate: now + 30 * 24 * 60 * 60 * 1000,
        },
      ];

      for (const def of assignmentDefs) {
        if (!def.resourceId) continue;
        await ctx.db.insert("assignments", {
          assignedBy: managerUser._id,
          assignedTo: employeeUser._id,
          resourceType: def.resourceType,
          resourceId: typeof def.resourceId === "string" ? def.resourceId : def.resourceId.toString(),
          status: def.status,
          completedAt: def.completedAt,
          notes: def.notes,
          dueDate: def.dueDate,
          createdAt: now - 10 * 24 * 60 * 60 * 1000,
          updatedAt: now,
        });
        results.assignments++;
      }
    }

    // ── 4. Resource Tasks (Problem Reports) ─────────────────────────────
    const taskDefs = [
      {
        type: "problem" as const,
        description:
          "The external link in this article returns a 404 error. The original content seems to have been moved or deleted.",
        severity: "high" as const,
        status: "reported" as const,
      },
      {
        type: "stale_content" as const,
        description:
          "This article references framework version 2.x but version 4.x is now current. The API examples are outdated.",
        severity: "medium" as const,
        status: "in_progress" as const,
      },
      {
        type: "problem" as const,
        description:
          "Code snippet in section 3 has a syntax error - missing closing bracket.",
        severity: "low" as const,
        status: "closed" as const,
        resolution:
          "Fixed the code snippet and verified it compiles correctly. Thanks for reporting!",
      },
    ];

    const reporter = employeeUser ?? adminUser;
    for (let i = 0; i < taskDefs.length && i < allArticles.length; i++) {
      const def = taskDefs[i];
      const article = allArticles[i];
      await ctx.db.insert("resourceTasks", {
        type: def.type,
        resourceId: article._id,
        reportedBy: reporter._id,
        categoryId: article.domainId,
        description: def.description,
        severity: def.severity,
        status: def.status,
        assignedTo: def.status !== "reported" ? creatorUser._id : undefined,
        resolution: def.resolution,
        resolvedAt: def.status === "closed" ? now - 1 * 24 * 60 * 60 * 1000 : undefined,
        createdAt: now - 14 * 24 * 60 * 60 * 1000,
        updatedAt: now,
      });
      results.resourceTasks++;
    }

    // ── 5. Subscriptions ────────────────────────────────────────────────
    const subscriber = employeeUser ?? adminUser;
    // Subscribe to 2 domains and 1 learning path
    if (allDomains.length >= 2) {
      await ctx.db.insert("subscriptions", {
        userId: subscriber._id,
        targetType: "domain",
        targetId: allDomains[0]._id,
        channels: ["inApp", "email"],
        createdAt: now - 20 * 24 * 60 * 60 * 1000,
      });
      results.subscriptions++;

      await ctx.db.insert("subscriptions", {
        userId: subscriber._id,
        targetType: "domain",
        targetId: allDomains[1]._id,
        channels: ["inApp"],
        createdAt: now - 15 * 24 * 60 * 60 * 1000,
      });
      results.subscriptions++;
    }

    if (createdPaths.length > 0) {
      await ctx.db.insert("subscriptions", {
        userId: subscriber._id,
        targetType: "learningPath",
        targetId: createdPaths[0].id,
        channels: ["inApp"],
        createdAt: now - 10 * 24 * 60 * 60 * 1000,
      });
      results.subscriptions++;
    }

    // ── 6. User Interactions (for Continue Reading & Team Reading) ──────
    // Create "clicked" interactions for the current user (populates Continue Reading)
    // and "full" interactions for teammates (populates "What your team is reading")
    let interactions = 0;

    const existingInteraction = await ctx.db
      .query("userArticleInteractions")
      .first();
    if (!existingInteraction && allArticles.length >= 6) {
      // Current user: clicked some articles (shows in "Continue Reading")
      for (let i = 0; i < Math.min(5, allArticles.length); i++) {
        await ctx.db.insert("userArticleInteractions", {
          userId: subscriber._id,
          articleId: allArticles[i]._id,
          clicked: true,
          clickedAt: now - (i + 1) * 24 * 60 * 60 * 1000,
          engagementLevel: "clicked",
          readingTimeCredit: 0.1,
          createdAt: now - (i + 1) * 24 * 60 * 60 * 1000,
          updatedAt: now,
        });
        interactions++;
      }

      // If teammate exists, give them "full" engagement on different articles
      // (populates "What your team is reading")
      if (employeeUser && subscriber._id.toString() !== employeeUser._id.toString()) {
        for (let i = 5; i < Math.min(10, allArticles.length); i++) {
          await ctx.db.insert("userArticleInteractions", {
            userId: employeeUser._id,
            articleId: allArticles[i]._id,
            clicked: true,
            clickedAt: now - i * 24 * 60 * 60 * 1000,
            liked: true,
            rating: 4 + Math.round(Math.random()),
            engagementLevel: "full",
            readingTimeCredit: 1.0,
            createdAt: now - i * 24 * 60 * 60 * 1000,
            updatedAt: now,
          });
          interactions++;
        }
      }

      // If creator user is different, give them full engagement too (more team data)
      if (creatorUser._id.toString() !== subscriber._id.toString()) {
        for (let i = 2; i < Math.min(7, allArticles.length); i++) {
          const existing = await ctx.db
            .query("userArticleInteractions")
            .withIndex("by_user_and_article", (q) =>
              q.eq("userId", creatorUser._id).eq("articleId", allArticles[i]._id)
            )
            .first();
          if (existing) continue;
          await ctx.db.insert("userArticleInteractions", {
            userId: creatorUser._id,
            articleId: allArticles[i]._id,
            clicked: true,
            clickedAt: now - (i + 2) * 24 * 60 * 60 * 1000,
            liked: true,
            rating: 4 + Math.round(Math.random()),
            engagementLevel: "full",
            readingTimeCredit: 1.0,
            createdAt: now - (i + 2) * 24 * 60 * 60 * 1000,
            updatedAt: now,
          });
          interactions++;
        }
      }
    }

    return {
      ...results,
      interactions,
      message: `Seeded ${results.learningPaths} paths, ${results.learningPathItems} items, ${results.assignments} assignments, ${results.resourceTasks} tasks, ${results.subscriptions} subscriptions, ${interactions} interactions.`,
    };
  },
});
