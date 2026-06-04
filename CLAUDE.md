# CLEVR Knowledge Hub

## IMPORTANT: Working with Convex

Convex is the core of this application - the database, backend runtime, and real-time sync layer. **Before writing or modifying any Convex code, you MUST invoke the appropriate Convex skill** to get the correct patterns.

### Required: Use Convex Skills

This project has a comprehensive set of Convex skills. **Always invoke the relevant skill BEFORE writing Convex code.** The main `/convex` skill acts as a router — use it if you're unsure which specific skill to use, and it will guide you to the right one.

**Skill routing by task:**

| Task | Skill to invoke |
|------|----------------|
| Writing queries, mutations, actions | `/convex-functions` |
| Adding/modifying schema, indexes, validators | `/convex-schema-validator` |
| Real-time subscriptions, optimistic updates, pagination | `/convex-realtime` |
| File uploads, serving, storage | `/convex-file-storage` |
| HTTP endpoints, webhooks, CORS | `/convex-http-actions` |
| AI agents, threads, tool integration | `/convex-agents` |
| Scheduled/background tasks | `/convex-cron-jobs` |
| Schema evolution, backfills, migrations | `/convex-migrations` |
| Creating reusable Convex components | `/convex-component-authoring` |
| Quick security checklist | `/convex-security-check` |
| Deep security review | `/convex-security-audit` |
| Production patterns, error handling, organization | `/convex-best-practices` |
| General / unsure which skill | `/convex` (routes to the right one) |

**Other skills:**

| Task | Skill to invoke |
|------|----------------|
| Browser testing, form filling, screenshots, web interaction | `/agent-browser` |
| Building polished UI components and pages | `/frontend-design` |
| Preventing scope creep during development | `/avoid-feature-creep` |

Use `/agent-browser` whenever you need to visually verify the app in a browser, test a flow end-to-end, fill out forms, take screenshots, or extract data from a web page.

**Fallback:** If skills don't cover an edge case, use `mcp__zread__search_doc(repo_name="get-convex/convex-backend", query="...")` to search the Convex source repo directly.

### Convex Runtime Rules

| Rule | Detail |
|------|--------|
| **Queries** are reactive | They re-run automatically when underlying data changes. No side effects allowed. |
| **Mutations** are transactional | They read/write the database atomically. No `fetch()` or external calls. |
| **Actions** are for side effects | They call external APIs, but can't directly read/write the DB. Use `ctx.runQuery()`/`ctx.runMutation()`. |
| **`"use node"` files** | ONLY contain actions. Cannot export queries/mutations. Required for Node.js packages (minio). |
| **Default runtime files** | Contain queries/mutations/actions. No Node.js built-ins (fs, crypto, stream). |
| **Split pattern** | `files.ts` (queries/mutations) + `fileActions.ts` (actions with `"use node"`). |
| **Action → Action is an anti-pattern** | Avoid `ctx.runAction()` inside actions. Inline the logic or use `ctx.scheduler.runAfter()` from a mutation. |
| **Scheduling** | Use `ctx.scheduler.runAfter(0, ...)` from mutations to trigger async work server-side (reliable, survives client disconnect). |

### Convex Gotchas

- Schema changes require `bunx convex dev` to be running (auto-pushes on save)
- Adding required fields to existing tables will fail if data exists - use `v.optional()` for new fields
- TypeScript: `tsconfig` has `strict: true` - annotate `.map()` callbacks on Convex query results
- Type-check with `bunx tsc --noEmit`
- To clear existing data for schema migration: `bunx convex import --replace-all -y empty-snapshot.zip`

---

## Project Overview

**CLEVR Knowledge Hub** — A content management, engagement tracking, and gamification platform for internal knowledge sharing. Built with **Convex** (backend) + **Next.js 14** (frontend) + **Clerk** (auth) + **Tailwind CSS** + **shadcn/ui**.

### Core Capabilities

