# PRD: CLEVR Platform Feedback Sweep

> **Status: COMPLETE** — All 42 items implemented and merged to main on 2026-03-23.
> TypeScript typecheck: PASS | Next.js build: PASS | Convex typecheck: PASS

## Introduction

This PRD addresses all 42 feedback items collected from the CLEVR Platform Feedback Tracker — spanning bugs, feature requests, UX issues, and open questions reported by employees, content creators, managers, and admins. The goal is a comprehensive quality and feature sweep that stabilizes the platform, closes usability gaps, and delivers the most-requested enhancements.

Implementation is organized in three phases by priority: **Phase 1** (Critical + High), **Phase 2** (Medium), **Phase 3** (Low). Within each phase, items are grouped by functional area so related work can be done together.

**Source:** `clevr-platform-feedback-tracker.xlsx` (42 items: 20 bugs, 17 features, 2 UX issues, 3 questions)

---

## Goals

- Fix all 20 reported bugs, starting with the 1 critical and 8 high-priority items
- Implement all 17 feature requests across the platform
- Resolve 2 UX inconsistencies
- Research and document answers to 3 open questions
- Improve overall platform reliability, consistency, and user trust
- Zero regressions — every fix must pass typecheck and manual verification

---

## Phase Overview

| Phase | Priority | Items | Focus | Status |
|-------|----------|-------|-------|--------|
| **Phase 1** | Critical + High | 15 | Blocking bugs, core feature gaps | COMPLETE |
| **Phase 2** | Medium | 23 | Polish, consistency, creator tools | COMPLETE |
| **Phase 3** | Low | 4 | Minor UX, cosmetic improvements | COMPLETE |

---

## Phase 1: Critical + High Priority (15 items)

### US-001: Fix subscription save button (B-18 — Critical)

**Status: DONE**

**Description:** As an employee, I want to edit my subscriptions in my profile and have the save button work, so that my subscription changes actually persist.

**Context:** The save button on the Profile subscriptions section is unresponsive. Changes are not reflected in the sidebar menu or content filtering. This is the only critical bug.

**Acceptance Criteria:**
- [x] Save button on profile subscriptions section triggers the `subscriptions.subscribe` mutation
- [x] After saving, updated subscriptions are reflected in the sidebar navigation
- [x] After saving, content filtering respects the new subscriptions
- [x] Toast confirmation shown on successful save
- [x] Typecheck passes (`bunx tsc --noEmit`)
- [x] Verify in browser using agent-browser skill

---

### US-002: Fix bookmark medallion reactivity on homepage (B-02 — High)

**Status: DONE**

**Description:** As an employee, I want the bookmark icon to update immediately when I un-bookmark an article on the homepage, so I have accurate visual feedback.

**Context:** When toggling a bookmark off on the homepage, the bookmark medallion/icon does not always update. The underlying data changes but the UI doesn't reflect it.

**Acceptance Criteria:**
- [x] Un-bookmarking an article on the dashboard feed immediately updates the bookmark icon
- [x] No stale bookmark state after toggling — icon always matches `bookmarks.isBookmarked` query result
- [x] Verify the `useQuery` subscription for bookmark state is correctly wired on all feed section article cards
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-003: Fix bookmark medallion reactivity in learning path view (B-03 — High)

**Status: DONE**

**Description:** As an employee, I want the bookmark icon to update immediately when I remove a bookmark inside a learning path detail page.

**Context:** Same reactivity issue as B-02 but within the `/101s/[id]` learning path detail view.

**Acceptance Criteria:**
- [x] Removing a bookmark inside a learning path detail page immediately updates the bookmark icon
- [x] Verify the `useQuery` subscription for `bookmarks.isBookmarked` or `bookmarks.getMyBookmarkedIds` is used in the learning path item list
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-004: Fix article status update on creator dashboard (B-06 — High)

**Status: DONE**

**Description:** As a content creator, I want the status dropdown on the creator dashboard to correctly reflect the new status after I change it, instead of showing empty.

**Context:** When updating an article's status via the dropdown on `/creator`, the dropdown goes blank instead of showing the new status or reverting to "Change status".

**Acceptance Criteria:**
- [x] After calling `articles.updateStatus`, the dropdown shows the new status value
- [x] If using a controlled select component, the value state is updated after the mutation succeeds
- [x] No blank/empty state in the dropdown after status change
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-005: Fix assignment article picker — add browsing (B-09 — High)

