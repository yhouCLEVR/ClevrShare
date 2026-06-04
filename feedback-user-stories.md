# Stakeholder Feedback - User Stories

> Generated from stakeholder feedback session. Stories are organized by epic/feature area.

---

## 1. Onboarding

### ONB-01: SCIM and CLEVR SSO Integration
**As an** admin, **I want** to onboard users via SCIM provisioning and CLEVR SSO, **so that** people are added and removed automatically and managers can assign tasks before the user's first login.

**Acceptance Criteria:**
- Users are automatically provisioned/deprovisioned via SCIM
- SSO authentication via CLEVR identity provider
- Managers can assign learning paths and content to provisioned users before their first login

---

### ONB-02: Group Onboarding Wizard Content by Domain
**As a** new user, **I want** the onboarding wizard (step 2) to group the content/role overview by domain (e.g., Mendix, PLM), **so that** the overview is easier to digest and navigate.

**Acceptance Criteria:**
- Content filter options in step 2 are grouped by domain/category
- Start with a minimal set of roles (Mendix Consultant, Project Manager, QA Consultant, UX/UI Consultant)
- Layout is scannable and not overwhelming

---

### ONB-03: Ask Role Before Interest Selection
**As a** new user, **I want** to be asked for my role/job function first (before interest selection), **so that** subsequent steps can be tailored to my role.

**Acceptance Criteria:**
- Role/job function selection is moved to an earlier step in the wizard (before step 3)
- Role options are configurable by admin so new roles (BDR, HR, etc.) can be added without code changes
- More than just "Mendix Consultant" options are available

---

### ONB-04: Improve Expertise Level Descriptions
**As a** new user, **I want** the taglines below Intermediate and Expert levels to be more generic and accurate, **so that** I can correctly self-assess my level.

**Acceptance Criteria:**
- Taglines for Intermediate and Expert are rewritten to be generic (not Mendix-specific)
- Descriptions clearly communicate the distinction between levels

---

### ONB-05: Simplify Email Preferences in Onboarding
**As a** new user, **I want** to choose between a weekly digest or no emails during onboarding, **so that** I can set a reasonable preference without being overwhelmed by options that aren't built yet.

**Acceptance Criteria:**
- Step 5 offers only two options: "Weekly digest" and "None"
- Additional email frequency options are added later when email functionality is fully developed

---

## 2. UI / Homepage

### UI-01: Fix Card Title Overflow
**As a** user, **I want** card titles to not overflow their container, **so that** the interface looks clean and professional.

**Acceptance Criteria:**
- Card titles truncate or wrap properly across all pages (dashboard, explore, bookmarks, etc.)
- No text visually overflows card boundaries
- Truncated titles show full text on hover (tooltip)

---

### UI-02: Redesign Homepage for Engagement
**As a** user, **I want** the homepage to immediately show engaging, relevant content (new, trending, in-progress), **so that** I can quickly find what matters to me.

**Acceptance Criteria:**
- Homepage features image headers on content cards where available
- Card detail previews are visible on the homepage
- Gradient backgrounds are used as fallback when no image is available
- Content is surfaced based on engagement, recency, and user activity

---

### UI-03: Reposition Explore Domains on Homepage
**As a** user, **I want** the Explore domains section to be lower on the homepage, **so that** the most engaging content is visible first and domains are available for users actively searching.

**Acceptance Criteria:**
- Explore domains section is moved below the primary content sections (trending, continue reading, etc.)
- Users who want to browse by domain can still find the section by scrolling

---

## 3. Explore Section

### EXP-01: Clean Up Content Types
**As a** user, **I want** the content type filter to have relevant and distinct options, **so that** I can filter content meaningfully.

**Acceptance Criteria:**
- "External Link" type is removed (all content is external)
- "Podcast" type is added
- "Blog" and "Deep Dive" are merged into a single type
- Remaining types are clear and non-overlapping

---

### EXP-02: Show Publication Date on Cards
**As a** user, **I want** to see the publication date (or "published X ago") on content cards, **so that** I can assess the relevance and freshness of content.

**Acceptance Criteria:**
- Each content card displays a relative time label (e.g., "3 days ago") or publication date
- Label is visible without opening the article

---

### EXP-03: Allow Employees to Suggest Content
**As an** employee, **I want** to suggest new content for moderators to review, **so that** valuable resources can be added to the platform by anyone.

**Acceptance Criteria:**
- Employees see a "Suggest Content" button in the Explore section
- Suggestion form uses similar UI to the content creator form
- Submission creates a task/review item for moderators instead of publishing directly
- Submitter receives notification when their suggestion is reviewed

---

### EXP-04: Highlight 101s at the Top of Explore
**As a** user, **I want** 101s (introductory learning paths) to appear prominently at the top of the Explore section, **so that** I can easily find effective starting points for any topic.

