---
name: auth-reference
description: Complete authentication reference document for ProjectStarter (Better Auth + Convex + TanStack Start). Use to debug and verify auth implementation in derived apps.
metadata:
  type: reference
---

# Authentication Reference — ProjectStarter

> Source: `C:\ProjectCode\ProjectStarter-Origional`  
> Stack: **Better Auth** + **Convex** + **TanStack Start (React)**  
> Use this document to verify that any app derived from this starter has auth wired up correctly.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [File Map](#2-file-map)
3. [Environment Variables](#3-environment-variables)
4. [Dependencies](#4-dependencies)
5. [Backend — Convex Setup](#5-backend--convex-setup)
6. [Frontend — Client Setup](#6-frontend--client-setup)
7. [Route Structure](#7-route-structure)
8. [Full Sign-In Flow (Step by Step)](#8-full-sign-in-flow-step-by-step)
9. [Full Sign-Up Flow (Step by Step)](#9-full-sign-up-flow-step-by-step)
10. [Password Reset Flow](#10-password-reset-flow)
11. [OAuth Flow (GitHub / Google)](#11-oauth-flow-github--google)
12. [Session Lifecycle](#12-session-lifecycle)
13. [Backend Auth Guards](#13-backend-auth-guards)
14. [Custom Function Builders](#14-custom-function-builders)
15. [User Schema & Two-User-System Design](#15-user-schema--two-user-system-design)
16. [Role-Based Access Control](#16-role-based-access-control)
17. [Protected Route Pattern](#17-protected-route-pattern)
18. [HTTP Auth Routes](#18-http-auth-routes)
19. [Testing Auth Guards](#19-testing-auth-guards)
20. [Debugging Checklist](#20-debugging-checklist)

---

## 1. Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                        Browser                               │
│                                                              │
│  authClient (better-auth/react)                              │
│    ├── signIn.email / signUp.email                           │
│    ├── signIn.social (GitHub, Google)                        │
│    └── useSession() hook                                     │
└────────────────────────┬─────────────────────────────────────┘
                         │ POST/GET /api/auth/*
                         ▼
┌──────────────────────────────────────────────────────────────┐
│                  TanStack Start Server                       │
│                                                              │
│  src/routes/api/auth/$.ts  ──→  handler() from auth-server  │
│  src/routes/__root.tsx     ──→  getToken() sets JWT on client│
└────────────────────────┬─────────────────────────────────────┘
                         │ Proxies to Convex HTTP
                         ▼
┌──────────────────────────────────────────────────────────────┐
│                     Convex Backend                           │
│                                                              │
│  convex/http.ts            HTTP router                       │
│  convex/auth.ts            Better Auth instance              │
│  convex/auth.config.ts     JWT provider config               │
│  convex/authHelpers.ts     getCurrentUser, requireAdmin etc  │
│  convex/functions.ts       userQuery, userMutation builders  │
│  convex/users.ts           App user CRUD                     │
└──────────────────────────────────────────────────────────────┘
```

**Key design principle:** Better Auth runs *inside Convex* as a component (`@convex-dev/better-auth`). All auth HTTP traffic is proxied from TanStack Start → Convex HTTP actions. Sessions are stored in Convex, tokens are issued as JWTs, cookies are set by Convex's HTTP layer.

---

## 2. File Map

| File | Purpose |
|------|---------|
| `convex/auth.config.ts` | Tells Convex which JWT provider to use (Better Auth) |
| `convex/auth.ts` | Better Auth instance: providers, email/password, OAuth |
| `convex/authHelpers.ts` | Backend guards: `getCurrentUser`, `requireAuth`, `requireAdmin`, `hasRole` |
| `convex/functions.ts` | Custom builders: `userQuery`, `userMutation`, `adminQuery`, `adminMutation` |
| `convex/users.ts` | App user CRUD: `getCurrentUser`, `provisionUser`, `updateProfile`, `updateUserRoles` |
| `convex/schema.ts` | DB schema — includes `users` table with `by_email` index and `roles` field |
| `convex/http.ts` | Registers Better Auth HTTP routes on Convex HTTP router |
| `convex/convex.config.ts` | Loads `@convex-dev/better-auth` as a component |
| `src/lib/auth-client.ts` | Client-side singleton: `authClient`, `useSession`, `signIn`, `signUp`, `signOut` |
| `src/lib/auth-server.ts` | Server-side: `getToken`, `handler`, `fetchAuthQuery/Mutation/Action` |
| `src/routes/__root.tsx` | Root layout: SSR token fetch → sets token on ConvexQueryClient |
| `src/routes/_app.tsx` | Auth-gated layout: redirects to `/signin` if not authenticated |
| `src/routes/signin.tsx` | Sign-in page (email/password + OAuth) |
| `src/routes/signup.tsx` | Sign-up page (email/password + OAuth) |
| `src/routes/forgot-password.tsx` | Password reset request page |
| `src/routes/reset-password.tsx` | Password reset confirmation page |
| `src/routes/api/auth/$.ts` | Catch-all route → proxies all `/api/auth/*` to `handler()` |
| `src/components/auth/password-input.tsx` | Reusable password input + `isPasswordValid()` |
| `src/components/auth/user-menu.tsx` | User menu with sign-out button |

---

## 3. Environment Variables

### Local `.env.local` (auto-set by `bunx convex dev`)

```env
CONVEX_DEPLOYMENT=dev:<deployment-name>
VITE_CONVEX_URL=https://<deployment>.convex.cloud
VITE_CONVEX_SITE_URL=https://<deployment>.convex.site
VITE_SITE_URL=http://localhost:3000
```

> `VITE_CONVEX_SITE_URL` is the HTTP Actions base URL — this is where Better Auth callback URLs point.

### Convex Dashboard (set via `bunx convex env set KEY value`)

| Variable | Required | Purpose |
|----------|----------|---------|
| `BETTER_AUTH_SECRET` | **Yes** | Secret key for JWT signing. Generate with `openssl rand -base64 32` |
| `SITE_URL` | **Yes** | Base URL for redirect URLs (e.g. `https://yourapp.com`) |
| `AUTH_GITHUB_ID` | If using GitHub | GitHub OAuth App client ID |
| `AUTH_GITHUB_SECRET` | If using GitHub | GitHub OAuth App client secret |
| `AUTH_GOOGLE_ID` | If using Google | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | If using Google | Google OAuth client secret |

**How to set:**
```bash
bunx convex env set BETTER_AUTH_SECRET "your-secret-here"
bunx convex env set SITE_URL "http://localhost:3000"
```

---

## 4. Dependencies

### Required packages

```json
{
  "@convex-dev/better-auth": "^0.11.3",
  "better-auth": "1.5.3",
  "convex": "1.32.0",
  "jose": "^6.1.3"
}
```

### Supporting packages (forms, validation)

```json
{
  "@hookform/resolvers": "^5.2.2",
  "react-hook-form": "^7.71.2",
  "zod": "^4.3.6"
}
```

### Dev/test

```json
{
  "convex-test": "^0.0.41"
}
```

**Red flags if missing:**
- No `@convex-dev/better-auth` → nothing will work
- No `jose` → JWT parsing will fail
- `better-auth` version mismatch → subtle breakage

---

## 5. Backend — Convex Setup

### `convex/convex.config.ts`
Loads the Better Auth component:
```typescript
import { defineApp } from "convex/server";
import betterAuth from "@convex-dev/better-auth/convex.config";

const app = defineApp();
app.use(betterAuth);
export default app;
```
**Must exist.** Without this, the Better Auth component tables and HTTP routes are never registered.

---

### `convex/auth.config.ts`
Tells Convex to use Better Auth's JWT provider:
```typescript
import { getAuthConfigProvider } from "@convex-dev/better-auth/auth-config";
import type { AuthConfig } from "convex/server";

export default {
  providers: [getAuthConfigProvider()],
} satisfies AuthConfig;
```
**Must exist.** Without this, `ctx.auth.getUserIdentity()` will always return null.

---

### `convex/auth.ts`
Defines the Better Auth instance with providers:
```typescript
import { betterAuth } from "better-auth/minimal";
import { createClient } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { components } from "./_generated/api";

export const { auth: authComponent, createAuth } = createClient(
  components.betterAuth,
  (convexEnv) =>
    betterAuth({
      baseURL: process.env.SITE_URL ?? "http://localhost:3000",
      emailAndPassword: {
        enabled: true,
        requireEmailVerification: false,
      },
      socialProviders: {
        github: {
          clientId: process.env.AUTH_GITHUB_ID!,
          clientSecret: process.env.AUTH_GITHUB_SECRET!,
        },
        google: {
          clientId: process.env.AUTH_GOOGLE_ID!,
          clientSecret: process.env.AUTH_GOOGLE_SECRET!,
        },
      },
      plugins: [convex(convexEnv)],
    })
);
```

**Key decisions here:**
- `requireEmailVerification: false` — users can sign in without verifying email. Change to `true` to require it.
- `baseURL` — must match your actual site URL; affects email links and OAuth redirects.
- Remove social providers you're not using; they fail gracefully but add noise.

---

### `convex/http.ts`
Registers Better Auth HTTP routes:
```typescript
import { httpRouter } from "convex/server";
import { authComponent, createAuth } from "./auth";

const http = httpRouter();
authComponent.registerRoutes(http, createAuth);
export default http;
```
**Must exist and export default.** Without this, `/api/auth/*` returns 404 in Convex.

---

### `convex/authHelpers.ts`
Backend auth utilities used by all queries/mutations/actions:

```typescript
// Get current authenticated app user (throws AuthError if not signed in)
export async function getCurrentUser(ctx): Promise<Doc<"users">>

// Returns true/false — never throws
export async function hasRole(ctx, role: string): Promise<boolean>

// Throws AuthError if not authenticated
export async function requireAuth(ctx): Promise<Doc<"users">>

// Throws ForbiddenError if not admin
export async function requireAdmin(ctx): Promise<Doc<"users">>
```

**How `getCurrentUser` works:**
1. Calls `ctx.auth.getUserIdentity()` — validates the JWT from the request
2. Gets `tokenIdentifier` (a unique string like `"https://...#user_id"`) and `email`
3. Looks up app user in `users` table by `email` (via `by_email` index)
4. If no user found and context is a **mutation**, auto-inserts a new user (idempotent provision)
5. If no user found and context is a **query**, throws `AuthError`
6. Returns `Doc<"users">`

---

## 6. Frontend — Client Setup

### `src/lib/auth-client.ts`
The singleton Better Auth client. **Import from here everywhere.**

```typescript
import { createAuthClient } from "better-auth/react";
import { convexClient } from "@convex-dev/better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [convexClient()],
});

export const { useSession, signIn, signUp, signOut } = authClient;
```

**Usage patterns:**

```typescript
// Check session in any component
const { data: session, isPending } = useSession();

// Sign in with email/password
await authClient.signIn.email({ email, password });

// Sign in with OAuth
await authClient.signIn.social({ provider: "github" });  // or "google"

// Sign up
await authClient.signUp.email({ email, password, name });

// Sign out
await authClient.signOut();
```

---

### `src/lib/auth-server.ts`
Server-side helper for TanStack Start SSR:

```typescript
import { convexBetterAuthReactStart } from "@convex-dev/better-auth/react-start";

export const { handler, getToken, fetchAuthQuery, fetchAuthMutation, fetchAuthAction } =
  convexBetterAuthReactStart({
    convexUrl: process.env.VITE_CONVEX_URL!,
    convexSiteUrl: process.env.VITE_CONVEX_SITE_URL!,
  });
```

- `handler` — used in `src/routes/api/auth/$.ts` to handle all auth HTTP requests
- `getToken` — reads the session cookie server-side and returns a JWT (used in `__root.tsx`)
- `fetchAuthQuery/Mutation/Action` — server-side Convex callers with auth token injected

---

### `src/routes/__root.tsx`
Root layout — SSR auth bootstrap:

```typescript
// Server-side function called before render on every page
const getAuth = createServerFn().handler(async () => {
  return { token: await getToken() };
});

// Before any route loads
export const Route = createRootRoute({
  beforeLoad: async ({ context }) => {
    const { token } = await getAuth();
    if (token) {
      context.convexQueryClient.setAuth(token, /* refresh fn */);
    }
    return { token };
  },
  component: RootComponent,
});

function RootComponent() {
  const { token } = Route.useRouteContext();
  return (
    <ConvexBetterAuthProvider client={convexQueryClient} authClient={authClient} initialToken={token}>
      <Outlet />
    </ConvexBetterAuthProvider>
  );
}
```

**Why this matters:** Without `getToken()` in `beforeLoad`, SSR-rendered pages won't have auth context — causing a flash of unauthenticated UI or redirect loops.

---

## 7. Route Structure

```
/                        Public landing page
/signin                  Sign-in page
/signup                  Sign-up page
/forgot-password         Password reset request
/reset-password          Password reset (token from email)
/api/auth/$              Catch-all → proxies to handler()

/_app                    Auth-gated layout (redirects to /signin if not logged in)
  /dashboard             Main app page
  /profile               User profile
  /admin                 Admin-only page (also checked with requireAdmin in queries)
```

**The `_app` layout** (`src/routes/_app.tsx`) acts as the auth gate:
```typescript
function AppLayout() {
  const { data: session, isPending } = useSession();
  
  if (isPending) return <LoadingSpinner />;
  if (!session) return <Navigate to="/signin" />;
  
  return <AppShell />;
}
```

All protected pages live under `/_app/`. Public pages (signin, signup, landing) live outside it.

---

## 8. Full Sign-In Flow (Step by Step)

```
1. User visits /signin

2. User types email + password, clicks "Sign In"
   → authClient.signIn.email({ email, password, callbackURL: "/dashboard" })

3. Better Auth client POSTs to /api/auth/sign-in/email

4. TanStack Start catches at src/routes/api/auth/$.ts
   → calls handler() from auth-server.ts

5. handler() proxies request to Convex HTTP action
   → POST https://<deployment>.convex.site/api/auth/sign-in/email

6. Convex Better Auth validates credentials:
   - Looks up user account by email in Better Auth tables
   - Compares bcrypt hash of password
   - If valid: creates a session record

7. Better Auth returns response with Set-Cookie header:
   Set-Cookie: better-auth.session_token=<jwt>; HttpOnly; Secure; SameSite=Lax

8. Browser stores the session cookie

9. Redirect to /dashboard (callbackURL)

10. __root.tsx beforeLoad fires:
    → getToken() reads the session cookie
    → Returns JWT string (e.g. "eyJhbG...")
    → context.convexQueryClient.setAuth(token)

11. _app.tsx layout mounts:
    → useSession() returns { data: session }  (non-null)
    → useQuery(api.users.getCurrentUser) fires with JWT
    → Convex validates JWT via ctx.auth.getUserIdentity()
    → authHelpers.getCurrentUser() looks up users table by email
    → Returns Doc<"users">

12. If user record not found: provisionUser mutation creates it

13. App renders with authenticated user context
```

**Common failure points:**
- Step 5: `VITE_CONVEX_SITE_URL` is wrong → 404 on auth requests
- Step 7: `BETTER_AUTH_SECRET` not set → JWT signing fails
- Step 10: `getToken()` not in `beforeLoad` → auth flash
- Step 11: `by_email` index missing on `users` table → query fails

---

## 9. Full Sign-Up Flow (Step by Step)

```
1. User visits /signup

2. User types name, email, password, clicks "Create Account"
   → Validates: password >= 8 chars (isPasswordValid())
   → authClient.signUp.email({ email, password, name, callbackURL: "/dashboard" })

3. POST /api/auth/sign-up/email → handler() → Convex HTTP

4. Better Auth:
   - Checks email not already in use
   - bcrypt-hashes the password
   - Creates user + account records in Better Auth tables
   - Creates session
   - Sets session cookie

5. Redirect to /dashboard

6. Same as sign-in steps 10–13
   → provisionUser mutation fires on first load (creates app users table record)
   → New user gets roles: ["user"] by default
```

**Email uniqueness:** Enforced by Better Auth. If email exists, sign-up returns an error — handle this in the form with a catch.

---

## 10. Password Reset Flow

```
1. /forgot-password: user enters email
   → authClient.requestPasswordReset({ email, redirectTo: "/reset-password" })
   → Better Auth sends email with reset link:
     /reset-password?token=<reset-token>

2. /reset-password: reads ?token from URL
   → authClient.resetPassword({ token, newPassword })
   → Better Auth validates token (single-use, time-limited)
   → Updates bcrypt hash in account record
   → Redirects to /signin
```

**Email sending:** Requires an email provider configured in Better Auth (e.g. Resend, Nodemailer). The starter does not ship a preconfigured email provider — you must add one for password reset to work in production.

---

## 11. OAuth Flow (GitHub / Google)

```
1. User clicks "Sign in with GitHub" on /signin or /signup

2. authClient.signIn.social({ provider: "github", callbackURL: "/dashboard" })

3. Browser redirects to GitHub OAuth authorization URL

4. User authorizes on GitHub

5. GitHub redirects to: https://<deployment>.convex.site/api/auth/callback/github

6. Convex Better Auth handles callback:
   - Exchanges code for GitHub access token
   - Fetches user profile from GitHub API
   - Creates or finds user account (by email)
   - Creates session, sets cookie

7. Redirect to /dashboard

8. Same as sign-in steps 10–13
```

**Callback URL configuration:**
- In GitHub OAuth App settings: add `https://<deployment>.convex.site/api/auth/callback/github`
- In Google OAuth credentials: add `https://<deployment>.convex.site/api/auth/callback/google`
- For local dev: add `http://localhost:3000/api/auth/callback/github` (or use ngrok)

---

## 12. Session Lifecycle

| Event | What Happens |
|-------|-------------|
| Sign in | Session record created in Convex; JWT set in HTTP-only cookie |
| Page load | `getToken()` reads cookie → JWT passed to ConvexQueryClient |
| Convex query/mutation | JWT validated by `ctx.auth.getUserIdentity()` |
| Sign out | `authClient.signOut()` → DELETE session in Convex → Cookie cleared |
| Session expiry | Better Auth rotates or expires the cookie (configurable via `sessionMaxAge`) |
| Token refresh | `setAuth(token, refreshFn)` — the refresh function calls `getToken()` to get a new JWT if needed |

**Cookie name:** `better-auth.session_token`  
**Cookie flags:** `HttpOnly`, `Secure` (prod), `SameSite=Lax`  
**Storage:** Sessions stored in Convex DB in Better Auth's internal tables

---

## 13. Backend Auth Guards

All live in `convex/authHelpers.ts`. Use these in your queries, mutations, and actions.

```typescript
import { getCurrentUser, requireAuth, requireAdmin, hasRole } from "./authHelpers";

// In a query (read-only, throws if not logged in)
export const myData = query({
  handler: async (ctx) => {
    const user = await requireAuth(ctx);
    return ctx.db.query("items").filter(q => q.eq(q.field("userId"), user._id)).collect();
  },
});

// In a mutation (read/write, throws if not logged in)
export const createItem = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    return ctx.db.insert("items", { name: args.name, userId: user._id });
  },
});

// Admin-only mutation
export const deleteUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete(args.userId);
  },
});

// Check role without throwing
export const maybeAdmin = query({
  handler: async (ctx) => {
    const isAdmin = await hasRole(ctx, "admin");
    return { isAdmin };
  },
});
```

**Error types thrown:**
- `AuthError` (status 401) — not authenticated
- `ForbiddenError` (status 403) — authenticated but wrong role
- `NotFoundError` (status 404) — user record missing

---

## 14. Custom Function Builders

`convex/functions.ts` provides builders that auto-inject `ctx.user`:

```typescript
import { userQuery, userMutation, adminQuery, adminMutation } from "./functions";

// userQuery: auto-checks auth, ctx.user is available
export const list = userQuery({
  handler: async (ctx) => {
    // ctx.user is Doc<"users"> — no manual auth check needed
    return ctx.db.query("items")
      .filter(q => q.eq(q.field("userId"), ctx.user._id))
      .collect();
  },
});

// adminMutation: auto-checks admin role
export const seedData = adminMutation({
  handler: async (ctx) => {
    // Only admins reach here
  },
});
```

**When to use which:**

| Builder | Use when |
|---------|----------|
| Raw `query` | Public data, no auth needed |
| `userQuery` | Any authenticated user can read |
| `adminQuery` | Admin dashboard, sensitive reads |
| Raw `mutation` | Public operations (e.g. submit contact form) |
| `userMutation` | User creates/updates their own data |
| `adminMutation` | Admin-only data changes |
| `action` + `requireAuth/Admin` | External API calls with auth |

---

## 15. User Schema & Two-User-System Design

### Two separate user records coexist

**Better Auth tables** (managed by the component, not directly touched):
- `betterAuth/users` — identity record (email, name, emailVerified)
- `betterAuth/session` — session records
- `betterAuth/account` — OAuth account links + password hashes
- `betterAuth/verification` — email/password reset tokens

**App `users` table** (in `convex/schema.ts`, app-owned):
```typescript
users: defineTable({
  name: v.optional(v.string()),
  email: v.optional(v.string()),
  emailVerificationTime: v.optional(v.number()),
  image: v.optional(v.string()),
  avatarUrl: v.optional(v.string()),
  roles: v.optional(v.array(v.union(v.literal("user"), v.literal("admin")))),
  createdAt: v.optional(v.number()),
  updatedAt: v.optional(v.number()),
  isAnonymous: v.optional(v.boolean()),
}).index("by_email", ["email"]),
```

### Bridge: how they connect

`authHelpers.getCurrentUser()` bridges the two:
1. Gets JWT identity from `ctx.auth.getUserIdentity()` (comes from Better Auth JWT)
2. Extracts `email` from the identity
3. Queries `users` table: `.withIndex("by_email", q => q.eq("email", email))`
4. Returns the app user record

### Key rule: `by_email` index is mandatory

Without `.index("by_email", ["email"])` on the `users` table, `getCurrentUser` will fail (it does a full table scan at best, or throws at worst).

### Provisioning (first login)

On first sign-in, the app `users` record doesn't exist yet. The `_app.tsx` layout handles this:
```typescript
const user = useQuery(api.users.getCurrentUser);  // returns null on first visit
const provisionUser = useMutation(api.users.provisionUser);

useEffect(() => {
  if (session && user === null) {
    provisionUser();  // idempotent — safe to call multiple times
  }
}, [session, user]);
```

`provisionUser` reads the JWT identity to populate `name`, `email`, `image` and inserts with `roles: ["user"]`.

---

## 16. Role-Based Access Control

### Roles
```typescript
export const ROLES = ["user", "admin"] as const;
type Role = (typeof ROLES)[number];
```

### Default role
New users provisioned with `roles: ["user"]`.

### Assigning roles (admin only)
```typescript
// convex/users.ts
export const updateUserRoles = adminMutation({
  args: { userId: v.id("users"), roles: v.array(roleValidator) },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, { roles: args.roles });
  },
});
```

### Frontend role check pattern
```typescript
const { data: session } = useSession();
const user = useQuery(api.users.getCurrentUser);

const isAdmin = user?.roles?.includes("admin") ?? false;
```

### Backend role check pattern
```typescript
// Option A: helper function
const isAdmin = await hasRole(ctx, "admin");

// Option B: builder (throws ForbiddenError automatically)
export const adminAction = adminMutation({ ... });
```

---

## 17. Protected Route Pattern

### Whole layout gate (`_app.tsx`)
```typescript
const { data: session, isPending } = useSession();

if (isPending) return <LoadingSpinner />;
if (!session) return <Navigate to="/signin" />;

return <Outlet />;
```

### Page-level additional role check
```typescript
const user = useQuery(api.users.getCurrentUser);

if (!user?.roles?.includes("admin")) {
  return <Navigate to="/dashboard" />;
}
```

### Pattern: never render before auth resolves
Always check `isPending` before checking `session`. Rendering `null` is better than a redirect flash.

---

## 18. HTTP Auth Routes

All `/api/auth/*` requests are handled by Better Auth via Convex HTTP.

**The proxy chain:**
```
Browser → /api/auth/* 
  → src/routes/api/auth/$.ts (TanStack Start catch-all)
  → handler() from auth-server.ts
  → https://<convex-site-url>/api/auth/*  (Convex HTTP)
  → authComponent.registerRoutes() handler
  → Better Auth instance
```

**Why proxy through TanStack Start?**  
Cookies are set on the TanStack Start origin (e.g. `localhost:3000`). If the browser called Convex directly, the cookie domain would be `convex.site` — unusable for same-origin requests to the app.

**Key routes registered by Better Auth:**
```
POST /api/auth/sign-in/email
POST /api/auth/sign-up/email
POST /api/auth/sign-out
POST /api/auth/reset-password
POST /api/auth/forgot-password
GET  /api/auth/callback/github
GET  /api/auth/callback/google
GET  /api/auth/session
```

---

## 19. Testing Auth Guards

### Setup

```typescript
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import schema from "./schema";

const t = convexTest(schema);
```

### Create test users

```typescript
async function createTestUser(t, opts = {}) {
  const { name = "Test User", email = "test@example.com", roles = ["user"] } = opts;
  
  const userId = await t.run(async (ctx) => {
    return ctx.db.insert("users", { name, email, roles, createdAt: Date.now() });
  });
  
  // withIdentity simulates an authenticated JWT
  const asUser = t.withIdentity({
    name,
    email,
    subject: userId,
    tokenIdentifier: `test|${userId}`,
  });
  
  return { userId, asUser, name, email };
}
```

### Test patterns

```typescript
// Test: unauthenticated rejection
test("rejects unauthenticated requests", async () => {
  await expect(t.query(api.notes.list, {})).rejects.toThrow("Not authenticated");
});

// Test: authenticated user access
test("allows authenticated users", async () => {
  const { asUser } = await createTestUser(t);
  const result = await asUser.query(api.notes.list, {});
  expect(result).toEqual([]);
});

// Test: admin-only rejection
test("rejects non-admins from admin endpoints", async () => {
  const { asUser } = await createTestUser(t, { roles: ["user"] });
  await expect(asUser.mutation(api.users.updateUserRoles, { ... })).rejects.toThrow();
});

// Test: admin access
test("allows admins to update roles", async () => {
  const { asUser } = await createTestUser(t, { roles: ["admin"] });
  await asUser.mutation(api.users.updateUserRoles, { userId, roles: ["admin"] });
});
```

---

## 20. Debugging Checklist

Use this checklist when auth is broken in a derived app.

### Setup
- [ ] `@convex-dev/better-auth` is installed and matches the `better-auth` version
- [ ] `convex/convex.config.ts` calls `app.use(betterAuth)`
- [ ] `convex/auth.config.ts` exports `providers: [getAuthConfigProvider()]`
- [ ] `convex/http.ts` calls `authComponent.registerRoutes(http, createAuth)`
- [ ] `BETTER_AUTH_SECRET` is set in Convex dashboard env vars
- [ ] `SITE_URL` is set in Convex dashboard env vars
- [ ] `VITE_CONVEX_URL` and `VITE_CONVEX_SITE_URL` are in `.env.local`

### OAuth (if using)
- [ ] `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` set in Convex dashboard
- [ ] `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` set in Convex dashboard
- [ ] Callback URL registered in OAuth provider dashboard: `https://<deployment>.convex.site/api/auth/callback/<provider>`

### Frontend wiring
- [ ] `src/routes/api/auth/$.ts` exists and exports `GET` and `POST` calling `handler()`
- [ ] `src/routes/__root.tsx` calls `getToken()` in `beforeLoad` and wraps app in `ConvexBetterAuthProvider`
- [ ] `src/routes/_app.tsx` checks `useSession()` and redirects to `/signin` when null
- [ ] `authClient` is created with `convexClient()` plugin

### Schema
- [ ] `users` table exists in `convex/schema.ts`
- [ ] `.index("by_email", ["email"])` is on the `users` table
- [ ] `roles` field exists as `v.optional(v.array(...))`

### User provisioning
- [ ] `provisionUser` mutation exists and is called on first login
- [ ] `getCurrentUser` query returns null gracefully (doesn't throw)

### Common errors and causes

| Error | Likely Cause |
|-------|-------------|
| `Not authenticated` on every request | `auth.config.ts` missing or `getAuthConfigProvider()` not called |
| 404 on `/api/auth/*` | `http.ts` missing or not exporting default |
| Cookie not set after sign-in | `VITE_CONVEX_SITE_URL` mismatch, or proxy route missing |
| OAuth redirect fails | Callback URL not registered in provider; `AUTH_*` env vars missing |
| `Cannot read email of undefined` | `by_email` index missing on `users` table |
| Infinite redirect loop | `_app.tsx` checking `useSession()` but session not propagated (check `__root.tsx`) |
| Session lost on page refresh | `getToken()` not called in `beforeLoad`; SSR token not set on query client |
| `BETTER_AUTH_SECRET` error | Not set in Convex dashboard (not `.env.local`) |
| New user has no record | `provisionUser` not called after first sign-in |
| Admin route accessible to regular user | Using raw `query` instead of `adminQuery`, or frontend not checking role |