**Status: DONE**

**Description:** As a manager/admin, I want to browse articles and learning paths when creating an assignment, not just search by typing.

**Context:** The current assignment creation form only allows text-based filtering. Users cannot browse or scroll through available resources.

**Acceptance Criteria:**
- [x] Assignment creation form includes a searchable dropdown/combobox that also shows a browsable list of articles and learning paths
- [x] List is filterable by domain and resource type (article vs learning path)
- [x] Selecting an item populates the resource field
- [x] Existing text search still works within the picker
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-006: Fix "highlights" showing new articles automatically (B-10 — High)

**Status: DONE**

**Description:** As an employee, I want only explicitly pushed/highlighted articles to appear in the highlights section, not every new article.

**Context:** New articles appear in the "highlights" (pushed content) section on the homepage automatically even though no one selected them as highlights. The pushed content section should only show articles with `status === "pushed"`.

**Acceptance Criteria:**
- [x] The dashboard pushed content section in `feed.getPersonalizedFeed` only returns articles where `status === "pushed"`
- [x] Newly created articles with `status === "draft"` or `status === "published"` do not appear in highlights
- [x] Verify the `getPersonalizedFeed` query's pushed section filter logic
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-007: Fix domain preference filtering (B-13 — High)

**Status: DONE**

**Description:** As an employee, I want the feed and explore pages to respect my domain preferences after I change them in my profile.

**Context:** After changing domain preferences via `users.updateProfile`, articles from non-preferred domains still appear in personalized sections.

**Acceptance Criteria:**
- [x] After saving domain preferences in profile, the "Recommended for You" section only scores/includes articles from selected domains
- [x] The `feed.getPersonalizedFeed` query reads the user's current `interestDomainIds` and filters accordingly
- [x] Changes take effect immediately (Convex reactivity) — no page refresh needed
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-008: Fix difficulty preference filtering (B-14 — High)

**Status: DONE**

**Description:** As an employee, I want the feed to respect my preferred difficulty level after I set it in my profile.

**Context:** After selecting a preferred difficulty, articles of other difficulty levels still appear in personalized feed sections.

**Acceptance Criteria:**
- [x] After saving difficulty preferences, the "Recommended for You" section prioritizes matching difficulty (scoring/filtering)
- [x] If `domainDifficulties` is set for specific domains, those per-domain settings take precedence over the global `preferredDifficulty`
- [x] The `feed.getPersonalizedFeed` query uses both `preferredDifficulty` and `domainDifficulties` in its scoring logic
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-009: Fix learning path status dropdown (B-17 — High)

**Status: DONE**

**Description:** As a content creator, I want the learning path status dropdown to show the selected value after I change it, not go blank.

**Context:** Same issue as B-06 but for learning paths on the creator dashboard. The status dropdown becomes empty after changing status.

**Acceptance Criteria:**
- [x] After calling `learningPaths.updateStatus`, the dropdown reflects the new status
- [x] No blank/empty dropdown state after status change
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-010: Group categories by main category in UI (F-01 — High)

**Status: DONE**

**Description:** As any user, I want categories (domains) grouped by their main category in the sidebar and explore page, so the UI stays organized as categories grow.

**Context:** Domain names use a slash convention (e.g., "Engineering/Frontend", "Engineering/Backend"). The text before the slash is the main category. Currently all domains are listed flat.

**Acceptance Criteria:**
- [x] Sidebar domain list groups domains by the text before the first `/` character
- [x] Each group is collapsible with the main category as the group header
- [x] Domains without a `/` in their name appear as top-level items
- [x] Explore page category filter also uses grouped display
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-011: Implement learning path versioning — MVP (F-02 — High)

**Status: DONE**

**Description:** As any user, I want learning paths to support versioning so that when a curator updates a path, my progress is preserved and I'm notified of changes.

**Context:** This is the most complex feature request. The expected behavior:
1. When a curator changes a learning path (add/remove/reorder items), a new version is created.
2. Users who are in-progress get updated to the new version with their existing progress preserved (items they already completed that still exist in the new version stay completed).
3. Users who already completed the path see an "updated since completion" badge and can optionally restart.

