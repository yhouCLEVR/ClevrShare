# CLEVR Knowledge Hub — Product Specification

> **Purpose of this document.** This is a complete, build-ready specification for the CLEVR Knowledge Hub. It is written so that an engineer (or AI coding agent) with no prior exposure to the codebase can rebuild the application from scratch with identical behavior. It captures the product intent, the data model, every feature module with its exact business logic (formulas, thresholds, ordering rules, state machines), the role/permission model, the backend function inventory, the frontend route/component map, and operational concerns (cron, env, build).
>
> Where a number, weight, or rule appears, it is the **actual** value taken from the implementation, not an approximation.

---

## 1. Product Overview

**CLEVR Knowledge Hub** is an internal knowledge-sharing platform for a company. It lets content curators publish links to learning resources (articles, videos, podcasts, tutorials, etc.), organizes them by topic domain and difficulty, and drives employee engagement through personalization, gamification, structured learning paths, and manager-assigned learning.

### Primary goals
1. **Curate & publish** high-quality internal/external learning content with an editorial workflow.
2. **Personalize discovery** so each employee sees content relevant to their role, interest domains, and difficulty preference.
3. **Track engagement** at a fine grain (click → partial → full) and credit reading time.
4. **Motivate** through streaks, badges, and leaderboards.
5. **Structure learning** via Learning Paths ("101s") and manager assignments with due dates.
6. **Maintain content quality** via problem reporting and curator task management.

### Core capability list (feature modules)
1. Authentication & onboarding (better-auth, 5-step wizard, role-first)
2. Content management (articles with a 6-state workflow, URL metadata auto-fill)
3. Personalized feed (5 ranked sections)
4. Engagement tracking (clicks, likes, 5-star ratings, emoji reactions, shares, reading-time credit, mark-as-read)
5. Gamification (streaks, 14 badges, leaderboard with streak multipliers)
6. Collections & bookmarks
7. Share links (token-based)
8. Article submissions (employee suggests → curator reviews)
9. Analytics (creator / manager / admin dashboards)
10. Admin tools (users, domains, teams, job functions, seeding, newsletters, feedback)
11. File uploads (MinIO/S3 presigned URLs)
12. Learning Paths / "101s" (with versioning + auto-complete from history)
13. Task-driven learning (manager assignments with completion gating)
14. Problem reporting (resource tasks, Kanban workflow)
15. Subscriptions (domains & learning paths)
16. In-app feedback widget
17. Per-domain difficulty preferences
18. Notifications (in-app bell)

---

## 2. Tech Stack

> ⚠️ **Important:** The repository's `CLAUDE.md` describes a **Next.js 14 + Clerk** stack. The codebase has since been **migrated to TanStack Start + Vite + better-auth**. The page files under `src/app/(app)/` retain Next.js-style conventions (`"use client"`, `next/navigation` imports, `(app)` route-group folders) and are compiled into a TanStack Router route tree (`src/routeTree.gen.ts`). When rebuilding, treat the table below as authoritative over `CLAUDE.md`.

| Layer | Technology | Notes |
|-------|-----------|-------|
| Backend / DB | **Convex** `^1.34` | Reactive, transactional, real-time sync. The heart of the app. |
| Frontend framework | **TanStack Start** `^1.167` + **TanStack Router** `^1.168` | SSR/streaming via `@tanstack/react-start`; file-based routing compiled to `routeTree.gen.ts`. |
| Build tool | **Vite** `^8` | `vite dev` / `vite build`; production server `node server-node.mjs`. |
| Data fetching | **@convex-dev/react-query** + **@tanstack/react-query** `^5` | `ConvexQueryClient` bridges Convex subscriptions into React Query. Many pages also use `convex/react` `useQuery`/`useMutation` directly. |
| Auth | **better-auth** `1.5.3` via **@convex-dev/better-auth** | Email/password + GitHub + Google OAuth. Replaces Clerk. Auth tables owned by the better-auth Convex component. |
| UI | **React 19**, **Tailwind CSS v4**, **shadcn/ui** (Radix primitives), **lucide-react** icons | |
| Charts | **recharts** `^3` | Analytics dashboards. |
| Forms | **react-hook-form** + **zod** + **@hookform/resolvers** | |
| Markdown | **react-markdown** + **remark-gfm** | Article descriptions / docs. |
| Toasts | **sonner** + a shadcn toast | |
| Object storage | **MinIO / S3-compatible** (`minio` `^8`) | Presigned URLs for image/file uploads. |
| HTML scraping | **cheerio** `^1.2` | OG/meta-tag extraction for article URL auto-fill. |
| PDF | **unpdf** | PDF handling. |
| Dates | **date-fns** `^4` | |

### Convex runtime rules (must follow when rebuilding the backend)
- **Queries** are reactive & side-effect-free. **Mutations** are transactional DB read/write (no `fetch`). **Actions** are for side effects/external calls (no direct DB access — use `ctx.runQuery`/`ctx.runMutation`).
- Node-only packages (`minio`, `cheerio`) live in `"use node"` files that export **only actions** (e.g. `fileActions.ts`, `articleActions.ts`).
- Trigger async server work from mutations via `ctx.scheduler.runAfter(0, ...)` (used for badge checks & streak updates after interactions).
- Add new fields to existing tables as `v.optional(...)` to avoid breaking validation against existing data.

---

## 3. Roles & Permissions

Four roles stored as an array on `users.roles` (a user may hold several). `admin` implicitly satisfies every lower guard.

| Role | Capabilities |
|------|--------------|
| **employee** | Default. Browse, read, engage, bookmark, collect, submit articles, view leaderboard, track learning-path progress, report content problems, subscribe, receive assignments. |
| **contentCreator** | + Create/edit/publish articles (scoped to assigned `curatorDomainIds`), manage learning paths, review submissions, validate collections, manage curator tasks, view creator analytics. |
| **manager** | + Assign resources/101s to team members, track completion, view team analytics. |
| **admin** | + Everything: user role management, domain/team/job-function CRUD, curator-domain assignment, data seeding, newsletters, company-wide analytics, feedback review. |