1. **Auth & Onboarding** — Clerk integration, auto-provisioned user records, 5-step onboarding wizard (role-first flow)
2. **Content Management** — Articles with status workflows (draft→scheduled→published→pushed→archived→deprecated), domain categorization, difficulty levels, template types (tutorial, quickTip, article, podcast, toolReview, video, newsletter), URL auto-fill via OG/meta tag extraction, content-type-aware labels (Watch Video, Listen to Podcast, Read Article)
3. **Personalized Feed** — Pushed content, continue reading, recommended, trending, team reading activity, with image headers and gradient fallbacks; strict domain preference and difficulty filtering
4. **Engagement Tracking** — Clicks, likes, 5-star ratings, emoji reactions, shares, reading time credits, engagement levels (none→clicked→partial→full), explicit mark-as-read
5. **Gamification** — Streaks, 12 achievement badges with progress tracking, leaderboards with scoring + streak multipliers
6. **Collections & Bookmarks** — User-created playlists with visibility (private/public/validated), bookmark filters (read/unread), collection-to-learning-path promotion
7. **Share Links** — Copy-to-clipboard share with toast confirmation
8. **Article Submissions** — Users submit/suggest articles from Explore; content creator review workflow
9. **Analytics** — Creator, manager (team-scoped), and admin (company-wide) analytics dashboards; history with monthly/yearly stats
10. **Admin Tools** — User role management, domain/team/job function CRUD, data seeding, newsletter digest generation, feedback review
11. **File Uploads** — MinIO/S3 presigned URL uploads with progress tracking
12. **Learning Paths (101s)** — Structured learning paths with progress tracking, versioning (auto-increment on active path changes), auto-complete from prior reading history, curator management, completion stats, social proof counters, assigned section with due dates, bookmark support, step undo, restart path capability, "sources" terminology
13. **Task-Driven Learning** — Managers assign resources/101s to team members with due dates, completion tracking gated on actual engagement, mark-as-read visibility, snooze/unsnooze, ignore capability, browsable assignment picker
14. **Problem Reporting** — Employees flag content as outdated/incorrect/broken; curators manage tasks via Kanban board with action-based workflow, revert-to-reported transition, high-severity flag detection for article lists
15. **Subscriptions** — Subscribe to domains and learning paths; followed categories appear in sidebar navigation grouped by slash separator
16. **In-App Feedback** — Persistent feedback widget across all pages; admin review dashboard
17. **Per-Domain Difficulty** — Users set different difficulty preferences per domain for tailored recommendations

## Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Backend / DB | Convex | Real-time, reactive, transactional |
| Frontend | Next.js 14 (App Router) | `"use client"` pages, `(app)` route group |
| Auth | Clerk | JWT-based, synced to Convex `users` table |
| UI Components | shadcn/ui + Tailwind CSS | |
| Object Storage | MinIO / S3-compatible | Presigned URLs for upload/download |

---

## Schema (25 tables)