**Acceptance Criteria:**
- [x] Add `version` (number, default 1) and `previousVersionId` (optional, self-reference) fields to `learningPaths` table
- [x] When a curator modifies items (add/remove/reorder) on an active learning path, the system increments the version number and stores a snapshot of the previous item list
- [x] In-progress users' `userLearningPathProgress` records are migrated: completed items that still exist in the new version retain their `completed` status; removed items' progress is dropped; new items start as `not_started`
- [x] Users who had `completed` status on the old version get a notification: "Learning path [name] has been updated with new content"
- [x] Learning path detail page shows "Updated since you completed it" badge for users who completed a previous version
- [x] Learning path detail page shows a "Restart" button for users who completed a previous version
- [x] Learning path cards show version number (e.g., "v3")
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-012: Task management actions for overdue tasks (F-05 — High)

**Status: DONE**

**Description:** As an employee, I want to manage overdue tasks by marking them as ignored, snoozed, or done, so the task indicator stays relevant.

**Context:** Currently overdue tasks pile up with no way to dismiss them. The overdue indicator becomes noise.

**Acceptance Criteria:**
- [x] Add an `ignored` status to the assignment status workflow: `overdue → ignored`
- [x] Add a "snooze" action that sets a new `snoozeDueDate` (3 days / 7 days / custom) and reverts status to `assigned`
- [x] Add schema fields: `snoozedUntil` (optional number) on `assignments` table
- [x] My Tasks page shows action buttons: "Mark Done", "Ignore", "Snooze" on overdue items
- [x] Ignored tasks move to a collapsed "Ignored" section, not mixed with active tasks
- [x] Snoozed tasks reappear when `snoozedUntil` timestamp passes
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-013: Tie task completion to actual content interaction (F-06 — High)

**Status: DONE**

**Description:** As an employee, I should not be able to mark a task as complete without actually engaging with the content. Completion must be tied to real interaction.

**Context:** Currently users can click "Complete" on an assignment without reading the article or completing the learning path. This undermines the purpose of assignments.

**Acceptance Criteria:**
- [x] For article assignments: "Complete" button is disabled until the user has at least a `clicked` engagement level (i.e., `interactions.recordClick` was called for that article)
- [x] For learning path assignments: "Complete" button is disabled until all items in the learning path are marked as completed in `userLearningPathProgress`
- [x] Show a tooltip on the disabled button explaining why: "Read the article first" or "Complete all steps in the learning path"
- [x] The `assignments.updateStatus` mutation validates that the required interaction exists before allowing status change to `completed`
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-014: URL metadata auto-fill for article creation (F-14 — High)

**Status: DONE**

**Description:** As a content creator, I want article fields to auto-populate when I paste a URL, so I don't have to manually fill every field.

**Context:** Use Open Graph and HTML meta tag scraping. No AI/LLM needed — basic OG extraction.

**Acceptance Criteria:**
- [x] Create a new Convex action `articleActions.ts` (`"use node"`) with a `fetchUrlMetadata(url)` action
- [x] The action fetches the URL, extracts: `og:title`, `og:description`, `og:image`, `article:author`, estimated read time (from word count if full text available), and content type hints
- [x] Article creation form: after pasting/entering a URL and blurring the field (or clicking a "Fetch" button), auto-fills: title, description, cover image URL
- [x] Auto-filled fields are editable — they are suggestions, not locked
- [x] Show a loading spinner while fetching metadata
- [x] Graceful fallback if URL is unreachable or has no OG tags — fields stay empty, no error shown
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-015: Showcase curators and contributors per category (F-17 — High)

**Status: DONE**

**Description:** As any user, I want to see who the curators/experts are for each category, so I know who maintains the content and can trust its quality.

**Context:** Curators are already assigned to domains via `users.curatorDomainIds`. This data exists but is not surfaced in the UI.

**Acceptance Criteria:**
- [x] Explore page: each domain/category card shows up to 3 curator avatar images (from `users.getCuratorsForDomain`)
- [x] Hovering an avatar shows the curator's name in a tooltip
- [x] Domain detail page (`/domains/[slug]`) shows a "Curated by" section with full curator names and avatars
- [x] Article detail page shows "Added by [creator name]" using the `createdBy` field
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

## Phase 2: Medium Priority (23 items)

### US-016: Document feedback submission flow (Q-01 — Medium, Research)

**Status: DONE**

**Description:** As a platform admin, I want clear documentation on where feedback goes after submission so I can communicate this to users.