### Auth guards (`convex/authHelpers.ts`)
All guards first resolve the user via `getCurrentUser`, which: reads `ctx.auth.getUserIdentity()` → requires an `email` → looks up `users` by the `by_email` index → returns the `Doc<"users">`. Throws `AuthError` (no identity / no email), `NotFoundError` (no user record), or `ForbiddenError` (role check fails).

| Guard | Rule |
|-------|------|
| `getCurrentUser(ctx)` | Returns the authenticated user doc or throws. |
| `requireAuth(ctx)` | Any authenticated user (alias of `getCurrentUser`). |
| `requireAdmin(ctx)` | `roles` includes `"admin"`. |
| `requireContentCreator(ctx)` | `roles` includes `"contentCreator"` **or** `"admin"`. |
| `requireManager(ctx)` | `roles` includes `"manager"` **or** `"admin"`. |
| `hasRole(ctx, role)` | Boolean, never throws. |
| `isAdmin` / `isContentCreator` / `isManager` | Boolean variants (creator/manager also true for admins). |

Error classes: `AuthError`, `ForbiddenError`, `NotFoundError` (defined in `authHelpers.ts`; general utilities in `util.ts`).

---

## 4. Data Model

Convex schema in `convex/schema.ts`. **25 application tables** (the better-auth component owns additional auth tables — sessions, accounts, verification — outside this schema). All IDs are Convex `Id<"table">`. Timestamps are epoch-ms `number` unless noted.

### 4.1 `users`
Identity & preferences. Indexes: `by_email`, `by_team`.
```
name?, email? (indexed), emailVerificationTime?, image?, isAnonymous?, avatarUrl?,
roles?: ("employee"|"contentCreator"|"manager"|"admin"|"user")[]   // "user" = legacy better-auth value, migrated to "employee"
teamId?: Id<teams>,
jobFunctionIds?: Id<jobFunctions>[],
interestDomainIds?: Id<domains>[],          // chosen interest domains
curatorDomainIds?: Id<domains>[],           // domains a contentCreator may curate
preferredDifficulty?: "beginner"|"intermediate"|"expert",   // global fallback
domainDifficulties?: {domainId, difficulty}[],              // PRF-01 per-domain override
onboardingCompleted?: boolean,
streakCount?: number,
lastStreakDate?: string,                    // "YYYY-MM-DD"
emailDigestFrequency?: "daily"|"weekly"|"none",
createdAt?, updatedAt?
```

### 4.2 `articles`
Core content unit (a curated link). Indexes: `by_domain`, `by_status`, `by_created_by`, `by_domain_and_status`. Search index `search_articles` on `title` (filter fields `domainId`, `status`, `difficulty`).
```
title, url, description?, curatorNote?,
domainId: Id<domains>,
difficulty: "beginner"|"intermediate"|"expert",
templateType: "tutorial"|"quickTip"|"article"|"toolReview"|"podcast"|"video"|"newsletter"
              | "deepDive"|"externalLink"|"blog"  // last three legacy, kept for back-compat
isInternal?: boolean,
targetRoles?: {jobFunctionId, relevanceScore(1-5)}[],
coverImage?, estimatedReadTime: number (minutes),
status: "draft"|"scheduled"|"published"|"pushed"|"archived"|"deprecated",
scheduledFor?: number, expiryDate?: number,
createdBy: Id<users>, submittedBy?: Id<users>,
// denormalized counters:
viewCount?, likeCount?, avgRating?, ratingCount?, shareCount?,
createdAt, updatedAt
```

### 4.3 `articleTags` (join)
`articleId, tagId`. Indexes: `by_article`, `by_tag`.

### 4.4 `userArticleInteractions`
One row per (user, article). Indexes: `by_user`, `by_article`, `by_user_and_article`, `by_user_and_engagement`.
```
userId, articleId,
clicked?, clickedAt?, liked?, rating?(1-5), reactions?: string[], shared?,
textFeedback?,            // curator-visible free text
markedAsRead?,            // explicit user action, independent of engagement calc
engagementLevel: "none"|"clicked"|"partial"|"full",
readingTimeCredit?: number (minutes),
createdAt, updatedAt
```

### 4.5 `domains`
Topic categories. Index: `by_slug`.
```
name, slug, icon?, color?, description?, isActive?, createdAt, updatedAt?
```

### 4.6 `tags`
`name, slug, createdBy?, createdAt`. Indexes: `by_slug`, `by_name`.

### 4.7 `teams`
`name, managerIds: Id<users>[], createdAt, updatedAt?`. Index: `by_name`.

### 4.8 `jobFunctions`
`name, createdAt`. Index: `by_name`.

### 4.9 `collections` (playlists)
`name, description?, createdBy, visibility: "private"|"public"|"validated", validatedBy?, createdAt, updatedAt`. Indexes: `by_created_by`, `by_visibility`.

### 4.10 `collectionArticles` (join)
`collectionId, articleId, order, addedAt`. Indexes: `by_collection`, `by_article`.

### 4.11 `bookmarks`
`userId, articleId, createdAt`. Indexes: `by_user`, `by_user_and_article`.

### 4.12 `learningPathBookmarks`
`userId, learningPathId, createdAt`. Indexes: `by_user`, `by_user_and_path`.

### 4.13 `articleSubmissions`
`url, note?, suggestedDomainId?, submittedBy, status: "pending"|"approved"|"rejected", reviewedBy?, reviewNote?, articleId?(set on approval), createdAt, updatedAt`. Indexes: `by_status`, `by_submitted_by`.

### 4.14 `shareLinks`
`articleId, sharedBy, token, clickCount?, createdAt`. Indexes: `by_token`, `by_article`, `by_shared_by`.