```
users                    - clerkId, name, email, avatarUrl, roles[], teamId?, jobFunctionIds?, interestDomainIds?,
                           curatorDomainIds?, preferredDifficulty?, domainDifficulties?[{domainId, difficulty}],
                           onboardingCompleted, streakCount, lastStreakDate, emailDigestFrequency, createdAt, updatedAt
                           indexes: by_clerk_id, by_email, by_team

articles                 - title, url, description?, curatorNote?, domainId, difficulty, templateType(tutorial|quickTip|deepDive|toolReview|externalLink|video|blog|newsletter|article|podcast), isInternal?,
                           targetRoles?[{jobFunctionId, relevanceScore(1-5)}], coverImage?, estimatedReadTime,
                           status, scheduledFor?, expiryDate?, createdBy, submittedBy?,
                           viewCount, likeCount, avgRating?, ratingCount, shareCount, createdAt, updatedAt
                           indexes: by_domain, by_status, by_created_by, by_domain_and_status
                           searchIndex: search_articles (title; filterFields: domainId, status, difficulty)

articleTags              - articleId, tagId
                           indexes: by_article, by_tag

userArticleInteractions  - userId, articleId, clicked?, clickedAt?, liked?, rating?(1-5), reactions?[], shared?,
                           engagementLevel(none|clicked|partial|full), readingTimeCredit?, textFeedback?, markedAsRead?,
                           createdAt, updatedAt
                           indexes: by_user, by_article, by_user_and_article, by_user_and_engagement

domains                  - name, slug, icon?, color?, description?, isActive?, createdAt
                           indexes: by_slug

tags                     - name, slug, createdBy?, createdAt
                           indexes: by_slug, by_name

teams                    - name, managerIds[], createdAt
                           indexes: by_name

jobFunctions             - name, createdAt
                           indexes: by_name

collections              - name, description?, createdBy, visibility(private|public|validated), validatedBy?, createdAt, updatedAt
                           indexes: by_created_by, by_visibility

collectionArticles       - collectionId, articleId, order, addedAt
                           indexes: by_collection, by_article

bookmarks                - userId, articleId, createdAt
                           indexes: by_user, by_user_and_article

articleSubmissions       - url, note?, suggestedDomainId?, submittedBy, status(pending|approved|rejected),
                           reviewedBy?, reviewNote?, articleId?, createdAt, updatedAt
                           indexes: by_status, by_submitted_by

shareLinks               - articleId, sharedBy, token, clickCount?, createdAt
                           indexes: by_token, by_article, by_shared_by

notifications            - userId, type, title, message?, linkTo?, relatedId?, isRead, createdAt
                           indexes: by_user, by_user_and_read

badges                   - badgeId, label, description, icon, criteria?, createdAt
                           indexes: by_badge_id

userBadges               - userId, badgeId, earnedAt
                           indexes: by_user, by_user_and_badge

newsletterDigests        - periodStart, periodEnd, subject, htmlContent, status(draft|approved|sent),
                           sentAt?, createdBy?, createdAt
                           indexes: by_status

fileMetadata             - fileName, storageKey, mimeType, size, fileType(audio|document|image), createdBy, createdAt
                           indexes: by_created_by, by_file_type

learningPaths            - name, slug, description, domainId, targetRoles?[], status(draft|active|archived),
                           estimatedDuration?, coverImage?, completionCount?, lastRefreshDate?,
                           version?(number, defaults to 1), previousVersionSnapshot?(JSON string of previous items),
                           createdBy, createdAt, updatedAt
                           indexes: by_domain, by_status, by_slug, by_created_by

learningPathItems        - pathId, articleId, order, notes?, estimatedTime?
                           indexes: by_path, by_article

userLearningPathProgress - userId, pathId, itemId, status(not_started|in_progress|completed), startedAt?, completedAt?,
                           autoCompleted?(boolean, true if synced from prior reading), completedOnVersion?(number)
                           indexes: by_user, by_path, by_user_and_path, by_user_and_item

assignments              - assignedBy, assignedTo, resourceType(article|learningPath), resourceId, dueDate?,
                           status(assigned|in_progress|completed|overdue|ignored), completedAt?, notes?,
                           snoozedUntil?(timestamp when snooze expires), createdAt, updatedAt
                           indexes: by_assigned_to, by_assigned_by, by_status

resourceTasks            - type(problem|suggestion|stale_content|broken_link), resourceId, reportedBy, categoryId?,
                           description, severity?(low|medium|high), status(reported|in_progress|closed),
                           assignedTo?, resolution?, resolvedAt?, createdAt, updatedAt
                           indexes: by_status, by_category, by_reported_by, by_resource

subscriptions            - userId, targetType(domain|learningPath), targetId, channels[](inApp|email), createdAt
                           indexes: by_user, by_target

feedbackItems            - userId, category(bug|suggestion|question), description, page?, status(new|reviewed|resolved),
                           createdAt
                           indexes: by_user, by_status

learningPathBookmarks    - userId, learningPathId, createdAt
                           indexes: by_user, by_user_and_path
```

---

## Architecture