**Acceptance Criteria:**
- [x] Document the feedback flow: user submits via feedback widget → `feedbackItems` table → admin reviews at `/admin/feedback` → admin updates status
- [x] Add a small info tooltip or helper text on the feedback widget: "Your feedback goes to platform admins for review"
- [x] Typecheck passes

---

### US-017: Document email notification behavior (Q-02 — Medium, Research)

**Status: DONE**

**Description:** As a platform admin, I want to understand and document the email digest system — what gets sent, min/max items, and whether users can preview.

**Acceptance Criteria:**
- [x] Document the current newsletter digest flow: admin generates draft → articles in date range are included → admin reviews HTML → approves → marks sent
- [x] Document min/max items: currently no enforced limits — the digest includes all published articles in the selected date range
- [x] Add the documentation to a help section or admin guide
- [x] If email preview doesn't exist: add a "Preview" button to the newsletter management page that opens the HTML in a modal

---

### US-018: Generate video sample data and fix video tagging (Q-03 — Medium, Research + Feature)

**Status: DONE**

**Description:** As any user, I want video content properly tagged and displayed differently from articles, so the UX matches the content type.

**Acceptance Criteria:**
- [x] Add seed data for video-type articles (templateType: "video") in the seed script
- [x] Video content cards show a play icon overlay instead of a read icon
- [x] Video content detail shows "Watch Video" instead of "Read Article" as the CTA button text
- [x] Video-type articles use "Watch time" instead of "Read time" label
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-019: Auto-complete 101 steps from prior reading (F-03 — Medium)

**Status: DONE**

**Description:** As an employee, I want learning path steps to auto-complete if I've already read the article elsewhere, so I don't redo work.

**Context:** If a user has a `markedAsRead === true` or `engagementLevel !== "none"` interaction for an article that appears in a learning path, that step should auto-complete.

**Acceptance Criteria:**
- [x] When a user opens a learning path detail page, the system checks each item's article against `userArticleInteractions` for that user
- [x] Items whose articles have `markedAsRead === true` or `engagementLevel === "full"` are auto-marked as `completed` in `userLearningPathProgress`
- [x] Items whose articles have `engagementLevel === "clicked"` or `"partial"` are auto-marked as `in_progress`
- [x] Auto-completion only happens on first load or when progress doesn't already exist for that item
- [x] A subtle indicator shows "Auto-completed based on prior reading" on auto-completed items
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-020: Show completion percentage when assigning 101s (F-04 — Medium)

**Status: DONE**

**Description:** As a manager, I want to see how much of a learning path an employee has already completed when assigning it, so I avoid redundant assignments.

**Acceptance Criteria:**
- [x] Assignment creation form: after selecting an employee and a learning path, show "X% already completed" using `learningPathProgress.getUserPathSummary` or `getCompletionStats`
- [x] If 100% completed, show a warning: "This user has already completed this learning path"
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-021: Show "Mark as read" in main UI after reading (F-07 — Medium)

**Status: DONE**

**Description:** As an employee, I want "Mark as read" to be prominently visible in the article detail UI after I click "Read Article", not buried in a submenu.

**Acceptance Criteria:**
- [x] After user clicks "Read Article" (which opens the external URL), the article detail modal/page shows a prominent "Mark as read" button in the main action bar
- [x] Button is styled consistently with other primary action buttons (like/rate/share)
- [x] If already marked as read, the button shows "Marked as read" with a checkmark, and clicking toggles it off
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-022: Open content card from collections instead of direct link (F-08 — Medium)

**Status: DONE**

**Description:** As an employee, I want clicking an article in a collection to open the content card (detail modal), not the external link directly, so I can mark it as read and interact.

**Acceptance Criteria:**
- [x] In the collections detail view, clicking an article opens the article detail modal (same as dashboard/explore)
- [x] The article detail modal shows all engagement actions (like, rate, bookmark, mark as read, share)
- [x] Add clear visual distinction between read and unread articles in collection view (e.g., opacity, checkmark badge, or muted styling for read items)
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-023: Show collection owner in UI (F-09 — Medium)

**Status: DONE**

**Description:** As an admin, I want to see who created each public collection, so I can moderate and users know the source.

**Acceptance Criteria:**
- [x] Collection cards in the list view show the creator's name and avatar (using `createdBy` field resolved to user)
- [x] For validated collections, also show the "Validated by [name]" badge
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-024: Add "last updated" date to learning path cards (F-11 — Medium)