### 4.15 `notifications`
`userId, type(string), title, message?, linkTo?(app-relative URL), relatedId?, isRead, createdAt`. Indexes: `by_user`, `by_user_and_read`.

### 4.16 `badges`
`badgeId(string slug), label, description, icon, criteria?, createdAt`. Index: `by_badge_id`.

### 4.17 `userBadges` (join)
`userId, badgeId: Id<badges>, earnedAt`. Indexes: `by_user`, `by_user_and_badge`.

### 4.18 `newsletterDigests`
`periodStart, periodEnd, subject, htmlContent, status: "draft"|"approved"|"sent", sentAt?, createdBy?, createdAt`. Index: `by_status`.

### 4.19 `learningPaths`
Indexes: `by_domain`, `by_status`, `by_slug`, `by_created_by`.
```
name, slug, description?, domainId,
targetRoles?: {jobFunctionId, relevanceScore(1-5)}[],
status: "draft"|"active"|"archived",
estimatedDuration?(minutes), coverImage?, completionCount?(denormalized),
lastRefreshDate?,
version?: number (defaults to 1),               // F-02
previousVersionSnapshot?: string (JSON of prior items array),
createdBy, createdAt, updatedAt
```

### 4.20 `learningPathItems`
`pathId, articleId, order, notes?, estimatedTime?(minutes override)`. Indexes: `by_path`, `by_article`.

### 4.21 `userLearningPathProgress`
Indexes: `by_user`, `by_path`, `by_user_and_path`, `by_user_and_item`.
```
userId, pathId, itemId,
status: "not_started"|"in_progress"|"completed",
startedAt?, completedAt?,
autoCompleted?: boolean,         // F-03: synced from prior reading history
completedOnVersion?: number      // F-02: version the user completed on
```

### 4.22 `assignments`
Indexes: `by_assigned_to`, `by_assigned_by`, `by_status`.
```
assignedBy, assignedTo,
resourceType: "article"|"learningPath", resourceId: string,
dueDate?,
status: "assigned"|"in_progress"|"completed"|"overdue"|"ignored",
completedAt?, notes?,
snoozedUntil?: number,           // F-05
createdAt, updatedAt
```

### 4.23 `resourceTasks` (problem reporting)
Indexes: `by_status`, `by_category`, `by_reported_by`, `by_resource`.
```
type: "problem"|"suggestion"|"stale_content"|"broken_link",
resourceId: Id<articles>, reportedBy, categoryId?: Id<domains>,
description, severity?: "low"|"medium"|"high",
status: "reported"|"in_progress"|"closed",
assignedTo?, resolution?, resolvedAt?, createdAt, updatedAt
```

### 4.24 `subscriptions`
`userId, targetType: "domain"|"learningPath", targetId: string, channels: ("inApp"|"email")[], createdAt`. Indexes: `by_user`, `by_target`.

### 4.25 `feedbackItems`
`userId, category: "bug"|"suggestion"|"question", description, page?(URL path), status: "new"|"reviewed"|"resolved", createdAt`. Indexes: `by_user`, `by_status`.

### 4.26 `fileMetadata`
`fileName, storageKey, mimeType, size, fileType: "audio"|"document"|"image", createdBy, createdAt`. Indexes: `by_created_by`, `by_file_type`.

---

## 5. Authentication & Onboarding

### 5.1 Auth setup
- `convex/auth.ts` — `createAuth(ctx)` configures **better-auth** with `emailAndPassword` (verification disabled), GitHub & Google social providers, and the Convex plugin. `baseURL` from `SITE_URL` (default `http://localhost:3000`).
- `convex/auth.config.ts` — exposes `getAuthConfigProvider()` to Convex.
- `convex/convex.config.ts` — `app.use(betterAuth)` registers the better-auth component.
- `src/lib/auth-client.ts` — `createAuthClient` with `convexClient()` plugin; exports `useSession, signIn, signUp, signOut`.
- `src/lib/auth-server.ts` — `convexBetterAuthReactStart({ convexUrl, convexSiteUrl })`; exports server `handler`, `getToken`, `fetchAuthQuery/Mutation/Action`.
- `src/router.tsx` — builds a `ConvexQueryClient(VITE_CONVEX_URL, { expectAuth: true })`, wires it into a React-Query `QueryClient`, and wraps the TanStack router with `routerWithQueryClient`.

### 5.2 User provisioning
On first authenticated load, a `users` row is created (`getOrCreateUser`/`provisionUser` in `convex/users.ts`): looks up by email; if absent, inserts with `roles: ["employee"]`, `onboardingCompleted: false`, `streakCount: 0`, `emailDigestFrequency: "weekly"`, name = identity name or email prefix. Test accounts (`+clerk_test@` emails) get roles auto-assigned via `internal.seed.autoAssignTestUserRole`.

### 5.3 Route protection & onboarding gate
- Public routes: `/`, `/sign-in`, `/sign-up`, `/dev/*`, `/api/auth/*`. Everything else requires auth.
- `src/app/(app)/layout.tsx` (client): waits for `useConvexAuth().isAuthenticated` **and** the `getCurrentUser` query to resolve before rendering `<AppShell>`. Shows a spinner meanwhile. Redirects to `/sign-in` only if never authenticated this session (a `wasAuthenticated` ref guards against a token-refresh race).
- Onboarding gate: pages check `user.onboardingCompleted`; if `false`, render `<OnboardingFlow>` instead of page content. Wizard progress persists in `sessionStorage` (`clevr-onboarding-state`).

### 5.4 Onboarding wizard (`src/components/onboarding/onboarding-wizard.tsx`)
Five steps, **role-first** order (ONB-03). Progress bar = `((step+1)/5)*100`.