```
convex/                      # Backend (runs on Convex)
  schema.ts                  # 25-table schema
  auth.ts                    # Auth guards: getCurrentUser, requireAuth, requireAdmin,
                             #   requireContentCreator, requireManager, hasRole, isAdmin
  auth.config.ts             # Clerk provider configuration
  users.ts                   # User CRUD: getCurrentUser, getAllUsers, getOrCreateUser, updateProfile, completeOnboarding, updateUserRoles, assignCuratorDomains, assignUserToTeam, getCuratorsForDomain
  articles.ts                # Article CRUD with status transitions: list, getById, search, getByDomain, getPushedByDomain, getNeedsAttention, create, update, updateStatus, remove, duplicate
  articleActions.ts           # "use node" - URL metadata fetching: fetchUrlMetadata (OG/meta tag extraction for article auto-fill)
  interactions.ts            # Engagement tracking: getForArticle, getMyInteractions, listMyInteractions, getArticleEngagement, getReactionCounts, getArticleFeedback, recordClick, toggleLike, setRating, toggleReaction, recordShare, setTextFeedback, toggleMarkAsRead, rateAndCompleteLearningPathItem
  bookmarks.ts               # Bookmark toggle, list, isBookmarked, listWithDomains, getMyBookmarkedIds, getUnreadCount, listWithEngagement + LP bookmarks: toggleLearningPath, isLearningPathBookmarked, listLearningPathBookmarks, getMyBookmarkedLearningPathIds
  collections.ts             # Collection CRUD: list, getById, listMine, getMyCollectionsForArticle, create, update, remove, addArticle, removeArticle, validate, promoteToLearningPath
  submissions.ts             # Article submission + review: submit, listPending, listMy, listReviewed, approve, reject
  tags.ts                    # Tag CRUD with auto-slug
  domains.ts                 # Domain CRUD + seed
  teams.ts                   # Team CRUD
  jobFunctions.ts            # Job function CRUD + seed
  gamification.ts            # Badges, streaks, leaderboard: seedBadges, getUserBadges, getBadgeProgress, checkAndAwardBadges, updateStreak, resetStaleStreaks, getLeaderboard
  notifications.ts           # Notification CRUD: create (internal), listForUser, getUnreadCount, markAsRead, markAllAsRead, deleteNotification
  feed.ts                    # Personalized feed: getPersonalizedFeed, getDomainSummaries
  analytics.ts               # Analytics: getCreatorAnalytics, getManagerAnalytics, getTeamMemberDetail, getAdminAnalytics
  sharing.ts                 # Share links: generateShareLink, resolveShareLink, getShareLinksForArticle, getMyShareLinks
  newsletters.ts             # Newsletter digest: generateDraft, approve, markSent
  scheduling.ts              # Cron targets: publishScheduledArticles, checkExpiredArticles
  crons.ts                   # Daily cron: resetStaleStreaks at 00:00 UTC
  seed.ts                    # Data seeding: seedAll (domains + jobFunctions), seedTestUsers, autoAssignTestUserRole (internal)
  files.ts                   # File metadata CRUD
  fileActions.ts             # "use node" - MinIO presigned URL generation
  learningPaths.ts           # Learning path CRUD: list, getById, getByDomain, getBySlug, getCreatorPaths, search, create, update, updateStatus, addItem, removeItem, reorderItems, getActiveDomainCounts
  learningPathProgress.ts    # Progress tracking: getProgress, getUserPathSummary, markItemStarted, markItemCompleted, markItemIncomplete, getCompletionStats, getSocialProofForPath, getSocialProofForArticle, markItemCompletedByArticle, syncProgressFromReadingHistory, getUserCompletionInfo, restartPath
  assignments.ts             # Manager assignments: create, list, getByUser, updateStatus, getCompletionDashboard, checkOverdue, snooze, unsnooze, getUserLpCompletion, listAssignableArticles, listAssignableLearningPaths
  resourceTasks.ts           # Problem reporting: report, listByCategory, listByResource, listForReporter, updateStatus, addResolution, getStats, getHighSeverityFlags
  subscriptions.ts           # Subscription management: subscribe, unsubscribe, getUserSubscriptions, isSubscribed, getSubscribersForTarget, getAvailableTargets
  feedback.ts                # In-app feedback: submit, list, updateStatus
  seedNewFeatures.ts         # Seed data for learning paths, assignments, tasks, subscriptions: seedNewFeatures
  util.ts                    # Error classes + utilities

src/app/                     # Frontend (Next.js App Router)
  page.tsx                   # Landing page (redirects to /dashboard if signed in)
  layout.tsx                 # Root layout: ClerkProvider → ConvexClientProvider → Toaster
  middleware.ts              # Clerk auth: protects all routes except /, /sign-in, /sign-up
  api/fetch-metadata/        # Next.js API route for OG/meta tag scraping (uses cheerio, POST endpoint)
  sign-in/, sign-up/         # Clerk auth pages (catch-all routes)
  (app)/                     # Protected route group
    layout.tsx               # Auto-provisions user (getOrCreateUser), gates on onboarding
    dashboard/               # Personalized feed with 5 sections
    explore/                 # Article browsing with domain/difficulty/template filters
    domains/[slug]/          # Domain-specific article listing
    articles/[id]/           # Full article detail page
    profile/                 # User preferences, reading stats, badges
    bookmarks/               # Saved articles
    collections/             # User playlists with visibility control
    leaderboard/             # Gamification rankings with period/scope/domain filters
    shared/[token]/          # Share link resolver → redirect to article
    creator/                 # Content creator dashboard: article management + creation
    creator/submissions/     # Article submission review queue
    creator/analytics/       # Creator performance analytics
    manager/analytics/       # Team analytics (manager role)
    admin/                   # Admin dashboard: summary cards + seed data
    admin/users/             # User role + team assignment
    admin/domains/           # Domain CRUD
    admin/teams/             # Team CRUD
    admin/job-functions/     # Job function CRUD
    admin/newsletters/       # Newsletter digest management
    admin/analytics/         # Company-wide analytics
    admin/feedback/          # In-app feedback review (admin)
    101s/                    # Browse learning paths with domain filters
    101s/[id]/               # Learning path detail with progress tracking
    history/                 # User engagement history timeline
    creator/tasks/           # Curator task/problem management
    manager/assignments/     # Manager assignment dashboard with completion tracking

src/components/              # Shared components
  providers.tsx              # ConvexProviderWithClerk setup
  layout/
    app-shell.tsx            # Main layout: sidebar + topbar + content + feedback widget
    sidebar.tsx              # Role-based navigation (reads user roles) + subscribed categories + unread bookmark badge
    topbar.tsx               # Global search + notification bell + UserButton
    feedback-widget.tsx      # Floating feedback button + dialog (persistent across all pages)
  articles/
    article-card.tsx         # Article card for grids
    article-detail.tsx       # Article detail modal with engagement actions
    article-form.tsx         # Create/edit article form
    difficulty-badge.tsx     # Difficulty level badge
    template-badge.tsx       # Template type badge
  engagement/
    traffic-light-ring.tsx   # Engagement level indicator (none/clicked/partial/full)
    star-rating.tsx          # 5-star rating input
    reaction-chips.tsx       # Emoji reaction buttons (6 types)
    engagement-activity.tsx  # Shows who engaged with article
  feed/
    feed-section.tsx         # Reusable feed section with horizontal scroll
    pushed-banner.tsx        # Pushed content banner
  gamification/
    badge-display.tsx        # Badge grid (earned/unearned)
    streak-indicator.tsx     # Flame icon + streak count
  onboarding/
    onboarding-wizard.tsx    # 5-step wizard: welcome, job function, domains, difficulty, notifications (role asked first)
  notifications/
    notification-bell.tsx    # Bell icon with unread count dropdown
    notification-list.tsx    # Notification list with mark-as-read
  sharing/
    share-button.tsx         # Share link generator
  search/
    global-search.tsx        # Global article search
  ui/                        # shadcn/ui components (button, card, dialog, tabs, select, table, tooltip, etc.)

src/lib/
  content-type-labels.ts     # Utility: getContentTypeLabels(templateType) returns CTA label, time label, play overlay flag, icon hint
                             #   Also: isVideoContent(), isAudioContent() helpers
```

