import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { requireContentCreator, requireAuth } from "./authHelpers";
import { MutationCtx } from "./_generated/server";

// F-02: Helper to handle versioning when items change on an active learning path
async function handleVersionIncrement(
  ctx: MutationCtx,
  path: Doc<"learningPaths">,
  currentItems: Doc<"learningPathItems">[],
  userId: Id<"users">
) {
  if (path.status !== "active") return;

  const now = Date.now();
  const currentVersion = path.version ?? 1;
  const newVersion = currentVersion + 1;

  // Snapshot the current items before change
  const snapshot = currentItems.map((item: Doc<"learningPathItems">) => ({
    _id: item._id,
    articleId: item.articleId,
    order: item.order,
    notes: item.notes,
    estimatedTime: item.estimatedTime,
  }));

  await ctx.db.patch(path._id, {
    version: newVersion,
    previousVersionSnapshot: JSON.stringify(snapshot),
    updatedAt: now,
  });

  // Migrate in-progress users: keep completed status for items that still exist,
  // drop progress for removed items, new items start as not_started
  // (This is handled naturally since we clean up removed item progress in removeItem)

  // For completed users: send notification about the update
  const allProgress = await ctx.db
    .query("userLearningPathProgress")
    .withIndex("by_path", (q) => q.eq("pathId", path._id))
    .collect();

  // Group progress by user
  const userProgressMap = new Map<string, typeof allProgress>();
  for (const p of allProgress) {
    const uid = p.userId.toString();
    if (!userProgressMap.has(uid)) {
      userProgressMap.set(uid, []);
    }
    userProgressMap.get(uid)!.push(p);
  }

  const notifiedUsers = new Set<string>();
  for (const [uid, userProgress] of userProgressMap) {
    if (uid === userId.toString()) continue; // Skip the curator making changes

    const completedCount = userProgress.filter(
      (p) => p.status === "completed"
    ).length;
    const wasFullyCompleted =
      completedCount >= currentItems.length && currentItems.length > 0;

    if (wasFullyCompleted && !notifiedUsers.has(uid)) {
      notifiedUsers.add(uid);
      await ctx.db.insert("notifications", {
        userId: userProgress[0].userId,
        type: "learning_path_version_updated",
        title: "Learning Path Updated",
        message: `"${path.name}" has been updated to v${newVersion}. Check it out for new content!`,
        linkTo: `/101s/${path._id}`,
        relatedId: path._id.toString(),
        isRead: false,
        createdAt: now,
      });
    }
  }
}

function assertDomainAccess(user: Doc<"users">, domainId: Id<"domains">) {
  if ((user.roles ?? []).includes("admin")) return;
  const allowed = user.curatorDomainIds;
  if (!allowed || allowed.length === 0) {
    throw new Error("You have no assigned curator domains. Contact an admin.");
  }
  if (!allowed.includes(domainId)) {
    throw new Error("You do not have curator access to this domain.");
  }
}

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ["active", "archived"],
  active: ["archived"],
  archived: ["active"],
};

export const search = query({
  args: { searchText: v.string() },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("learningPaths")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    const lower = args.searchText.toLowerCase();
    return all
      .filter((p) => p.name.toLowerCase().includes(lower))
      .slice(0, 10)
      .map((p) => ({
        _id: p._id,
        name: p.name,
        slug: p.slug,
        domainId: p.domainId,
      }));
  },
});

export const list = query({
  args: {
    domainId: v.optional(v.id("domains")),
    status: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;
    const status = args.status ?? "active";

    let pathsQuery;
    if (args.domainId) {
      pathsQuery = ctx.db
        .query("learningPaths")
        .withIndex("by_domain", (q) => q.eq("domainId", args.domainId!));
    } else if (status !== "all") {
      pathsQuery = ctx.db
        .query("learningPaths")
        .withIndex("by_status", (q) => q.eq("status", status as any));
    } else {
      pathsQuery = ctx.db.query("learningPaths");
    }

    let paths = await pathsQuery.order("desc").take(limit);

    // If we filtered by domain, also filter by status client-side
    if (args.domainId && status !== "all") {
      paths = paths.filter((p) => p.status === status);
    }

    const results = await Promise.all(
      paths.map(async (path) => {
        const domain = await ctx.db.get(path.domainId);
        const items = await ctx.db
          .query("learningPathItems")
          .withIndex("by_path", (q) => q.eq("pathId", path._id))
          .collect();
        return {
          ...path,
          domainName: domain?.name ?? "Unknown",
          domainColor: domain?.color,
          domainIcon: domain?.icon,
          itemCount: items.length,
        };
      })
    );

    return results;
  },
});