**Status: DONE**

**Description:** As any user, I want to see when a learning path was last updated and whether it changed since I completed it.

**Acceptance Criteria:**
- [x] Learning path cards show "Updated [relative date]" using the `updatedAt` field
- [x] For users who completed the path: if `updatedAt > completedAt` of their most recent completion, show an "Updated since completion" badge
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-025: Add all feedback options to 101 completion modal (F-12 — Medium)

**Status: DONE**

**Description:** As an employee, I want the same feedback options in the 101 article completion modal as on the home screen article detail.

**Acceptance Criteria:**
- [x] The modal shown after completing an article in a learning path includes: like, star rating, emoji reactions, text feedback, and share
- [x] These match the options available in the standard article detail view
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-026: Make all article creation fields required (F-15 — Medium)

**Status: DONE**

**Description:** As a content creator, I want all fields to be required when creating an article, with no pre-filled defaults for difficulty and template type, to prevent incorrect submissions.

**Acceptance Criteria:**
- [x] Article creation form: all fields are required (title, url, description, domain, difficulty, templateType, estimatedReadTime)
- [x] Difficulty field has no default selection — shows placeholder "Select difficulty..."
- [x] Template type field has no default selection — shows placeholder "Select type..."
- [x] Form validation prevents submission if any required field is empty
- [x] Existing article edit form can still have pre-filled values (from the article being edited)
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-027: Prevent data loss when navigating away from article creation (F-16 — Medium)

**Status: DONE**

**Description:** As a content creator, I want my in-progress article form to be preserved if I accidentally navigate away from the "Create New" tab.

**Acceptance Criteria:**
- [x] Article creation form state is cached in `localStorage` keyed by user ID
- [x] When returning to the "Create New" tab, form fields are restored from cache
- [x] After successful submission, the cache is cleared
- [x] Alternatively (or additionally): show a browser `beforeunload` confirmation dialog when navigating away with unsaved changes
- [x] A "Clear form" button allows manually discarding the cached draft
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-028: Fix "Read Article" button label for tasks (UX-02 — Medium)

**Status: DONE**

**Description:** As an employee, I want the button label on task-linked content to match the content type, not always say "Read Article".

**Acceptance Criteria:**
- [x] Task detail content button uses dynamic labels: "Read Article" for articles, "Watch Video" for video type, "Start Learning Path" for learning paths
- [x] Button placement is consistent with the rest of the app's content detail views
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-029: Fix share button styling on share link page (B-01 — Medium)

**Status: DONE**

**Description:** As any user, I want the share button on the share link landing page (`/shared/[token]`) to be properly styled.

**Acceptance Criteria:**
- [x] Share button on `/shared/[token]` page matches the styling of share buttons elsewhere in the app
- [x] Button is properly aligned and responsive
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-030: Allow reverting a started task (B-04 — Medium)

**Status: DONE**

**Description:** As an employee, I want to undo "Start" on a task and revert it back to its previous state.

**Acceptance Criteria:**
- [x] Add a "Revert" or "Undo Start" action on tasks with `in_progress` status
- [x] Clicking it calls `assignments.updateStatus(id, "assigned")` to revert to assigned
- [x] The `assignments.updateStatus` mutation allows the transition `in_progress → assigned`
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-031: Fix admin menu scrollbar overflow (B-05 — Medium)

**Status: DONE**

**Description:** As an admin, I want the sidebar menu to scroll as one unit, without the admin section getting a separate scrollbar.

**Acceptance Criteria:**
- [x] Sidebar has a single scroll container for all navigation sections
- [x] No nested scrollbars appear when the admin section is expanded
- [x] Test with all role sections expanded (employee + creator + manager + admin)
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-032: Clarify behavior for high-priority reported content (B-07 — Medium)

**Status: DONE**

**Description:** As an admin, I want a clear policy on whether articles reported with high-priority problems should remain visible on the homepage.

**Acceptance Criteria:**
- [x] Articles with an open `resourceTask` of severity `"high"` show a warning badge/indicator on their card: "Under review"
- [x] Articles are NOT hidden automatically — curators decide whether to archive or unpublish
- [x] The `articles.getNeedsAttention` query (already exists) can be used by curators to find these articles
- [x] Document this behavior in a tooltip on the report form: "High-priority reports flag the article for curator review but do not hide it"
- [x] Typecheck passes