---

## Roles & Permissions

| Role | Access |
|------|--------|
| **employee** | Default role. Browse, read, engage, bookmark, collect, submit articles, leaderboard, learning path progress, report problems |
| **contentCreator** | + Create/edit/publish articles (domain-scoped), manage learning paths, review submissions, validate collections, manage tasks, creator analytics |
| **manager** | + Assign resources/101s to team members, track completion, team analytics dashboard |
| **admin** | + All of the above + user role management, domain/team/job function CRUD, curator domain assignment, seeding, newsletters, admin analytics |

Auth guards in `convex/auth.ts`:
- `requireAuth(ctx)` — any authenticated user
- `requireContentCreator(ctx)` — contentCreator OR admin
- `requireManager(ctx)` — manager OR admin
- `requireAdmin(ctx)` — admin only

---

## Article Status Workflow

```
draft → published | scheduled
scheduled → published | draft         (also: cron publishes when scheduledFor <= now)
published → pushed | archived | deprecated  (also: cron deprecates when expiryDate <= now)
pushed → published | archived         (only 1 pushed per domain; setting new pushed auto-unsets previous)
deprecated → published | archived
archived → published
```

## Engagement Level Calculation

```
none:    no interaction
clicked: only clicked (10% reading time credit)
partial: liked OR has reactions (50% reading time credit)
full:    liked AND rated (100% reading time credit)
```

