import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ── Users ──────────────────────────────────────────────────────────
  users: defineTable({
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    image: v.optional(v.string()),
    isAnonymous: v.optional(v.boolean()),
    avatarUrl: v.optional(v.string()),
    roles: v.optional(
      v.array(
        v.union(
          v.literal("employee"),
          v.literal("contentCreator"),
          v.literal("manager"),
          v.literal("admin"),
          v.literal("user") // legacy Better Auth value — migrated to "employee" by migrateUserRoles
        )
      )
    ),
    teamId: v.optional(v.id("teams")),
    jobFunctionIds: v.optional(v.array(v.id("jobFunctions"))),
    interestDomainIds: v.optional(v.array(v.id("domains"))),
    curatorDomainIds: v.optional(v.array(v.id("domains"))),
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
    onboardingCompleted: v.optional(v.boolean()),
    streakCount: v.optional(v.number()),
    lastStreakDate: v.optional(v.string()), // YYYY-MM-DD
    emailDigestFrequency: v.optional(
      v.union(
        v.literal("daily"),
        v.literal("weekly"),
        v.literal("none")
      )
    ),
    createdAt: v.optional(v.number()),
    updatedAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_team", ["teamId"]),

  // ── Articles ───────────────────────────────────────────────────────
  articles: defineTable({
    title: v.string(),
    url: v.string(),
    description: v.optional(v.string()),
    curatorNote: v.optional(v.string()),
    domainId: v.id("domains"),
    difficulty: v.union(
      v.literal("beginner"),
      v.literal("intermediate"),
      v.literal("expert")
    ),
    templateType: v.union(
      v.literal("tutorial"),
      v.literal("quickTip"),
      v.literal("article"),
      v.literal("toolReview"),
      v.literal("podcast"),
      v.literal("video"),
      v.literal("newsletter"),
      // Legacy types kept for backward compatibility with existing data
      v.literal("deepDive"),
      v.literal("externalLink"),
      v.literal("blog")
    ),
    isInternal: v.optional(v.boolean()),
    // Role relevance ratings: which job functions find this most relevant
    targetRoles: v.optional(
      v.array(
        v.object({
          jobFunctionId: v.id("jobFunctions"),
          relevanceScore: v.number(), // 1-5
        })
      )
    ),
    coverImage: v.optional(v.string()),
    estimatedReadTime: v.number(), // minutes
    status: v.union(
      v.literal("draft"),
      v.literal("scheduled"),
      v.literal("published"),
      v.literal("pushed"),
      v.literal("archived"),
      v.literal("deprecated")
    ),
    scheduledFor: v.optional(v.number()), // timestamp
    expiryDate: v.optional(v.number()),   // timestamp
    createdBy: v.id("users"),
    submittedBy: v.optional(v.id("users")),
    // Denormalized counts for fast reads
    viewCount: v.optional(v.number()),
    likeCount: v.optional(v.number()),
    avgRating: v.optional(v.number()),
    ratingCount: v.optional(v.number()),
    shareCount: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_domain", ["domainId"])
    .index("by_status", ["status"])
    .index("by_created_by", ["createdBy"])
    .index("by_domain_and_status", ["domainId", "status"])
    .searchIndex("search_articles", {
      searchField: "title",
      filterFields: ["domainId", "status", "difficulty"],
    }),

  // ── Article Tags (join table) ──────────────────────────────────────
  articleTags: defineTable({
    articleId: v.id("articles"),
    tagId: v.id("tags"),
  })
    .index("by_article", ["articleId"])
    .index("by_tag", ["tagId"]),

  // ── User Article Interactions ──────────────────────────────────────
  userArticleInteractions: defineTable({
    userId: v.id("users"),
    articleId: v.id("articles"),
    clicked: v.optional(v.boolean()),
    clickedAt: v.optional(v.number()),
    liked: v.optional(v.boolean()),
    rating: v.optional(v.number()),       // 1-5
    reactions: v.optional(v.array(v.string())), // ["helpful","mindBlown",...]
    shared: v.optional(v.boolean()),
    textFeedback: v.optional(v.string()), // curator-visible text feedback
    markedAsRead: v.optional(v.boolean()), // explicit "Mark as Read" by user
    engagementLevel: v.union(
      v.literal("none"),
      v.literal("clicked"),
      v.literal("partial"),
      v.literal("full")
    ),
    readingTimeCredit: v.optional(v.number()), // minutes credited
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_article", ["articleId"])
    .index("by_user_and_article", ["userId", "articleId"])
    .index("by_user_and_engagement", ["userId", "engagementLevel"]),

  // ── Domains ────────────────────────────────────────────────────────
  domains: defineTable({
    name: v.string(),
    slug: v.string(),
    icon: v.optional(v.string()),
    color: v.optional(v.string()),
    description: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_slug", ["slug"]),

  // ── Tags ───────────────────────────────────────────────────────────
  tags: defineTable({
    name: v.string(),
    slug: v.string(),
    createdBy: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_name", ["name"]),

  // ── Teams ──────────────────────────────────────────────────────────
  teams: defineTable({
    name: v.string(),
    managerIds: v.array(v.id("users")),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_name", ["name"]),

  // ── Job Functions ──────────────────────────────────────────────────
  jobFunctions: defineTable({
    name: v.string(),
    createdAt: v.number(),
  })
    .index("by_name", ["name"]),

  // ── Collections (Playlists) ────────────────────────────────────────
  collections: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    createdBy: v.id("users"),
    visibility: v.union(
      v.literal("private"),
      v.literal("public"),
      v.literal("validated")
    ),
    validatedBy: v.optional(v.id("users")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_created_by", ["createdBy"])
    .index("by_visibility", ["visibility"]),

  // ── Collection Articles (join table) ───────────────────────────────
  collectionArticles: defineTable({
    collectionId: v.id("collections"),
    articleId: v.id("articles"),
    order: v.number(),
    addedAt: v.number(),
  })
    .index("by_collection", ["collectionId"])
    .index("by_article", ["articleId"]),

  // ── Bookmarks ──────────────────────────────────────────────────────
  bookmarks: defineTable({
    userId: v.id("users"),
    articleId: v.id("articles"),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_article", ["userId", "articleId"]),

  // ── Learning Path Bookmarks ──────────────────────────────────────
  learningPathBookmarks: defineTable({
    userId: v.id("users"),
    learningPathId: v.id("learningPaths"),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_path", ["userId", "learningPathId"]),

  // ── Article Submissions ────────────────────────────────────────────
  articleSubmissions: defineTable({
    url: v.string(),
    note: v.optional(v.string()),
    suggestedDomainId: v.optional(v.id("domains")),
    submittedBy: v.id("users"),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("rejected")
    ),
    reviewedBy: v.optional(v.id("users")),
    reviewNote: v.optional(v.string()),
    articleId: v.optional(v.id("articles")), // set on approval
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_submitted_by", ["submittedBy"]),

  // ── Share Links ────────────────────────────────────────────────────
  shareLinks: defineTable({
    articleId: v.id("articles"),
    sharedBy: v.id("users"),
    token: v.string(),
    clickCount: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_token", ["token"])
    .index("by_article", ["articleId"])
    .index("by_shared_by", ["sharedBy"]),

  // ── Notifications ──────────────────────────────────────────────────
  notifications: defineTable({
    userId: v.id("users"),
    type: v.string(), // "new_article","badge_earned","submission_reviewed", etc.
    title: v.string(),
    message: v.optional(v.string()),
    linkTo: v.optional(v.string()), // app-relative URL
    relatedId: v.optional(v.string()), // generic related entity ID
    isRead: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_read", ["userId", "isRead"]),

  // ── Badges ─────────────────────────────────────────────────────────
  badges: defineTable({
    badgeId: v.string(), // e.g. "first_open", "streak_7"
    label: v.string(),
    description: v.string(),
    icon: v.string(),
    criteria: v.optional(v.string()), // human-readable criteria
    createdAt: v.number(),
  })
    .index("by_badge_id", ["badgeId"]),

  // ── User Badges (join table) ───────────────────────────────────────
  userBadges: defineTable({
    userId: v.id("users"),
    badgeId: v.id("badges"),
    earnedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_badge", ["userId", "badgeId"]),

  // ── Newsletter Digests ─────────────────────────────────────────────
  newsletterDigests: defineTable({
    periodStart: v.number(),
    periodEnd: v.number(),
    subject: v.string(),
    htmlContent: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("approved"),
      v.literal("sent")
    ),
    sentAt: v.optional(v.number()),
    createdBy: v.optional(v.id("users")),
    createdAt: v.number(),
  })
    .index("by_status", ["status"]),

  // ── Learning Paths (101s) ──────────────────────────────────────────
  learningPaths: defineTable({
    name: v.string(),
    slug: v.string(),
    description: v.optional(v.string()),
    domainId: v.id("domains"),
    targetRoles: v.optional(
      v.array(
        v.object({
          jobFunctionId: v.id("jobFunctions"),
          relevanceScore: v.number(), // 1-5
        })
      )
    ),
    status: v.union(
      v.literal("draft"),
      v.literal("active"),
      v.literal("archived")
    ),
    estimatedDuration: v.optional(v.number()), // total minutes
    coverImage: v.optional(v.string()),
    completionCount: v.optional(v.number()), // denormalized
    lastRefreshDate: v.optional(v.number()),
    // F-02: Learning path versioning
    version: v.optional(v.number()), // defaults to 1
    previousVersionSnapshot: v.optional(v.string()), // JSON string of previous items array
    createdBy: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_domain", ["domainId"])
    .index("by_status", ["status"])
    .index("by_slug", ["slug"])
    .index("by_created_by", ["createdBy"]),

  // ── Learning Path Items ──────────────────────────────────────────
  learningPathItems: defineTable({
    pathId: v.id("learningPaths"),
    articleId: v.id("articles"),
    order: v.number(),
    notes: v.optional(v.string()), // curator notes for this item
    estimatedTime: v.optional(v.number()), // minutes override
  })
    .index("by_path", ["pathId"])
    .index("by_article", ["articleId"]),

  // ── User Learning Path Progress ──────────────────────────────────
  userLearningPathProgress: defineTable({
    userId: v.id("users"),
    pathId: v.id("learningPaths"),
    itemId: v.id("learningPathItems"),
    status: v.union(
      v.literal("not_started"),
      v.literal("in_progress"),
      v.literal("completed")
    ),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    // F-03: Track if this was auto-completed from prior reading
    autoCompleted: v.optional(v.boolean()),
    // F-02: Track which version the user completed on
    completedOnVersion: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_path", ["pathId"])
    .index("by_user_and_path", ["userId", "pathId"])
    .index("by_user_and_item", ["userId", "itemId"]),

  // ── Assignments (Task-Driven Learning) ────────────────────────────
  assignments: defineTable({
    assignedBy: v.id("users"),
    assignedTo: v.id("users"),
    resourceType: v.union(
      v.literal("article"),
      v.literal("learningPath")
    ),
    resourceId: v.string(), // ID of article or learning path
    dueDate: v.optional(v.number()),
    status: v.union(
      v.literal("assigned"),
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("overdue"),
      v.literal("ignored")
    ),
    completedAt: v.optional(v.number()),
    notes: v.optional(v.string()),
    snoozedUntil: v.optional(v.number()), // F-05: timestamp when snooze expires
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_assigned_to", ["assignedTo"])
    .index("by_assigned_by", ["assignedBy"])
    .index("by_status", ["status"]),

  // ── Resource Tasks (Problem Reporting) ────────────────────────────
  resourceTasks: defineTable({
    type: v.union(
      v.literal("problem"),
      v.literal("suggestion"),
      v.literal("stale_content"),
      v.literal("broken_link")
    ),
    resourceId: v.id("articles"),
    reportedBy: v.id("users"),
    categoryId: v.optional(v.id("domains")),
    description: v.string(),
    severity: v.optional(
      v.union(
        v.literal("low"),
        v.literal("medium"),
        v.literal("high")
      )
    ),
    status: v.union(
      v.literal("reported"),
      v.literal("in_progress"),
      v.literal("closed")
    ),
    assignedTo: v.optional(v.id("users")),
    resolution: v.optional(v.string()),
    resolvedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_category", ["categoryId"])
    .index("by_reported_by", ["reportedBy"])
    .index("by_resource", ["resourceId"]),

  // ── Subscriptions ─────────────────────────────────────────────────
  subscriptions: defineTable({
    userId: v.id("users"),
    targetType: v.union(
      v.literal("domain"),
      v.literal("learningPath")
    ),
    targetId: v.string(), // ID of domain or learning path
    channels: v.array(
      v.union(
        v.literal("inApp"),
        v.literal("email")
      )
    ),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_target", ["targetType", "targetId"]),

  // ── Feedback Items (In-App Feedback Widget) ──────────────────────────
  feedbackItems: defineTable({
    userId: v.id("users"),
    category: v.union(
      v.literal("bug"),
      v.literal("suggestion"),
      v.literal("question")
    ),
    description: v.string(),
    page: v.optional(v.string()), // URL path where feedback was submitted
    status: v.union(
      v.literal("new"),
      v.literal("reviewed"),
      v.literal("resolved")
    ),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  // ── Keep file metadata for potential image uploads ──────────────────
  fileMetadata: defineTable({
    fileName: v.string(),
    storageKey: v.string(),
    mimeType: v.string(),
    size: v.number(),
    fileType: v.union(
      v.literal("audio"),
      v.literal("document"),
      v.literal("image")
    ),
    createdBy: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_created_by", ["createdBy"])
    .index("by_file_type", ["fileType"]),
});