---

### US-033: Allow reverting task status to "Reported" (B-08 — Medium)

**Status: DONE**

**Description:** As an admin/content creator, I want to revert a task from "In Progress" back to "Reported" if I started working on it prematurely.

**Acceptance Criteria:**
- [x] The `resourceTasks.updateStatus` mutation allows the transition `in_progress → reported`
- [x] The task management UI on `/creator/tasks` shows a "Revert to Reported" option for in-progress tasks
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-034: Fix "For You" section not showing updated articles (B-11 — Medium)

**Status: DONE**

**Description:** As an employee, I want recently updated articles to appear in the "For You" / "Recommended" feed section.

**Acceptance Criteria:**
- [x] The `feed.getPersonalizedFeed` "Recommended for You" section considers `updatedAt` in addition to `createdAt` for recency scoring
- [x] An article that was updated within the last 7 days should be eligible for the recommended section even if it was originally created earlier
- [x] Typecheck passes

---

### US-035: Fix bookmark counter showing wrong count (B-12 — Medium)

**Status: DONE**

**Description:** As an employee, I want the bookmarks counter in the sidebar to show the correct number of bookmarks.

**Acceptance Criteria:**
- [x] Sidebar bookmark badge count matches the actual number of bookmarks from `bookmarks.list` or `bookmarks.getUnreadCount`
- [x] Counter updates reactively when bookmarks are added or removed
- [x] Counter shows 0 (or hides the badge) when there are no bookmarks
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-036: Add "mark as unread" and prevent article disappearing (B-15 — Medium)

**Status: DONE**

**Description:** As an employee, I want to mark a read article as "unread" and prevent articles from disappearing after I read them.

**Acceptance Criteria:**
- [x] The `interactions.toggleMarkAsRead` mutation already supports toggling — verify the UI exposes a "Mark as unread" button for articles that are marked as read
- [x] Articles do not disappear from any list after being read (check all feed sections, explore, bookmarks, collections)
- [x] "Continue Reading" section in the feed correctly shows clicked-but-not-fully-engaged articles without removing them from other sections
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-037: Fix per-domain difficulty reset to default (B-19 — Medium)

**Status: DONE**

**Description:** As an employee, I want to reset my per-domain difficulty preference back to the global default.

**Acceptance Criteria:**
- [x] Per-domain difficulty selector in profile includes a "Reset to default" or "Use global setting" option
- [x] Selecting it removes that domain's entry from the `domainDifficulties` array (so the global `preferredDifficulty` applies)
- [x] UI reflects the change immediately
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-038: Add character limits to article creation fields (B-20 — Medium)

**Status: DONE**

**Description:** As a content creator, I want character limits on title and description fields when creating an article, to maintain consistency.

**Acceptance Criteria:**
- [x] Title field: max 150 characters with a character counter shown below the input
- [x] Description field: max 500 characters with a character counter
- [x] Curator note field: max 300 characters with a character counter
- [x] Validation prevents submission if limits are exceeded
- [x] Backend `articles.create` and `articles.update` mutations also validate these limits
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

## Phase 3: Low Priority (4 items)

### US-039: Review "Open" button styling on My Tasks (UX-01 — Low)

**Status: DONE**

**Description:** As an employee, I want the "Open" button on My Tasks to look consistent with the rest of the app.

**Acceptance Criteria:**
- [x] "Open" button on My Tasks page uses the same button variant (size, color, padding) as similar action buttons elsewhere
- [x] Button label is reviewed — consider "View" or "Open Details" for clarity
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-040: Filter out empty categories on Learning Paths page (F-10 — Low)

**Status: DONE**

**Description:** As any user, I want the Learning Paths page to only show domain filters that actually have learning paths, not empty ones.

**Acceptance Criteria:**
- [x] Domain filter on `/101s` page only shows domains that have at least 1 active learning path
- [x] Count is shown next to each domain name in the filter (e.g., "Engineering (3)")
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-041: Replace "articles" with "sources" in 101 detail (F-13 — Low)

**Status: DONE**

**Description:** As any user, I want the learning path detail page to use the term "sources" instead of "articles", since learning path items can be videos, podcasts, etc.

**Acceptance Criteria:**
- [x] All instances of "articles" on the `/101s/[id]` page are replaced with "sources" (e.g., "3 sources", "Source 1 of 5")
- [x] Header label, progress text, and item labels all use "sources"
- [x] No changes to backend field names or API — this is a UI label change only
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

