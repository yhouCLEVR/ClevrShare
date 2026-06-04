import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./authHelpers";

export const generateDraft = mutation({
  args: {
    periodStart: v.number(),
    periodEnd: v.number(),
    subject: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireAdmin(ctx);

    // Fetch published articles in the date range
    const allArticles = await ctx.db
      .query("articles")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .collect();

    const articles = allArticles.filter(
      (a) => a.createdAt >= args.periodStart && a.createdAt <= args.periodEnd
    );

    // Also include pushed articles in the range
    const allPushed = await ctx.db
      .query("articles")
      .withIndex("by_status", (q) => q.eq("status", "pushed"))
      .collect();

    const pushedInRange = allPushed.filter(
      (a) => a.createdAt >= args.periodStart && a.createdAt <= args.periodEnd
    );

    const combinedArticles = [...articles, ...pushedInRange];

    // Resolve domain names for each article
    const articlesWithDomains = await Promise.all(
      combinedArticles.map(async (article) => {
        const domain = await ctx.db.get(article.domainId);
        return { ...article, domainName: domain?.name ?? "Unknown" };
      })
    );

    // Build HTML content
    const articleListHtml = articlesWithDomains
      .map((article) => {
        const description = article.description
          ? article.description.substring(0, 150) +
            (article.description.length > 150 ? "..." : "")
          : "No description available.";

        const difficultyColors: Record<string, string> = {
          beginner: "#22c55e",
          intermediate: "#f59e0b",
          expert: "#ef4444",
        };
        const badgeColor = difficultyColors[article.difficulty] ?? "#6b7280";

        return `
        <div style="margin-bottom: 24px; padding: 16px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h3 style="margin: 0 0 8px 0; font-size: 18px;">
            <a href="${article.url}" style="color: #1d4ed8; text-decoration: none;">${article.title}</a>
          </h3>
          <div style="margin-bottom: 8px;">
            <span style="display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 12px; color: white; background-color: ${badgeColor};">
              ${article.difficulty}
            </span>
            <span style="margin-left: 8px; color: #6b7280; font-size: 13px;">${article.domainName}</span>
          </div>
          <p style="margin: 0; color: #374151; font-size: 14px; line-height: 1.5;">${description}</p>
        </div>`;
      })
      .join("\n");

    const periodStartDate = new Date(args.periodStart).toLocaleDateString(
      "en-US",
      { year: "numeric", month: "long", day: "numeric" }
    );
    const periodEndDate = new Date(args.periodEnd).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const htmlContent = `
<div style="max-width: 600px; margin: 0 auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <h1 style="font-size: 24px; color: #111827; margin-bottom: 4px;">${args.subject}</h1>
  <p style="color: #6b7280; font-size: 14px; margin-top: 0;">Articles from ${periodStartDate} to ${periodEndDate}</p>
  <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
  ${articlesWithDomains.length > 0 ? articleListHtml : '<p style="color: #6b7280;">No articles found for this period.</p>'}
  <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
  <p style="color: #9ca3af; font-size: 12px; text-align: center;">CLEVR Knowledge Hub Newsletter</p>
</div>`.trim();

    const id = await ctx.db.insert("newsletterDigests", {
      periodStart: args.periodStart,
      periodEnd: args.periodEnd,
      subject: args.subject,
      htmlContent,
      status: "draft",
      createdBy: user._id,
      createdAt: Date.now(),
    });

    return id;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const digests = await ctx.db.query("newsletterDigests").order("desc").collect();
    return digests;
  },
});

export const getById = query({
  args: { id: v.id("newsletterDigests") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.get(args.id);
  },
});

export const updateDraft = mutation({
  args: {
    id: v.id("newsletterDigests"),
    subject: v.optional(v.string()),
    htmlContent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const digest = await ctx.db.get(args.id);
    if (!digest) {
      throw new Error("Newsletter digest not found.");
    }
    if (digest.status !== "draft") {
      throw new Error("Only draft newsletters can be edited.");
    }

    const updates: Record<string, string> = {};
    if (args.subject !== undefined) updates.subject = args.subject;
    if (args.htmlContent !== undefined) updates.htmlContent = args.htmlContent;

    await ctx.db.patch(args.id, updates);
  },
});

export const approve = mutation({
  args: { id: v.id("newsletterDigests") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const digest = await ctx.db.get(args.id);
    if (!digest) {
      throw new Error("Newsletter digest not found.");
    }
    if (digest.status !== "draft") {
      throw new Error("Only draft newsletters can be approved.");
    }
    await ctx.db.patch(args.id, { status: "approved" });
  },
});

export const markSent = mutation({
  args: { id: v.id("newsletterDigests") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const digest = await ctx.db.get(args.id);
    if (!digest) {
      throw new Error("Newsletter digest not found.");
    }
    if (digest.status !== "approved") {
      throw new Error("Only approved newsletters can be marked as sent.");
    }
    await ctx.db.patch(args.id, { status: "sent", sentAt: Date.now() });
  },
});

export const deleteDraft = mutation({
  args: { id: v.id("newsletterDigests") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const digest = await ctx.db.get(args.id);
    if (!digest) {
      throw new Error("Newsletter digest not found.");
    }
    if (digest.status !== "draft") {
      throw new Error("Only draft newsletters can be deleted.");
    }
    await ctx.db.delete(args.id);
  },
});