| Step | Title | Collects | Advance condition (`canProceed`) |
|------|-------|----------|----------------------------------|
| 0 | Welcome | — | always |
| 1 | Job Function | single `jobFunctionId` (grid) | `selectedJobFunction !== null` |
| 2 | Domains | 1–5 `interestDomainIds` (multi-select, shows count/5) | `1 ≤ length ≤ 5` |
| 3 | Difficulty | one of beginner/intermediate/expert (with generic descriptions) | `selectedDifficulty !== null` |
| 4 | Notifications | `emailDigestFrequency` daily/weekly/none (default **weekly**) | always |

On finish → `completeOnboarding({ interestDomainIds, jobFunctionIds: [jobFn], preferredDifficulty, emailDigestFrequency })`, which patches `onboardingCompleted: true` + the fields.

Supporting onboarding components: `onboarding-flow.tsx` (orchestrator), `feed-preview.tsx`, `completion-celebration.tsx`, `first-session-nudge.tsx`, `step-dots.tsx`.

---

## 6. Feature Modules — Functional Requirements & Business Logic

### 6.1 Content Management & Article Workflow

**Article statuses & valid transitions** (`VALID_STATUS_TRANSITIONS` in `src/lib/constants.ts`):
```
draft      → published | scheduled
scheduled  → published | draft        (cron also publishes when scheduledFor ≤ now)
published  → pushed | archived | deprecated   (cron also deprecates when expiryDate ≤ now)
pushed     → published | archived     (only ONE pushed per domain; setting a new pushed unsets the previous)
deprecated → published | archived
archived   → published
```
- **Curator scoping:** contentCreators may only create/edit articles in their `curatorDomainIds` (admins unrestricted).
- **URL auto-fill:** `convex/articleActions.ts` (`"use node"`, `fetchUrlMetadata`) + Next-style API route `src/app/api/fetch-metadata/route.ts` (cheerio) extract OG/meta tags (title, description, image) to pre-fill the article form. Also `api/fetch-images` and `api/image-proxy` routes for cover-image selection.
- **Template types** drive content-type-aware labels (see §6.13).
- Backend: `convex/articles.ts` — `list, getById, search, getByDomain, getPushedByDomain, getNeedsAttention, create, update, updateStatus, remove, duplicate`. Denormalized counters (`viewCount`, `likeCount`, `avgRating`, `ratingCount`, `shareCount`) maintained on write.
- UI: `src/components/articles/` — `article-form.tsx`, `article-detail.tsx`, `article-card.tsx`, `difficulty-badge.tsx`, `template-badge.tsx`, `image-picker.tsx`.

### 6.2 Engagement Tracking (`convex/interactions.ts`)

**Engagement level** — `calculateEngagementLevel(interaction)` evaluated in order:
```
not clicked                          → "none"
clicked AND liked AND rating > 0     → "full"
clicked AND (liked OR reactions>0)   → "partial"
clicked only                         → "clicked"
```
(`rating` counts only if `> 0`; `reactions` counts if array length `> 0`.)

**Reading-time credit** — `calculateReadingTimeCredit(level, estimatedReadTime)`:
```
clicked → estimatedReadTime × 0.10
partial → estimatedReadTime × 0.50
full    → estimatedReadTime × 1.00
none/other → 0
```
(Constants mirror `ENGAGEMENT_LEVELS` in `constants.ts`: none 0, clicked 0.1, partial 0.5, full 1.0, champion 1.0.)

**Mutations** (all upsert the (user, article) interaction row, recompute `engagementLevel` + `readingTimeCredit`, then schedule badge-check + streak-update):
- `recordClick` — sets `clicked:true`, `clickedAt`; increments article `viewCount` once per user.
- `toggleLike` — auto-creates a click if none; flips `liked`; adjusts `likeCount` by ±1; if new level is `full`, auto-completes referencing learning-path items (LP-04).
- `setRating` — validates 1–5; auto-click; recomputes `avgRating`:
  - existing rating: `(oldAvg*count − oldRating + newRating) / count`
  - first rating: `(oldAvg*count + newRating) / (count + 1)`, `ratingCount++`
  - if level becomes `full`, LP-04 auto-complete.
- `toggleReaction(reaction)` — auto-click; toggles the string in `reactions[]`. Six reactions (`REACTION_CHIPS`): `helpful, mustRead, practical, mindBlown, tooBasic, tooAdvanced`.
- `recordShare` — auto-click; sets `shared:true`; increments `shareCount` once per user.
- `toggleMarkAsRead` — auto-click; toggles `markedAsRead` (independent of engagement level).
- `setTextFeedback` — requires existing interaction; stores curator-visible `textFeedback`.
- `rateAndCompleteLearningPathItem(articleId, itemId, rating, liked, textFeedback?)` — atomic: upsert interaction (rating+like+feedback, recompute counters) → mark the LP item `completed` with `completedOnVersion = path.version` → if all unique items completed, `completionCount++` → schedule gamification.
- `autoCompleteLearningPathSteps` (internal helper, LP-04) — on reaching `full` engagement, marks `completed` every started learning-path item referencing the article and cascades path completion.
- Queries: `getForArticle, getMyInteractions, listMyInteractions, getArticleEngagement, getReactionCounts, getArticleFeedback`.
- UI: `src/components/engagement/` — `traffic-light-ring.tsx` (none/clicked/partial/full indicator), `star-rating.tsx`, `reaction-chips.tsx`, `engagement-activity.tsx`, `bookmark-button.tsx`, `item-completion-dialog.tsx`.

### 6.3 Personalized Feed (`convex/feed.ts` → `getPersonalizedFeed`)

Returns **5 sections**. "User domains" = set of `interestDomainIds`. "Recent" = `createdAt ≥ now−7d` **or** `updatedAt ≥ now−7d`.