**Acceptance Criteria:**
- 101s have their own dedicated box or button at the top of the Explore section
- 101s are clearly labeled as 1-2 day introductory paths
- They are visually distinct from regular content

---

### EXP-05: Show Domain Moderators
**As a** user, **I want** to see the moderators (names and/or profile pictures) for each domain in the Explore section, **so that** I know who curates the content and feel a sense of community.

**Acceptance Criteria:**
- Each domain/category page shows assigned moderators with name and avatar
- Moderator information is visible without extra clicks

---

### EXP-06: Clarify Category Notification Bell
**As a** user, **I want** the notification bell on categories to clearly indicate what it does, **so that** I understand what I'm subscribing to.

**Acceptance Criteria:**
- Bell icon has a tooltip or label explaining its function (e.g., "Subscribe to updates")
- Visual feedback on subscribe/unsubscribe state is clear
- Subscription behavior is documented or explained on first use

---

### EXP-07: Subscribable Categories with Mobile-Friendly Navigation
**As a** user, **I want** to become a member of relevant categories and access them from the primary navigation bar, **so that** I can quickly reach my domains of interest, especially on mobile.

**Acceptance Criteria:**
- Users can "join" or "follow" categories (similar to Mendix Spaces concept)
- Followed categories appear in the primary navigation/sidebar
- Non-followed categories are accessible but deprioritized
- Mobile layout accommodates followed categories in the navigation

---

## 4. Article Modal

### ART-01: Fix or Replace Share Button
**As a** user, **I want** the share button on articles to work, **so that** I can share content with colleagues.

**Acceptance Criteria:**
- Share button either copies the article link to clipboard with confirmation feedback, or is removed if not functional
- If "Copy link" is implemented, a toast/notification confirms the action

---

### ART-02: Refine Rating and Feedback Mechanism
**As a** user, **I want** a more fine-grained feedback mechanism beyond simple reactions, **so that** my feedback is more actionable (e.g., relevance to me, quality of content).

**Acceptance Criteria:**
- Rating mechanism includes specific dimensions (e.g., "Relevance to me", "Content quality")
- Reactions (emoji) are kept for quick engagement
- Rating can be split into 2-3 specific questions
- Existing engagement score system is preserved alongside the new mechanism

---

### ART-03: Add Explicit "Mark as Read" Button
**As a** user, **I want** a clear "Mark as read" button/checkmark on articles, **so that** my reading status is explicit and managers can track completion accurately.

**Acceptance Criteria:**
- A visible "Mark as read" button or checkmark is available on each article
- Marking as read is a hard true/false state (separate from engagement score)
- Engagement score tracking continues to work alongside mark-as-read
- Managers can see which assigned articles have been explicitly marked as read
- Users can skip already-read items in assigned learning paths

---

### ART-04: Flag Content as Outdated or Incorrect
**As a** user, **I want** to flag content as outdated, incorrect, or otherwise problematic, **so that** moderators can review and update it.

**Acceptance Criteria:**
- A "Flag" or "Report" button is available on each article
- User can select a reason (outdated, incorrect, broken link, other)
- Flag creates a task for the domain moderator
- Flagging user receives notification when the issue is resolved

---

### ART-05: Copy Learning Path Identifier for VCD Plan
**As a** user, **I want** a copy button to get a fixed identifier for a learning path, **so that** I can easily paste it into my VCD plan.

**Acceptance Criteria:**
- A "Copy ID" or "Copy for VCD" button is available on learning path detail pages
- Copies a fixed, stable identifier (not a URL) to clipboard
- Confirmation toast on copy

---

## 5. Search

### SRC-01: Fix Search Result Navigation
**As a** user, **I want** clicking a search result to open the correct article or resource, **so that** search is functional and trustworthy.

**Acceptance Criteria:**
- Clicking a search result navigates to the article detail page (not the Explore page with a different view)
- Search results link directly to the resource they represent

---

### SRC-02: Implement Search Service with Filters
**As a** user, **I want** robust search with filters and relevance ranking, **so that** I can find content effectively.

**Acceptance Criteria:**
- Search uses a proper search service (e.g., Lucene-based, or equivalent)
- Filters are available (by domain, type, difficulty, date, etc.)
- Results are ranked by relevance
- Search handles partial matches and typos gracefully

---

## 6. Learning Paths

### LP-01: Assigned Learning Paths Section
**As a** user, **I want** a clear "Assigned to me" section on the Learning Paths page, **so that** I can see my assignments with progress and due dates.

**Acceptance Criteria:**
- "Assigned to me" section is prominent on the Learning Paths page
- Each assigned path shows progress percentage and due date
- Visual distinction between assigned and self-selected paths