### US-042: Allow resizing creator dashboard modals (B-16 — Low)

**Status: DONE**

**Description:** As a content creator, I want pop-up modals (e.g., learning path management) in the creator dashboard to be resizable or larger by default.

**Acceptance Criteria:**
- [x] Creator dashboard modals (article form, learning path item management) use a wider default size (e.g., `max-w-4xl` instead of `max-w-lg`)
- [x] Optionally: add a "maximize" button that expands the modal to near-full-screen
- [x] Modal remains scrollable if content exceeds viewport height
- [x] Typecheck passes
- [x] Verify in browser using agent-browser skill

---

## Functional Requirements

### Bug Fixes
- **FR-01:** Subscription save in profile must call `subscriptions.subscribe` and persist changes (B-18)
- **FR-02:** Bookmark icon on homepage and learning path views must reactively update via Convex subscription (B-02, B-03)
- **FR-03:** Status dropdowns on creator dashboard must reflect new value after mutation completes (B-06, B-17)
- **FR-04:** Assignment creation must include a browsable resource picker with domain filtering (B-09)
- **FR-05:** Pushed content section must strictly filter for `status === "pushed"` (B-10)
- **FR-06:** Feed recommendation must respect current `interestDomainIds` and `preferredDifficulty`/`domainDifficulties` (B-13, B-14)
- **FR-07:** Assignment `updateStatus` must allow `in_progress → assigned` transition (B-04)
- **FR-08:** Sidebar must have a single scroll container with no nested scrollbars (B-05)
- **FR-09:** `resourceTasks.updateStatus` must allow `in_progress → reported` transition (B-08)
- **FR-10:** Feed recommendation recency scoring must consider `updatedAt` in addition to `createdAt` (B-11)
- **FR-11:** Bookmark counter must match actual count and update reactively (B-12)
- **FR-12:** Articles must not disappear from lists after reading; "mark as unread" must be exposed in UI (B-15)
- **FR-13:** Per-domain difficulty must support reset to global default (B-19)
- **FR-14:** Article title (150 chars), description (500 chars), curator note (300 chars) must have enforced limits (B-20)
- **FR-15:** Share button on `/shared/[token]` must match app-wide styling (B-01)

### Feature Additions
- **FR-16:** Domains must be groupable by main category (text before `/`) in sidebar and explore (F-01)
- **FR-17:** Learning paths must support versioning with progress migration and "updated" badges (F-02)
- **FR-18:** Learning path items must auto-complete based on prior article interactions (F-03)
- **FR-19:** Assignment form must show target user's completion % for selected learning path (F-04)
- **FR-20:** Overdue tasks must support ignore, snooze (with `snoozedUntil` timestamp), and forced completion actions (F-05)
- **FR-21:** Task completion must be gated on actual content engagement (clicked for articles, all-items-complete for LPs) (F-06)
- **FR-22:** "Mark as read" must be a primary action button after clicking "Read Article" (F-07)
- **FR-23:** Collection article clicks must open the detail modal, not the external link (F-08)
- **FR-24:** Collection cards must show creator name and avatar (F-09)
- **FR-25:** Learning path cards must show "last updated" date and "updated since completion" badge (F-11)
- **FR-26:** 101 completion modal must include all engagement actions from the standard article detail (F-12)
- **FR-27:** Rename "articles" to "sources" on learning path detail page (F-13)
- **FR-28:** New `articleActions.ts` action must fetch URL and extract OG/meta tags for auto-fill (F-14)
- **FR-29:** All article form fields must be required; difficulty and template type must have no default (F-15)
- **FR-30:** Article creation form must cache in-progress state to `localStorage` (F-16)
- **FR-31:** Curator avatars must appear on domain cards and article detail pages (F-17)
- **FR-32:** Content type-specific labels: "Watch Video", "Listen to Podcast", "Start Learning Path" (Q-03, UX-02)
- **FR-33:** Video seed data must be added to the seed script (Q-03)
- **FR-34:** Feedback widget must include helper text explaining where feedback goes (Q-01)
- **FR-35:** Newsletter management must include a preview modal (Q-02)
- **FR-36:** Empty domain filters must be hidden on Learning Paths page (F-10)
- **FR-37:** Creator dashboard modals must be resizable or wider by default (B-16)
- **FR-38:** High-priority reported articles must show "Under review" badge (B-07)