export const getById = query({
  args: { id: v.id("learningPaths") },
  handler: async (ctx, args) => {
    const path = await ctx.db.get(args.id);
    if (!path) return null;

    const domain = await ctx.db.get(path.domainId);
    const creator = await ctx.db.get(path.createdBy);

    const items = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.id))
      .collect();

    // Sort by order
    items.sort((a, b) => a.order - b.order);

    // Enrich items with article data
    const enrichedItems = await Promise.all(
      items.map(async (item) => {
        const article = await ctx.db.get(item.articleId);
        return {
          ...item,
          articleTitle: article?.title ?? "Deleted Article",
          articleDescription: article?.description,
          articleUrl: article?.url,
          articleDifficulty: article?.difficulty,
          articleEstimatedReadTime: article?.estimatedReadTime,
          articleCoverImage: article?.coverImage,
          articleStatus: article?.status,
        };
      })
    );

    return {
      ...path,
      domainName: domain?.name ?? "Unknown",
      domainColor: domain?.color,
      domainIcon: domain?.icon,
      creatorName: creator?.name ?? "Unknown",
      items: enrichedItems,
      completionCount: path.completionCount ?? 0,
      version: path.version ?? 1,
    };
  },
});

export const getByDomain = query({
  args: { domainId: v.id("domains") },
  handler: async (ctx, args) => {
    const paths = await ctx.db
      .query("learningPaths")
      .withIndex("by_domain", (q) => q.eq("domainId", args.domainId))
      .collect();

    return paths.filter((p) => p.status === "active");
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("learningPaths")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    domainId: v.id("domains"),
    targetRoles: v.optional(
      v.array(
        v.object({
          jobFunctionId: v.id("jobFunctions"),
          relevanceScore: v.number(),
        })
      )
    ),
    coverImage: v.optional(v.string()),
    status: v.optional(
      v.union(v.literal("draft"), v.literal("active"), v.literal("archived"))
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    assertDomainAccess(user, args.domainId);
    const now = Date.now();

    const slug = generateSlug(args.name);

    const pathId = await ctx.db.insert("learningPaths", {
      name: args.name,
      slug,
      description: args.description,
      domainId: args.domainId,
      targetRoles: args.targetRoles,
      coverImage: args.coverImage,
      status: args.status ?? "draft",
      completionCount: 0,
      version: 1,
      createdBy: user._id,
      createdAt: now,
      updatedAt: now,
    });

    return pathId;
  },
});

export const update = mutation({
  args: {
    id: v.id("learningPaths"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    domainId: v.optional(v.id("domains")),
    targetRoles: v.optional(
      v.array(
        v.object({
          jobFunctionId: v.id("jobFunctions"),
          relevanceScore: v.number(),
        })
      )
    ),
    coverImage: v.optional(v.string()),
    estimatedDuration: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const path = await ctx.db.get(args.id);
    if (!path) throw new Error("Learning path not found.");
    assertDomainAccess(user, path.domainId);

    if (args.domainId && args.domainId !== path.domainId) {
      assertDomainAccess(user, args.domainId);
    }

    const { id, ...updates } = args;
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) {
        patch[key] = value;
      }
    }

    if (args.name) {
      patch.slug = generateSlug(args.name);
    }

    const now = Date.now();
    patch.updatedAt = now;
    await ctx.db.patch(id, patch);

    // LP-08: Notify users who have started this path about significant changes
    if (path.status === "active" && (args.name || args.description)) {
      const allProgress = await ctx.db
        .query("userLearningPathProgress")
        .withIndex("by_path", (q) => q.eq("pathId", id))
        .collect();

      const notifiedUsers = new Set<string>();
      for (const p of allProgress) {
        const uid = p.userId.toString();
        if (notifiedUsers.has(uid) || p.userId === user._id) continue;
        notifiedUsers.add(uid);

        await ctx.db.insert("notifications", {
          userId: p.userId,
          type: "learning_path_updated",
          title: "Learning Path Updated",
          message: `"${args.name ?? path.name}" has been updated. Your progress is preserved.`,
          linkTo: `/101s/${id}`,
          relatedId: id,
          isRead: false,
          createdAt: now,
        });
      }
    }
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("learningPaths"),
    newStatus: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const path = await ctx.db.get(args.id);
    if (!path) throw new Error("Learning path not found.");
    assertDomainAccess(user, path.domainId);

    const allowed = VALID_STATUS_TRANSITIONS[path.status];
    if (!allowed || !allowed.includes(args.newStatus)) {
      throw new Error(
        `Invalid status transition: "${path.status}" -> "${args.newStatus}". Allowed: ${(allowed ?? []).join(", ")}`
      );
    }

    await ctx.db.patch(args.id, {
      status: args.newStatus as "draft" | "active" | "archived",
      updatedAt: Date.now(),
    });
  },
});