---

### LP-02: Show Progress on Overview Page
**As a** user, **I want** to see my progress on each learning path directly from the overview/listing page, **so that** I can quickly assess my status without opening each path.

**Acceptance Criteria:**
- Progress bar or percentage is visible on each learning path card in the listing
- Progress updates in real time as steps are completed

---

### LP-03: Ability to Unmark/Unread a Step
**As a** user, **I want** to be able to unmark or "unread" a learning path step, **so that** I can redo content or correct accidental completions.

**Acceptance Criteria:**
- Each completed step has an option to revert to incomplete
- Reverting updates progress counts accordingly

---

### LP-04: Unify Step Completion and Article Engagement
**As a** user, **I want** completing a learning path step to be the same action as reading the article and providing feedback, **so that** the experience is seamless and not duplicated.

**Acceptance Criteria:**
- Completing a step in a learning path also records article engagement (read, score)
- Reading and rating an article that is part of a learning path also marks the step as complete
- No duplicate or conflicting completion states

---

### LP-05: Feedback Form After Path Completion
**As a** user, **I want** to provide structured feedback after completing a learning path, **so that** the organization can measure effectiveness.

**Acceptance Criteria:**
- A feedback form is presented upon learning path completion
- Questions include effectiveness-focused prompts (e.g., "Does this make you feel you are better able to...")
- Feedback is stored and accessible to managers/admins
- Specific questions to be provided by stakeholder

---

### LP-06: Social Proof Counters
**As a** user, **I want** to see what percentage of employees with my same role have read an article or completed a path, **so that** I'm motivated to keep up.