1. **Pushed** — articles with `status="pushed"`; if the user has domain prefs, restrict to those domains; `slice(0,3)`.
2. **Continue Reading** — articles where the user's interaction `engagementLevel="clicked"` and article status is `published`/`pushed`; max **5**.
3. **New For You** — recent candidates (restricted to user domains if any), **scored** then top **10**:
   - `+3` if article domain ∈ user domains
   - difficulty match (using per-domain `domainDifficulties` first, else `preferredDifficulty`): `+2` if match, `−2` if mismatch (only when the user has a preference)
   - recency boost on `max(createdAt, updatedAt)`: `+3` if ≤1d, else `+2` if ≤3d, else `+1` (≤7d)
   - `+5` if `status="pushed"`
4. **Popular This Week** — recent articles scored `viewCount + likeCount×2 + shareCount×3`, descending, top **10**.
5. **From Your Team** — articles a teammate (same `teamId`) engaged with at `engagementLevel="full"` (status published/pushed), de-duplicated, max **5**.

`getDomainSummaries` → per domain `{ domainId, name, slug, color, icon, articleCount }` where count = published + pushed.

UI: `src/components/feed/feed-section.tsx` (horizontal-scroll section), `pushed-banner.tsx`.

### 6.4 Gamification (`convex/gamification.ts`)

**Badges (14)** — seeded via `seedBadges`; awarded by `checkAndAwardBadges`. `BADGES` map in `constants.ts`:

| badgeId | Label | Criteria |
|---------|-------|----------|
| `first_open` | First Steps | ≥1 article clicked |
| `first_full` | Engaged Reader | ≥1 full engagement |
| `first_share` | Champion Sharer | ≥1 share |
| `streak_7` | Streak Starter | `streakCount ≥ 7` |
| `streak_30` | Streak Master | `streakCount ≥ 30` |
| `streak_100` | Streak Legend | `streakCount ≥ 100` |
| `all_domains` | Domain Explorer | read ≥1 article in every domain |
| `rate_50` | Feedback Guru | ≥50 articles rated |
| `playlist_starred` | Curator's Pick | a user's playlist validated/starred by a creator |
| `read_100` | Bookworm | ≥100 articles clicked |
| `share_25` | Top Contributor | ≥25 shares |
| `expert_20` | Expert Seeker | ≥20 clicked articles with `difficulty="expert"` |
| `beginner_20` | Quick Learner | ≥20 clicked articles with `difficulty="beginner"` |
| `all_complexity` | Well Rounded | ≥10 articles at each complexity level |

**Streaks** (`updateStreak`): a day "counts" if the user has any interaction with `engagementLevel` `partial`/`full` today.
- `lastStreakDate == today` → no change
- `lastStreakDate == yesterday` → `streakCount++`, set today
- otherwise → reset `streakCount = 1`, set today

`resetStaleStreaks` (daily cron 00:00 UTC): for users with `lastStreakDate < yesterday` and `streakCount > 0`, set `streakCount = 0`.

**Leaderboard** (`getLeaderboard`): params `period` (`week`=7d / `month`=30d / `allTime`), `scope` (`company` / `team` by `teamId`), optional `domainId`, `limit` (default 20).
```
per interaction in period:
  full    → rawScore += 3 (engagementCount++)
  partial → rawScore += 1 (engagementCount++)
  clicked → engagementCount++   (no points)
  shared  → rawScore += 1
multiplier: streakCount ≥ 30 → 1.25; ≥ 7 → 1.10; else 1.0
finalScore = round(rawScore × multiplier × 100) / 100   // 2 dp
```
Sort descending by `finalScore`, return top `limit`.

UI: `src/components/gamification/badge-display.tsx`, `streak-indicator.tsx`.

### 6.5 Collections & Bookmarks

- **Collections** (`convex/collections.ts`): `list, getById, listMine, getMyCollectionsForArticle, create, update, remove, addArticle, removeArticle, validate, promoteToLearningPath`. Visibility `private|public|validated`; a creator can `validate` a collection (sets `validatedBy`). `promoteToLearningPath` converts a collection into a draft learning path. Join via `collectionArticles` with `order`.
- **Bookmarks** (`convex/bookmarks.ts`): article — `toggle, list, isBookmarked, listWithDomains, getMyBookmarkedIds, getUnreadCount, listWithEngagement`; learning-path — `toggleLearningPath, isLearningPathBookmarked, listLearningPathBookmarks, getMyBookmarkedLearningPathIds`. `getUnreadCount` powers the sidebar bookmarks badge (BKM-02).

### 6.6 Share Links (`convex/sharing.ts`)
`generateShareLink(articleId)` → token; `resolveShareLink(token)` (increments `clickCount`, redirects to article); `getShareLinksForArticle`, `getMyShareLinks`. Resolver page `src/app/(app)/shared/[token]/page.tsx`. UI `share-button.tsx` (copy-to-clipboard + toast).

### 6.7 Article Submissions (`convex/submissions.ts`)
Employee submits a URL from Explore → `submit`. Curators: `listPending, listReviewed, approve` (creates an article, links `articleId`), `reject` (with `reviewNote`). Statuses `pending|approved|rejected`. Pages: `/creator/submissions`.

### 6.8 Learning Paths / "101s"

**Status:** `draft → active|archived`, `active → archived`, `archived → active` (`learningPaths.ts updateStatus`).