export const addItem = mutation({
  args: {
    pathId: v.id("learningPaths"),
    articleId: v.id("articles"),
    notes: v.optional(v.string()),
    estimatedTime: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const path = await ctx.db.get(args.pathId);
    if (!path) throw new Error("Learning path not found.");
    assertDomainAccess(user, path.domainId);

    // Get current items BEFORE modification (for versioning snapshot)
    const existingItems = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    const maxOrder =
      existingItems.length > 0
        ? Math.max(...existingItems.map((i: Doc<"learningPathItems">) => i.order))
        : 0;

    const itemId = await ctx.db.insert("learningPathItems", {
      pathId: args.pathId,
      articleId: args.articleId,
      order: maxOrder + 1,
      notes: args.notes,
      estimatedTime: args.estimatedTime,
    });

    // F-02: Handle version increment for active paths
    if (path.status === "active") {
      await handleVersionIncrement(ctx, path, existingItems, user._id);
    } else {
      await ctx.db.patch(args.pathId, { updatedAt: Date.now() });
    }

    return itemId;
  },
});

export const removeItem = mutation({
  args: { itemId: v.id("learningPathItems") },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const item = await ctx.db.get(args.itemId);
    if (!item) throw new Error("Item not found.");

    const path = await ctx.db.get(item.pathId);
    if (!path) throw new Error("Learning path not found.");
    assertDomainAccess(user, path.domainId);

    // Get current items BEFORE modification (for versioning snapshot)
    const allItems = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", item.pathId))
      .collect();

    // Clean up progress records for the removed item
    const allProgressRecords = await ctx.db
      .query("userLearningPathProgress")
      .withIndex("by_path", (q) => q.eq("pathId", item.pathId))
      .collect();

    const itemProgressRecords = allProgressRecords.filter(
      (p) => p.itemId === args.itemId
    );
    for (const record of itemProgressRecords) {
      await ctx.db.delete(record._id);
    }

    await ctx.db.delete(args.itemId);

    // F-02: Handle version increment for active paths
    if (path.status === "active") {
      await handleVersionIncrement(ctx, path, allItems, user._id);
    } else {
      await ctx.db.patch(item.pathId, { updatedAt: Date.now() });
    }
  },
});

export const reorderItems = mutation({
  args: {
    pathId: v.id("learningPaths"),
    itemIds: v.array(v.id("learningPathItems")),
  },
  handler: async (ctx, args) => {
    const user = await requireContentCreator(ctx);
    const path = await ctx.db.get(args.pathId);
    if (!path) throw new Error("Learning path not found.");
    assertDomainAccess(user, path.domainId);

    // Get current items BEFORE modification (for versioning snapshot)
    const existingItems = await ctx.db
      .query("learningPathItems")
      .withIndex("by_path", (q) => q.eq("pathId", args.pathId))
      .collect();

    for (let i = 0; i < args.itemIds.length; i++) {
      await ctx.db.patch(args.itemIds[i], { order: i + 1 });
    }

    // F-02: Handle version increment for active paths
    if (path.status === "active") {
      await handleVersionIncrement(ctx, path, existingItems, user._id);
    } else {
      await ctx.db.patch(args.pathId, { updatedAt: Date.now() });
    }
  },
});

// F-10: Get counts of active learning paths per domain (for filtering empty categories)
export const getActiveDomainCounts = query({
  args: {},
  handler: async (ctx) => {
    const activePaths = await ctx.db
      .query("learningPaths")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();

    const counts: Record<string, number> = {};
    for (const path of activePaths) {
      const domainId = path.domainId.toString();
      counts[domainId] = (counts[domainId] ?? 0) + 1;
    }

    return counts;
  },
});

export const getCreatorPaths = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireAuth(ctx);

    const paths = await ctx.db
      .query("learningPaths")
      .withIndex("by_created_by", (q) => q.eq("createdBy", user._id))
      .order("desc")
      .collect();

    const results = await Promise.all(
      paths.map(async (path) => {
        const domain = await ctx.db.get(path.domainId);
        const items = await ctx.db
          .query("learningPathItems")
          .withIndex("by_path", (q) => q.eq("pathId", path._id))
          .collect();
        return {
          ...path,
          domainName: domain?.name ?? "Unknown",
          domainColor: domain?.color,
          itemCount: items.length,
        };
      })
    );

    return results;
  },
});