**Acceptance Criteria:**
- Article cards show "X% of [role] have read this"
- Learning path cards show "X% of [role] have completed this"
- Counters are role-specific (based on the viewer's role)
- Data updates regularly

---

### LP-07: Bookmark Learning Paths
**As a** user, **I want** to bookmark learning paths (not just articles), **so that** I can save paths for later.

**Acceptance Criteria:**
- Bookmark button is available on learning path cards and detail pages
- Bookmarked learning paths appear in the Bookmarks page
- Bookmarks page handles both articles and learning paths

---

### LP-08: Handle Changes to In-Progress Learning Paths
**As an** admin/content creator, **I want** a strategy for handling changes to learning paths that users have already started or completed, **so that** progress is not lost and users are informed of updates.

**Acceptance Criteria:**
- When a learning path is modified, users who started it are notified
- Completed users are informed if significant changes were made
- Progress on unchanged steps is preserved
- Clear policy for how additions/removals of steps affect completion status

---

## 7. Bookmarks

### BKM-01: Add Filters and Improved Card UI to Bookmarks
**As a** user, **I want** filters (read/unread, hide read) and a rich card layout on the Bookmarks page, **so that** I can manage my reading list like a newspaper read-later list.

**Acceptance Criteria:**
- Bookmarks page uses the same card UI as other listing pages
- Filter options: show all, unread only, read only
- Toggle to hide/show read bookmarks
- Cards show read/unread status visually

---

### BKM-02: Unread Bookmark Count Badge
**As a** user, **I want** a notification badge on the Bookmarks menu item showing my unread bookmark count, **so that** I'm reminded of saved content to read.

**Acceptance Criteria:**
- Sidebar/navigation bookmark icon shows a count badge
- Badge displays number of unread bookmarked items
- Badge disappears when all bookmarks are read or count is zero

---

## 8. Collections

### COL-01: Promote Collection to Learning Path
**As a** content creator, **I want** to promote a collection to a learning path, **so that** community-curated collections can become structured learning resources.

**Acceptance Criteria:**
- A "Promote to Learning Path" action is available on collections
- Promotion creates a new learning path pre-populated with the collection's articles
- Original collection remains intact
- Only users with content creator or admin role can promote

---

## 9. History

### HIS-01: Monthly and Yearly Statistics
**As a** user, **I want** to see monthly and yearly engagement stats on my History page, **so that** I can track my learning activity over time.

**Acceptance Criteria:**
- History page includes monthly and yearly summary views
- Stats include articles read, learning paths completed, time spent, etc.
- Filters allow switching between time periods

---

## 10. Leaderboard

### LDB-01: Review Leaderboard Messaging
**As an** admin, **I want** the leaderboard messaging to be reviewed with stakeholders (Angelo and Robert), **so that** it sends the right motivational message and doesn't create unintended pressure.

**Acceptance Criteria:**
- Leaderboard copy and ranking labels are reviewed and approved by stakeholders
- Messaging is motivational, not punitive
- Sign-off from Angelo and Robert before going live

---

## 11. Docs

### DOC-01: Fix Table of Contents Navigation
**As a** user, **I want** the docs table of contents to work properly, **so that** I can navigate documentation efficiently.

**Acceptance Criteria:**
- All table of contents links scroll to the correct section
- Active section is highlighted in the TOC
- TOC works on all doc pages

---

## 12. Profile

### PRF-01: Granular Difficulty Preferences per Domain
**As a** user, **I want** to set different difficulty preferences per domain (e.g., high-level PM articles but detailed Mendix articles), **so that** my feed is tailored to my actual expertise across domains.

**Acceptance Criteria:**
- Profile allows setting difficulty level per domain independently
- Feed and recommendations respect per-domain difficulty settings
- UI makes it easy to configure without overwhelming the user

---

### PRF-02: Implement Working Badge System
**As a** user, **I want** to earn and display badges based on my activity, **so that** I feel recognized for my learning efforts.

**Acceptance Criteria:**
- Badge criteria are well-defined and achievable
- Badges are awarded automatically when criteria are met
- Earned badges are displayed on the user profile
- Badge progress is visible (e.g., "3/5 articles to earn Explorer badge")

---

## 13. Notifications & Email

### NTF-01: Define and Document Notification Triggers
**As a** product owner, **I want** clear documentation of when notifications are triggered, **so that** the notification system is intentional and not noisy.

**Acceptance Criteria:**
- Document all notification trigger events (new items, bookmarked item removed, learning path updated, assignment created, etc.)
- Each trigger has a defined notification message and channel (in-app, email, or both)
- Users can control which notifications they receive

---

### EML-01: Implement Email Digest Content
**As a** user, **I want** to receive email digests with meaningful content, **so that** I stay informed even when not actively using the platform.

**Acceptance Criteria:**
- Weekly digest email includes new content relevant to the user
- Email content is defined and designed (not just a placeholder)
- Users who opted in during onboarding receive digests
- Unsubscribe option is available in the email

---

## 14. General / Platform

### GEN-01: In-App Feedback Widget
**As a** user, **I want** a feedback widget accessible from anywhere in the app, **so that** I can easily report issues or suggest improvements.

**Acceptance Criteria:**
- Persistent feedback button/widget is available across all pages
- Feedback form captures description, category (bug, suggestion, question), and optional screenshot
- Feedback is routed to the appropriate team/admin

---

### GEN-02: Usage Monitoring and Analytics
**As an** admin, **I want** to monitor app usage and system health, **so that** I can understand adoption and identify issues.

**Acceptance Criteria:**
- Usage metrics are tracked (DAU, MAU, page views, feature usage)
- Monitoring dashboard or integration is available
- Key metrics can be exported or connected to external tools (e.g., PowerBI)

---

## 15. Admin / Content Creator

### ADM-01: Clean Up Unused or Irrelevant Fields
**As a** content creator, **I want** irrelevant or unused form fields to be removed or hidden, **so that** the content management UI is clean and focused.

**Acceptance Criteria:**
- Review and remove/hide: "Internal content" checkbox, expiry date (if unused), tags (if categories suffice)
- Only fields that are actively used in the platform remain visible

---

### ADM-02: Scale Task UI for Volume
**As a** content creator, **I want** the task management UI to handle a growing number of tasks, **so that** it remains usable over time.

**Acceptance Criteria:**
- Task view defaults to showing open tasks only
- Option to filter by status (open, in progress, closed)
- Consider Kanban board layout for better task management
- Pagination or virtual scrolling for large task lists

---

### ADM-03: Improve Task Status Workflow UX
**As a** content creator, **I want** to manage task status by opening the card and executing actions, **so that** the workflow feels intuitive.

**Acceptance Criteria:**
- Clicking a task opens a detail view
- Actions (accept, complete, close) are available within the detail view
- Status dropdowns in list view are replaced with action-based workflow
- Status transitions are clear and logical

---

### ADM-04: Enhanced Team Analytics with Charts and Export
**As a** manager, **I want** month-over-month analytics charts and the ability to export data, **so that** I can track trends and build reports externally.

**Acceptance Criteria:**
- Team analytics page includes month-over-month trend charts
- Data is available via an API or export (CSV/JSON) for external tools
- PowerBI or similar dashboard integration is feasible with exported data

---

## Summary

| Epic | Story Count |
|------|-------------|
| Onboarding | 5 |
| UI / Homepage | 3 |
| Explore Section | 7 |
| Article Modal | 5 |
| Search | 2 |
| Learning Paths | 8 |
| Bookmarks | 2 |
| Collections | 1 |
| History | 1 |
| Leaderboard | 1 |
| Docs | 1 |
| Profile | 2 |
| Notifications & Email | 2 |
| General / Platform | 2 |
| Admin / Content Creator | 4 |
| **Total** | **46** |