## Leaderboard Scoring

```
full engagement = +3 points
partial engagement = +1 point
share = +1 point
Streak multiplier: 7+ days = 1.1x, 30+ days = 1.25x
```

## Learning Path Status Workflow

```
draft → active | archived
active → archived
archived → active

Versioning: Adding, removing, or reordering items on an **active** path auto-increments `version`
            and snapshots the previous items array. Users who completed the path on an older version
            see an "Updated since completion" badge and can restart the path.
            In-progress users keep completed status for items that still exist.
            Completed users are notified of the version update.

Auto-complete from reading history: When a user first opens a learning path, syncProgressFromReadingHistory
            checks their article interactions and auto-marks items as completed (markedAsRead or full engagement)
            or in_progress (clicked or partial engagement). These records are flagged with autoCompleted=true.
```

## Assignment Status Workflow

```
assigned → in_progress | completed | ignored
in_progress → completed | assigned | ignored   (revert start supported)
overdue → completed | in_progress | ignored
ignored → assigned

Snooze: any active status (assigned|in_progress|overdue) can be snoozed with a duration.
        Snooze expires automatically via checkOverdue cron. Status unchanged, task re-appears.

Completion gating: articles require at least "clicked" engagement; learning paths require all items completed.

assigned → overdue (via cron when past dueDate)
in_progress → overdue (via cron when past dueDate)
```

## Resource Task Status Workflow

```
reported → in_progress | closed
in_progress → closed | reported       (revert to reported supported, clears assignedTo)
```

---

## MinIO / S3 Object Storage

Files are stored in MinIO (S3-compatible). Convex stores metadata only; the actual bytes live in the bucket.

### How It Works

```
Browser                        Convex                         MinIO
  |                              |                              |
  |-- generateUploadUrl action --|                              |
  |        (presigned PUT URL)   |--- Minio.presignedPutObject -|
  |<----- presigned URL ---------|                              |
  |                              |                              |
  |------------- PUT file directly to MinIO ------------------->|
  |                              |                              |
  |-- storeFileMetadata mut ---->|                              |
  |   (fileName, storageKey,     |                              |
  |    mimeType, size, fileType) |                              |
```

### Key Files
- **`convex/fileActions.ts`** (`"use node"`) — MinIO client, `generateUploadUrl`, `generateDownloadUrl`
- **`convex/files.ts`** (default runtime) — `storeFileMetadata` mutation, `getMyFiles` query, `deleteFile` mutation

### Storage Key Format
```
uploads/{fileType}/{userId}/{timestamp}_{fileName}
```

### MinIO Client Pattern
```typescript
// fileActions.ts uses "use node" because minio requires Node.js
import * as Minio from "minio";

function getMinioClient() {
  const url = new URL(process.env.S3_ENDPOINT!);
  return new Minio.Client({
    endPoint: url.hostname,
    port: url.port ? parseInt(url.port) : url.protocol === "https:" ? 443 : 80,
    useSSL: url.protocol === "https:",
    accessKey: process.env.S3_ACCESS_KEY || "",
    secretKey: process.env.S3_SECRET_KEY || "",
    region: process.env.S3_REGION || "us-east-1",
  });
}
```

---

## Cron Jobs

| Schedule | Function | Description |
|----------|----------|-------------|
| Daily 00:00 UTC | `gamification.resetStaleStreaks` | Resets streakCount to 0 for users whose lastStreakDate < yesterday |
| Hourly :00 | `scheduling.publishScheduledArticles` | Publishes articles whose scheduledFor timestamp has passed |
| Daily 01:00 UTC | `scheduling.checkExpiredArticles` | Deprecates published articles whose expiryDate has passed |

