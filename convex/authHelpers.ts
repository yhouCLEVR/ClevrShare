import { QueryCtx, MutationCtx } from "./_generated/server";
import { Doc } from "./_generated/dataModel";

// ── Error classes ───────────────────────────────────────────────────

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

// ── Types ───────────────────────────────────────────────────────────

type UserRole = "employee" | "contentCreator" | "manager" | "admin";

// ── Helpers ─────────────────────────────────────────────────────────

/** Get the current authenticated user or throw. */
export async function getCurrentUser(
  ctx: QueryCtx | MutationCtx
): Promise<Doc<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new AuthError("Authentication required. Please sign in.");
  }

  const email = identity.email;
  if (!email) {
    throw new AuthError(
      "User identity missing email. Please ensure your account is properly set up."
    );
  }

  const user = await ctx.db
    .query("users")
    .withIndex("by_email", (q) => q.eq("email", email))
    .unique();

  if (!user) {
    throw new NotFoundError(
      "User not found. Please ensure your account is properly set up."
    );
  }

  return user;
}

/** Check if the current user has a specific role. */
export async function hasRole(
  ctx: QueryCtx | MutationCtx,
  role: UserRole
): Promise<boolean> {
  try {
    const user = await getCurrentUser(ctx);
    return (user.roles ?? []).includes(role);
  } catch {
    return false;
  }
}

export async function isAdmin(
  ctx: QueryCtx | MutationCtx
): Promise<boolean> {
  return hasRole(ctx, "admin");
}

export async function isContentCreator(
  ctx: QueryCtx | MutationCtx
): Promise<boolean> {
  try {
    const user = await getCurrentUser(ctx);
    return (user.roles ?? []).includes("contentCreator") || (user.roles ?? []).includes("admin");
  } catch {
    return false;
  }
}

export async function isManager(
  ctx: QueryCtx | MutationCtx
): Promise<boolean> {
  try {
    const user = await getCurrentUser(ctx);
    return (user.roles ?? []).includes("manager") || (user.roles ?? []).includes("admin");
  } catch {
    return false;
  }
}

// ── Guards ───────────────────────────────────────────────────────────

/** Require any authenticated user. */
export async function requireAuth(
  ctx: QueryCtx | MutationCtx
): Promise<Doc<"users">> {
  return getCurrentUser(ctx);
}

/** Require admin role. */
export async function requireAdmin(
  ctx: QueryCtx | MutationCtx
): Promise<Doc<"users">> {
  const user = await requireAuth(ctx);
  if (!(user.roles ?? []).includes("admin")) {
    throw new ForbiddenError("Admin access required.");
  }
  return user;
}

/** Require content creator or admin role. */
export async function requireContentCreator(
  ctx: QueryCtx | MutationCtx
): Promise<Doc<"users">> {
  const user = await requireAuth(ctx);
  if (!(user.roles ?? []).includes("contentCreator") && !(user.roles ?? []).includes("admin")) {
    throw new ForbiddenError("Content Creator access required.");
  }
  return user;
}

/** Require manager or admin role. */
export async function requireManager(
  ctx: QueryCtx | MutationCtx
): Promise<Doc<"users">> {
  const user = await requireAuth(ctx);
  if (!(user.roles ?? []).includes("manager") && !(user.roles ?? []).includes("admin")) {
    throw new ForbiddenError("Manager access required.");
  }
  return user;
}