---

## Non-Goals (Out of Scope)

- **No AI-based metadata extraction** — URL auto-fill uses basic OG/meta scraping only (per scope decision)
- **No email sending infrastructure** — Newsletter "Mark as Sent" remains manual; actual email delivery is out of scope
- **No automatic article hiding** — High-priority problem reports flag but don't auto-archive content
- **No learning path version diffing UI** — Users see "updated" badge but cannot compare versions side-by-side
- **No drag-and-drop reordering** in learning path editor (existing `reorderItems` mutation suffices)
- **No mobile-responsive overhaul** — Fixes target desktop experience only
- **No role-based collection creation restrictions** — We show owners instead of restricting who can create public collections
- **No real-time collaborative editing** of articles or learning paths

---

## Technical Considerations

### Schema Changes
| Table | Change | Reason |
|-------|--------|--------|
| `learningPaths` | Add `version` (number, default 1), `previousVersionSnapshot` (optional, JSON string of previous items) | F-02: Versioning |
| `assignments` | Add `snoozedUntil` (optional number/timestamp) | F-05: Snooze |
| `assignments` | Add `"ignored"` to status union | F-05: Ignore |

### New Files
| File | Purpose |
|------|---------|
| `convex/articleActions.ts` | `"use node"` action for URL metadata fetching (OG tags) |

### Key Dependencies
- Learning path versioning (US-011) should be implemented before auto-completion (US-019) since versioning changes the item structure
- Task completion gating (US-013) depends on the assignment status workflow changes from US-012
- Domain grouping (US-010) is a UI-only change but affects sidebar and explore page — coordinate with curator avatar display (US-015)

### Performance Notes
- URL metadata fetching (US-014) involves an external HTTP request — use Convex actions (not mutations), with a reasonable timeout (10s)
- Learning path versioning migration (US-011) should process progress records in batches if many users are in-progress
- Feed filtering fixes (US-007, US-008) may benefit from verifying index usage in `getPersonalizedFeed`

---

## Design Considerations

- **Bookmark medallion** (US-002, US-003): Ensure the bookmark icon component uses a `useQuery` subscription to `bookmarks.isBookmarked` or `bookmarks.getMyBookmarkedIds`, not a local state that could go stale
- **Status dropdowns** (US-004, US-009): Use controlled components where the `value` prop updates after mutation success — consider an optimistic update pattern
- **Category grouping** (US-010): Reuse shadcn `Collapsible` component for sidebar groups. Consider an `Accordion` for the explore page filter
- **Collection owner display** (US-023): Reuse the existing avatar component pattern from the sidebar `UserButton`
- **Content-type-aware labels** (US-018, US-028): Create a utility function `getContentTypeLabel(templateType)` that returns the appropriate CTA text
- **Article form validation** (US-026, US-038): Use existing shadcn form validation patterns with `zod` schema

---

## Success Metrics

- **Zero critical/high bugs remaining** after Phase 1 completion
- **All 42 feedback items resolved** after Phase 3 completion
- **Bookmark reactivity**: toggle response time < 200ms with no stale state
- **Feed relevance**: after saving domain/difficulty preferences, 100% of "Recommended for You" articles match at least one preference
- **URL auto-fill success rate**: > 80% of URLs return at least a title via OG tags
- **Task completion integrity**: 0% of completed assignments without corresponding content interaction
- **Learning path versioning**: in-progress users retain all applicable progress after version change

---

## Open Questions

1. **Snooze durations (US-012):** Should snooze options be fixed (3d / 7d / 14d) or allow custom date picker?
2. **Learning path version limit (US-011):** Should we store full version history or only current + previous? Storage implications for `previousVersionSnapshot`.
3. **Category grouping separator (US-010):** Is `/` always the separator in domain names? Are there edge cases (e.g., domains without `/`)?
4. **Auto-complete threshold (US-019):** Should `clicked` engagement auto-mark as `in_progress`, or only `full` engagement auto-mark as `completed`? Current proposal uses both thresholds.
5. **Collection owner visibility (US-023):** Should all users see the owner, or only admins? Current proposal: visible to all.
6. **Article disappearing after read (US-036):** Which specific section is this happening in? Need to reproduce — may be the "Continue Reading" section's filter logic removing fully-engaged articles.