---

## All Environment Variables

| Variable | Where | Required | Description |
|----------|-------|----------|-------------|
| `CONVEX_DEPLOYMENT` | `.env.local` | Yes | Auto-set by `bunx convex dev` |
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local` | Yes | Auto-set by `bunx convex dev` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `.env.local` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | `.env.local` | Yes | Clerk secret key |
| `S3_ENDPOINT` | Convex dashboard | For uploads | MinIO/S3 endpoint URL |
| `S3_REGION` | Convex dashboard | For uploads | S3 region |
| `S3_ACCESS_KEY` | Convex dashboard | For uploads | S3 access key |
| `S3_SECRET_KEY` | Convex dashboard | For uploads | S3 secret key |
| `S3_BUCKET_NAME` | Convex dashboard | For uploads | S3 bucket name |

---

## Quick Start

```bash
# 1. Install dependencies
bun install

# 2. Copy env template and fill in values
cp .env.example .env.local

# 3. Start Convex backend (creates deployment on first run)
bunx convex dev

# 4. In a separate terminal, start Next.js
bun dev
```

After setup, use the **Seed Articles** button on the `/admin` page to populate initial data. Also available: **Seed New Features** button for learning paths, assignments, tasks, and subscriptions.

## Setting Up Clerk

1. Create an account at [clerk.com](https://clerk.com)
2. Create a new application
3. Copy the publishable key and secret key to `.env.local`
4. In Clerk Dashboard > JWT Templates, create a "convex" template:
   - Issuer: your Clerk domain (e.g., `https://your-domain.clerk.accounts.dev`)
5. In the Convex dashboard, add your Clerk issuer domain under Settings > Authentication

## Test Accounts (Development)

Pre-configured test accounts for each role. Created manually in Clerk dashboard with password `ClevrDev#2026!xQ9`.

| Role | Email | Password |
|------|-------|----------|
| Employee | `employee+clerk_test@clevr.dev` | `ClevrDev#2026!xQ9` |
| Content Creator | `creator+clerk_test@clevr.dev` | `ClevrDev#2026!xQ9` |
| Manager | `manager+clerk_test@clevr.dev` | `ClevrDev#2026!xQ9` |
| Admin | `admin+clerk_test@clevr.dev` | `ClevrDev#2026!xQ9` |

**How to use:**
1. Navigate to `/dev/login` (only available in development)
2. Click the card for the role you want
3. Redirects to `/dashboard` on success

Roles are auto-assigned on first sign-in via `internal.seed.autoAssignTestUserRole`. If accounts already exist but have wrong roles, use the "Seed Test Users" button on `/admin` (requires admin).

---

## Adding a New Feature Module

1. **Invoke the right skills first** — Use `/convex-schema-validator` for schema, `/convex-functions` for backend logic, `/convex-best-practices` for patterns
2. **Schema**: Add a new table in `convex/schema.ts` (use `v.optional()` for fields on existing tables)
3. **Backend**: Create `convex/your-feature.ts` with queries/mutations/actions
4. **If Node.js needed**: Create a separate `convex/your-featureActions.ts` with `"use node"` for actions using Node packages
5. **Page**: Create `src/app/(app)/your-feature/page.tsx` (add `"use client"` directive) — use `/frontend-design` for UI quality
6. **Nav**: Add a route entry in `src/components/layout/sidebar.tsx`
7. Run `bunx convex dev` to push schema changes
8. **Type-check**: `bunx tsc --noEmit`
9. **Security**: Run `/convex-security-check` before shipping

---

## Diagrams

Comprehensive Mermaid architecture diagrams are available for AI consumption at:
- `memory/ai/diagrams/schema.md` — ER diagram of all 25 tables
- `memory/ai/diagrams/functions.md` — All Convex functions with table access and permissions
- `memory/ai/diagrams/auth-flow.md` — Full authentication sequence diagrams
- `memory/ai/diagrams/user-journeys.md` — 17 user journey flowcharts
- `memory/ai/diagrams/data-flow.md` — Data flow from client through Convex to real-time subscriptions