**Versioning (F-02)** — `handleVersionIncrement`: adding/removing/reordering items on an **active** path increments `version` (from 1) and stores `previousVersionSnapshot` (JSON of `{_id, articleId, order, notes, estimatedTime}[]`). Draft/archived paths just bump `updatedAt`. After a version bump, users who had **fully completed** the path (and aren't the editing curator) get a `learning_path_version_updated` notification.

**Progress (`learningPathProgress.ts`):**
- `markItemStarted` → `in_progress` (unless already completed), set `startedAt`.
- `markItemCompleted` → `completed`, record `completedOnVersion = path.version`; if unique completed items ≥ total items, `completionCount++`.
- `markItemIncomplete` → revert to `not_started`, clear `completedAt`; if path was fully completed before, `completionCount--`.
- `markItemCompletedByArticle` → completes every started path's item referencing an article when read.
- **Auto-complete from history (F-03, `syncProgressFromReadingHistory`)** — on first open, for items with no existing progress and only if the user has started the path: `markedAsRead || engagementLevel="full"` → `completed` (`autoCompleted:true`, `completedOnVersion`); `engagementLevel` `clicked`/`partial` → `in_progress` (`autoCompleted:true`). Cascades completion count.
- `getCompletionStats` → `{ totalCompletions, usersStarted, usersCompleted, avgCompletionRate(%), totalItems }`.
- `getSocialProofForPath` / `getSocialProofForArticle` → completion/read % among users sharing the current user's job function: `{ percentage, roleName, totalInRole, completedInRole|readInRole }`.
- `getUserCompletionInfo` → `{ isFullyCompleted, completedOnVersion, currentVersion, updatedSinceCompletion, latestCompletionAt }` (drives the "Updated since completion" badge + restart prompt).
- `restartPath` → deletes the user's progress for the path (decrements `completionCount` if was fully completed).
- CRUD/query: `list, getById, getByDomain, getBySlug, getCreatorPaths, search, create, update, updateStatus, addItem, removeItem, reorderItems, getActiveDomainCounts`.

Pages: `/101s`, `/101s/[id]`. Terminology in UI: "sources" for items.

### 6.9 Task-Driven Learning / Assignments (`convex/assignments.ts`)

**Status machine:**
```
assigned    → in_progress | completed | ignored
in_progress → completed | assigned | ignored
overdue     → completed | in_progress | ignored
ignored     → assigned
(cron) assigned|in_progress → overdue when dueDate < now
```
**Completion gating** (when marking `completed`):
- article: requires `engagementLevel !== "none"` (else error "You must engage with the article…").
- learningPath: requires all items completed (else "…complete all items… (X/Y done)").

**Side effects:** completing sets `completedAt`, clears `snoozedUntil`, notifies `assignedBy` (`assignment_completed`). Creating notifies `assignedTo` (`assignment_new`). `assignedTo` must be on the manager's team.

**Snooze (F-05):** `snooze(durationMs)` sets `snoozedUntil = now + duration` (active tasks only); `unsnooze` clears it. `checkOverdue` (periodic): sets overdue past `dueDate`, and clears expired `snoozedUntil`.

**Dashboards:** `getCompletionDashboard` → `{ total, completed, overdue, completionRate%, perEmployee:[{name,total,completed}] }`. `getByUser` enriches each assignment with `engagementLevel` (articles) or `lpCompleted` (paths). Browsable pickers: `listAssignableArticles` (published, by domain/title), `listAssignableLearningPaths` (active, by domain/name). Also `getUserLpCompletion`.

Pages: `/my-tasks` (employee queue with snooze/ignore), `/manager/assignments` (assign + track).

### 6.10 Problem Reporting / Resource Tasks (`convex/resourceTasks.ts`)

Employees flag content; curators manage on a Kanban board.
- `report(type, resourceId, description, severity?)` — types `problem|suggestion|stale_content|broken_link`; severity `low|medium|high`; initial `status="reported"`, `categoryId` = article's `domainId`.
- **Status machine:** `reported → in_progress|closed`; `in_progress → closed|reported` (revert clears `assignedTo`). Moving to `in_progress` sets `assignedTo = curator`.
- `addResolution` → `resolution`, `resolvedAt`, `status="closed"`, notifies reporter (`task_resolved`).
- `getHighSeverityFlags` → article IDs with open (`reported`/`in_progress`) `severity="high"` tasks (surfaces warnings in article lists).
- `getStats` → `{ reported, in_progress, closed, resolvedThisMonth }` (`closed` with `resolvedAt ≥ now−30d`); non-admin curators scoped to `curatorDomainIds`.
- Queries: `listByCategory, listByResource, listForReporter`.

Page: `/creator/tasks` (action-based Kanban workflow).

### 6.11 Subscriptions (`convex/subscriptions.ts`)
- `subscribe` (upsert by `(userId, targetType, targetId)`, updates `channels`), `unsubscribe`.
- `getUserSubscriptions` (enriched with target names), `isSubscribed`, `getSubscribersForTarget`.
- `getAvailableTargets` → unsubscribed `{ domains: active only, learningPaths: active only }`.
- Subscribed domains appear in the sidebar "My Categories" section, grouped by text before the first `/` (F-01).

### 6.12 Notifications (`convex/notifications.ts`)
`create` (internal), `listForUser`, `getUnreadCount`, `markAsRead`, `markAllAsRead`, `deleteNotification`. Types include `new_article`, `badge_earned`, `submission_reviewed`, `assignment_new`, `assignment_completed`, `task_resolved`, `learning_path_version_updated`. UI: `notification-bell.tsx` (dropdown with unread count), `notification-list.tsx`.

### 6.13 Content-Type Labels (`src/lib/content-type-labels.ts`)
`getContentTypeLabels(templateType)`:
| Input | ctaLabel | timeLabel | timeSuffix | showPlayOverlay | iconHint |
|-------|----------|-----------|------------|-----------------|----------|
| `video` | Watch Video | Watch time | watch | true | play |
| `podcast` | Listen to Podcast | Listen time | listen | false | headphones |
| all others | Read Article | Read time | read | false | external-link |

Helpers: `isVideoContent`, `isAudioContent`.

### 6.14 Analytics (`convex/analytics.ts`)
Engagement numeric scale used throughout: `none=0, clicked=1, partial=2, full=3`. Periods: `week` (7d) / `month` (30d) / `allTime`; previous-period comparison windows: week `[−14d,−7d]`, month `[−60d,−30d]`.

- **`getCreatorAnalytics`** (own articles): per-article counts + engagement funnel `{clicked, partial, full, shared}` + reaction breakdown; totals (views/likes/shares, mean rating over rated); top 5 by views.
- **`getManagerAnalytics`** (team via `teamId`): team overview `{totalEngagements, avgEngagementLevel(0-3), avgStreak}` + previous-period deltas; per-member `{articlesEngaged, readingTime, streak, topDomain, engagementScore (full×3+partial×1+share×1), engagementLevelBreakdown, prevArticlesEngaged}`; domain breakdown; engagement time-series (daily/weekly/monthly by period); funnel; assignment stats `{total, completed, inProgress, overdue, completionRate%}`.
- **`getTeamMemberDetail`** (single member, team-verified): info, streak, domain breakdown, time-series, recent 10 activities, badges, assignment tallies.
- **`getAdminAnalytics`** (company-wide): overview `{activeUsers, totalArticles, totalEngagements, avgStreak}`; team comparison `{totalEngagements, avgEngagement(0-3), activeMembers, totalMembers}`; domain stats `{articleCount, engagementCount, engagementRate}`; content health `{expiringSoon (expiry within 30d), deprecated, lowEngagement (published & viewCount<5)}`.

UI components: `src/components/analytics/` — `overview-cards`, `delta-indicator`, `domain-bar-chart`, `engagement-funnel`, `engagement-timeline-chart`, `insights-panel`, `team-member-chart`, `team-member-table`, `member-spotlight-dialog`.

### 6.15 In-App Feedback (`convex/feedback.ts`)
`submit(category, description, page?)` (`bug|suggestion|question`), `list`, `updateStatus` (`new|reviewed|resolved`). Persistent floating widget `src/components/layout/feedback-widget.tsx` on every page; admin review at `/admin/feedback`.

### 6.16 File Uploads (MinIO/S3)
`convex/fileActions.ts` (`"use node"`) — `generateUploadUrl` / `generateDownloadUrl` via MinIO presigned URLs. `convex/files.ts` — `storeFileMetadata`, `getMyFiles`, `deleteFile`. Flow: client requests presigned PUT → uploads bytes directly to MinIO → records metadata in Convex. Storage key: `uploads/{fileType}/{userId}/{timestamp}_{fileName}`. MinIO client built from `S3_ENDPOINT/S3_ACCESS_KEY/S3_SECRET_KEY/S3_REGION/S3_BUCKET_NAME`.

### 6.17 Newsletters (`convex/newsletters.ts`)
`generateDraft` (period digest HTML), `approve`, `markSent`. Status `draft|approved|sent`. Admin page `/admin/newsletters`.

### 6.18 Admin Reference Data
`convex/domains.ts` (CRUD + seed), `convex/teams.ts` (CRUD), `convex/jobFunctions.ts` (CRUD + seed), `convex/tags.ts` (CRUD with auto-slug). Seeding: `convex/seed.ts` (`seedAll`, `seedTestUsers`, `autoAssignTestUserRole`), `seedArticles.ts`, `seedData.ts`, `seedNewFeatures.ts` (learning paths/assignments/tasks/subscriptions), `demoSeed.ts`.

---

## 7. Cron Jobs (`convex/crons.ts`, `convex/scheduling.ts`)

| Schedule | Function | Effect |
|----------|----------|--------|
| Daily 00:00 UTC | `gamification.resetStaleStreaks` | `streakCount → 0` for users idle ≥2 days. |
| Hourly :00 | `scheduling.publishScheduledArticles` | `scheduled → published` when `scheduledFor ≤ now`. |
| Daily 01:00 UTC | `scheduling.checkExpiredArticles` | `published → deprecated` when `expiryDate ≤ now`. |

(`assignments.checkOverdue` is also intended to run periodically to flip past-due assignments to `overdue` and clear expired snoozes.)

---

## 8. Backend Function Inventory (`convex/`)

| File | Responsibility |
|------|----------------|
| `schema.ts` | 25-table schema (§4). |
| `auth.ts`, `auth.config.ts`, `authHelpers.ts` | better-auth setup + guards/errors (§3, §5). |
| `convex.config.ts` | Registers better-auth component. |
| `http.ts` | HTTP routes (auth callbacks etc.). |
| `users.ts` | User CRUD, provisioning, onboarding, profile, role/curator/team assignment, `migrateUserRoles`. |
| `articles.ts` / `articleActions.ts` | Article CRUD + status workflow / URL metadata fetch (`"use node"`). |
| `interactions.ts` | Engagement tracking + LP completion (§6.2). |
| `feed.ts` | Personalized feed (§6.3). |
| `gamification.ts` | Badges, streaks, leaderboard (§6.4). |
| `analytics.ts` | Creator/manager/admin analytics (§6.14). |
| `bookmarks.ts`, `collections.ts` | Bookmarks (article + LP), collections/playlists. |
| `submissions.ts` | Article submission + review. |
| `learningPaths.ts`, `learningPathProgress.ts` | Learning paths + progress/versioning (§6.8). |
| `assignments.ts` | Manager assignments (§6.9). |
| `resourceTasks.ts` | Problem reporting (§6.10). |
| `subscriptions.ts` | Subscriptions (§6.11). |
| `notifications.ts` | In-app notifications. |
| `sharing.ts` | Share links. |
| `feedback.ts` | In-app feedback. |
| `newsletters.ts` | Newsletter digests. |
| `domains.ts`, `teams.ts`, `jobFunctions.ts`, `tags.ts` | Reference data CRUD/seed. |
| `files.ts` / `fileActions.ts` | File metadata / MinIO presigned URLs (`"use node"`). |
| `scheduling.ts`, `crons.ts` | Cron targets + registration. |
| `seed*.ts`, `demoSeed.ts` | Data seeding. |
| `functions.ts`, `util.ts` | Shared helpers/utilities. |

---

## 9. Frontend Routes & Components

### 9.1 Routes (under `src/app/`)
**Public:** `/` (landing → redirects to `/dashboard` if signed in), `/sign-in`, `/sign-up`, `/dev/login` (dev role-switch).
**API routes:** `/api/fetch-metadata`, `/api/fetch-images`, `/api/image-proxy`, `/api/auth/*`.

**Protected `(app)` group** (wrapped by `app-shell`: sidebar + topbar + content + feedback widget):
| Route | Purpose |
|-------|---------|
| `/dashboard` | Personalized 5-section feed (home); shows onboarding if incomplete. |
| `/explore` | Browse/search all articles with domain/difficulty/template filters; submit suggestions. |
| `/domains/[slug]` | Domain-specific article listing. |
| `/articles/[id]` | Article detail + engagement actions. |
| `/101s`, `/101s/[id]` | Learning paths list & detail w/ progress. |
| `/my-tasks` | Employee assignment queue (snooze/ignore/complete). |
| `/bookmarks` | Saved articles (read/unread tabs). |
| `/collections` | User playlists w/ visibility control. |
| `/history` | Engagement history timeline. |
| `/leaderboard` | Rankings (period/scope/domain filters). |
| `/docs` | In-app help/documentation. |
| `/profile` | Preferences, per-domain difficulty, reading stats, badges. |
| `/shared/[token]` | Share-link resolver → redirect. |
| `/creator`, `/creator/tasks`, `/creator/submissions`, `/creator/analytics` | Creator dashboard, task Kanban, submission review, performance. |
| `/manager/analytics`, `/manager/assignments` | Team analytics & assignment dashboard. |
| `/admin`, `/admin/users`, `/admin/domains`, `/admin/teams`, `/admin/job-functions`, `/admin/newsletters`, `/admin/analytics`, `/admin/feedback` | Admin tools. |

### 9.2 Sidebar navigation (`NAV_ITEMS` in `constants.ts`)
- **All:** Home `/dashboard`, Explore `/explore`, Learning Paths `/101s`, My Tasks `/my-tasks`, Bookmarks `/bookmarks` (+unread badge), Collections `/collections`, History `/history`, Leaderboard `/leaderboard`, Docs `/docs`, Profile `/profile`.
- **Creator** section: Creator Dashboard `/creator`, Tasks `/creator/tasks`.
- **Manager** section: Team Analytics `/manager/analytics`, Assignments `/manager/assignments`.
- **Admin** section: Admin Panel `/admin`.
- **My Categories**: subscribed domains, grouped by text before first `/` (collapsible groups; top-level shown directly).

### 9.3 Shared components (`src/components/`)
`providers.tsx` (Convex+ReactQuery+auth), `layout/{app-shell, sidebar, topbar, feedback-widget}`, plus the per-module component folders listed in §6 (`articles/`, `engagement/`, `feed/`, `gamification/`, `onboarding/`, `notifications/`, `sharing/`, `analytics/`, `collections/`, `ui/` shadcn primitives).

### 9.4 Brand tokens (`src/lib/constants.ts`)
Palette `CLEVR_COLORS` (darkNavy `#203B4C`, deepTeal `#163D50`, tealBlue `#94B8BF`, coralPink `#EE8D8F`, warmTan `#B9AC8D`, slateBlue `#5D7582`, …). Difficulty colors: beginner `#2DA85F`, intermediate `#E8943A`, expert `#D94545`. Default seed data: 9 `DEFAULT_DOMAINS`, 11 `DEFAULT_JOB_FUNCTIONS`. 7 active `TEMPLATES`, 6 `REACTION_CHIPS`.

---

## 10. Environment Variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `VITE_CONVEX_URL` | client (`.env`) | Convex deployment URL (client). |
| `VITE_CONVEX_SITE_URL` | client | Convex site URL for better-auth. |
| `CONVEX_DEPLOYMENT` | `.env.local` | Set by `convex dev`. |
| `SITE_URL` | Convex env | better-auth `baseURL` (default `http://localhost:3000`). |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | Convex env | GitHub OAuth. |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Convex env | Google OAuth. |
| `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET_NAME` | Convex env | MinIO/S3 uploads. |

---

## 11. Build & Run

```bash
bun install                 # install deps (npm/pnpm also fine)
cp .env.example .env.local   # fill VITE_CONVEX_URL etc.
bunx convex dev              # start Convex backend (pushes schema/functions on save)
bun dev                      # vite dev server (frontend)
# production:
bun run build                # vite build
bun run start                # node server-node.mjs
# checks:
bunx tsc --noEmit            # type-check (tsconfig strict)
bun run lint                 # eslint src/
```
After setup, seed via the `/admin` page ("Seed Articles", "Seed New Features"). Dev login at `/dev/login` for test accounts (employee/creator/manager/admin). Roles auto-assign on first sign-in for `+clerk_test@` emails.

---

## 12. Cross-Cutting Rules Summary (quick reference for rebuild)

- **Engagement ladder:** none < clicked < partial < full; credit 0/10%/50%/100% of `estimatedReadTime`.
- **Only one `pushed` article per domain** at a time.
- **Leaderboard:** full +3, partial +1, share +1; ×1.10 at 7-day streak, ×1.25 at 30-day.
- **Streak:** advances on a partial/full day; +1 if yesterday counted, reset to 1 otherwise; cron zeroes idle-≥2-day users.
- **Learning-path versioning:** structural edits to *active* paths bump `version` + snapshot; completers tracked by `completedOnVersion`; "updated since completion" surfaced.
- **Auto-complete LP items** from reading history and on reaching `full` engagement — but only for paths the user has started.
- **Assignment completion gating:** article needs ≥clicked engagement; learning path needs all items completed.
- **Curator scoping:** contentCreators act only within `curatorDomainIds` (admins unrestricted).
- **Analytics engagement scale:** none 0 / clicked 1 / partial 2 / full 3.
- Always run the relevant **Convex skill** before writing Convex code; keep Node-only packages in `"use node"` action files; add new table fields as `v.optional`.
```
