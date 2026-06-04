



CLEVR
Knowledge Hub
Application Plan & Technical Specification

Version 1.0
February 2026
Build Tomorrow Together
Table of Contents
Table of Contents	2
1. Executive Summary	10
CLEVR Knowledge Hub is an internal article sharing and curation platform designed for approximately 250 employees at CLEVR. The platform enables structured content discovery, team-based engagement tracking, and gamified learning across technical domains. Content creators curate and share external articles (with future support for internal content), while employees discover, rate, react, and build personalized learning paths.	10
1.1 Core Value Proposition	10
1.2 Tech Stack	10
2. User Roles & Permissions	12
The platform has four permission roles and a separate concept of job function tags. Permission roles are hierarchical and determine what actions a user can take. Job function tags are metadata used for content relevance.	12
2.1 Permission Roles	12
A user can hold multiple roles simultaneously. For example, a Manager can also be a Content Creator. Roles are assigned by Admins.	12
2.2 Job Function Tags	12
Job function tags are simple labels assigned to users that indicate their professional role at CLEVR. These are used to power content relevance (e.g., an article can be tagged as relevant for 'Frontend Developer' and 'UX Designer'). Examples include: Frontend Developer, Backend Developer, Full-Stack Developer, UX Designer, QA Engineer, DevOps Engineer, Project Manager, Business Analyst, Scrum Master, Data Engineer, Solution Architect. These are managed by Admins and self-selected by users during onboarding or in their profile settings.	12
2.3 Team Structure	13
Teams are flat (no sub-teams). Each team has a name and one or more managers. Employees belong to exactly one team. Admins manage team creation and membership. The team structure enables per-team analytics views for managers and admins.	13
3. Domain Model & Data Architecture	14
This section defines all core entities, their relationships, and the Convex schema design. All IDs are Convex document IDs unless otherwise noted.	14
3.1 Core Entities	14
3.1.1 User	14
3.1.2 Article	15
3.1.3 UserArticleInteraction	16
Tracks each user's engagement with each article. One record per user-article pair. This is the core engagement tracking entity that powers the traffic-light system, analytics, and reading time calculations.	16
3.1.4 Reading Time Calculation	16
Reading time is not tracked by actual time on page. Instead, it is calculated based on engagement level using the article's estimated read time as a base. This should be documented in the application settings/about page so users understand the system.	16
3.1.5 Domain	17
Initial domains: Manage Platform, CSS, UX/UI, Testing, AI, JavaScript/TypeScript, DevOps, Architecture, Accessibility, Performance. These are configurable by Admins.	17
3.1.6 Tag	17
Tags are cross-domain and can be created by Content Creators when posting articles. They are less structured than domains and emerge organically.	18
3.1.7 Team	18
3.1.8 JobFunction	18
3.1.9 Collection (Playlist)	18
3.1.10 Bookmark	19
3.1.11 ArticleSubmission	19
When an Employee wants to suggest an article to a Content Creator for review and publishing.	19
3.1.12 ShareLink	19
3.1.13 Notification	20
3.1.14 Badge & UserBadge	20
3.1.15 NewsletterDigest	21
4. Article Lifecycle & Status Flow	22
4.1 Article Statuses	22
4.2 Status Transitions	22
The following transitions are valid. Any other transition is disallowed by the system.	22
4.3 Submission Flow (Employee to Content Creator)	23
5. UI/UX Specification	24
The application uses the CLEVR brand identity with the following color palette adapted for web. All UI components use Tailwind CSS with custom CLEVR theme tokens.	24
5.1 CLEVR Web Theme	24
5.2 Page Structure & Navigation	24
The application uses a left sidebar navigation with a top bar for search and notifications. The layout is responsive, collapsing the sidebar on mobile.	24
5.2.1 Sidebar Navigation (All Users)	24
5.2.2 Additional Nav Items (Role-Based)	25
5.2.3 Top Bar	25
5.3 Article Card Design	25
The article card is the primary UI element. Its visual appearance changes based on the template type selected by the Content Creator. All cards share a common structure but have distinct visual treatments.	25
5.3.1 Common Card Elements	25
5.3.2 Template-Specific Card Variations	25
5.4 Article Detail View	26
When a user clicks an article card, rather than navigating away immediately, a detail panel/modal opens showing the full article metadata, engagement options, and a prominent 'Read Article' button that opens the external URL in a new tab. This is critical because the articles are external links.	26
5.4.1 Detail Panel Contents	26
5.5 Reaction Chips UI	26
Reaction chips appear in the detail view as a horizontal row of selectable pill buttons. Users can select multiple reactions. Each chip shows the count of how many people selected it.	27
The 'Too basic' and 'Too advanced' chips provide actionable feedback to Content Creators. If an article receives significant 'Too basic' or 'Too advanced' reactions, the Content Creator is notified and can adjust the difficulty rating.	27
5.6 Home Feed / Personalized View	27
The home feed is the default landing page and shows a personalized, prioritized list of articles.	27
5.6.1 Feed Sections (top to bottom)	27
5.6.2 Recommendation Algorithm (Simplified)	28
The feed relevance score for each article is calculated as a weighted sum. This is a simple initial algorithm that can be refined over time.	28
5.7 Pushed Content System	28
Content Creators can 'push' one article per domain at a time. Pushing an article gives it elevated visibility across the platform.	28
5.8 Onboarding Flow	28
When a new user first logs in, they are guided through a brief onboarding wizard to set their preferences. This data powers the recommendation engine.	28
6. Gamification System	30
6.1 Reading Streaks	30
A reading streak increments for each consecutive day a user achieves at least 'partial' engagement (orange level) with at least one article. The streak resets if a full calendar day passes without qualifying engagement. Streaks are displayed on the user's profile and in the leaderboard.	30
6.2 Badges & Achievements	30
Badges are earned automatically when criteria are met. They are displayed on the user's profile. A notification is sent when a badge is earned.	30
6.3 Leaderboard	31
The leaderboard ranks users by engagement score. It is opt-in to protect those who prefer not to be ranked publicly. Leaderboard views available:	31
7. Analytics & Reporting	32
7.1 Content Creator Analytics	32
Available on the Creator Dashboard for articles within the creator's assigned domains.	32
7.2 Manager Analytics	32
Available to users with the Manager role, scoped to their team only.	32
7.3 Admin Analytics	32
Available to Admins, covering the entire platform.	32
8. Notifications & Email System	34
8.1 In-App Notifications	34
Real-time notifications via Convex subscriptions. Displayed in a dropdown from the bell icon in the top bar.	34
8.2 Email Digest Newsletter	34
Automated newsletter generated using Claude API, sent from the platform's dedicated email address.	34
8.2.1 Configuration (Admin Panel)	34
8.2.2 Newsletter Generation Flow	34
8.2.3 Email Template Structure	35
9. Sharing System	36
The sharing system generates unique, trackable URLs that can be sent to other employees who have access to the platform. Sharing is only available to authenticated users.	36
9.1 Share Link Generation	36
9.2 Share Link Resolution	36
When someone clicks a share link, the system resolves the token, increments the click count on the ShareLink record, and redirects to the article detail view. If the user is not authenticated, they are redirected to login first. Share links are internal-only and require platform authentication.	36
10. Search & Discovery	37
10.1 Global Search	37
A search bar in the top navigation provides full-text search across article titles, descriptions, curator notes, tags, and domain names. Convex's built-in search indexes are used. Results are grouped by type: Articles, Collections, Domains.	37
10.2 Browse / Explore Page	37
10.3 Filter Combinations	37
All filters can be combined. For example, a user can browse 'AI' domain + 'Beginner' difficulty + 'Tutorial' template. Filters are reflected in the URL for shareability.	37
11. Convex API Design	38
All backend logic runs as Convex functions (queries, mutations, and actions). This section outlines the key function groups.	38
11.1 Convex Function Groups	38
articles.ts	38
interactions.ts	38
sharing.ts	39
collections.ts	39
bookmarks.ts	39
submissions.ts	39
users.ts	40
analytics.ts	40
gamification.ts	40
newsletters.ts	41
admin.ts	41
11.2 Convex Indexes	41
The following indexes should be defined on the Convex schema for efficient queries:	41
11.3 Cron Jobs (Convex Scheduled Functions)	42
12. Convex Schema Definition	43
This is the complete Convex schema.ts file for the application. Copy this directly into your Convex project.	43
Note: This schema is provided as a reference. The actual implementation should be created in the convex/schema.ts file. See Section 15 (Implementation Phases) for the build order.	43
Key schema design decisions:	43
13. Project File Structure	44
The following file structure follows Next.js 15 App Router conventions with Convex integration.	44
14. Infrastructure & DevOps	48
14.1 Docker Compose (Development)	48
The development environment uses Docker Compose for local development with hot reload. The Convex dev server connects to Convex Cloud.	48
14.2 Environment Variables	48
14.3 Deployment	48
15. Implementation Phases	49
The build is organized into 6 phases, each delivering a functional increment. Each phase should be completed and tested before moving to the next. Phases are designed so that Claude Code can implement them sequentially.	49
Phase 1: Foundation (Week 1-2)	49
Core infrastructure, authentication, and basic data model.	49
Phase 2: Core Content (Week 3-4)	49
Article creation, display, and basic browsing.	49
Phase 3: Engagement System (Week 5-6)	50
Full interaction tracking, traffic lights, reactions, and sharing.	50
Phase 4: Personalization & Collections (Week 7-8)	50
User preferences, feed algorithm, bookmarks, collections, onboarding.	50
Phase 5: Gamification & Analytics (Week 9-10)	50
Badges, streaks, leaderboards, and all analytics dashboards.	50
Phase 6: Notifications & Newsletter (Week 11-12)	51
In-app notifications, email digests, and LLM-generated newsletters.	51
Phase 7 (Future): Microsoft Entra ID Migration	51
Replace Clerk with Microsoft Entra ID (Azure AD) for SSO with the company's Teams/Microsoft 365 infrastructure.	51
16. Testing Strategy	52
16.1 Approach	52
16.2 Key Test Scenarios	52
17. Open Questions & Future Considerations	53
17.1 For Later Phases	53
17.2 Performance Considerations	53
1. Executive Summary
CLEVR Knowledge Hub is an internal article sharing and curation platform designed for approximately 250 employees at CLEVR. The platform enables structured content discovery, team-based engagement tracking, and gamified learning across technical domains. Content creators curate and share external articles (with future support for internal content), while employees discover, rate, react, and build personalized learning paths.

1.1 Core Value Proposition
Curated Knowledge: Content creators share and schedule high-quality articles across defined domains, with difficulty levels and templates that shape how content is displayed.
Engagement Tracking: Traffic-light engagement system with reaction chips, star ratings, likes, and share tracking per user, providing visibility into learning investment.
Team Analytics: Managers see their team's reading activity and engagement. Admins see company-wide analytics. Content creators see per-article performance.
Personalized Discovery: Role-based and interest-based recommendations, bookmarks, read-later lists, and community-curated collections/playlists.
Gamification: Reading streaks, badges, achievements, and leaderboards to drive consistent engagement.
Automated Newsletters: LLM-generated digest emails based on platform content, with configurable auto-send or review-before-send.

1.2 Tech Stack

2. User Roles & Permissions
The platform has four permission roles and a separate concept of job function tags. Permission roles are hierarchical and determine what actions a user can take. Job function tags are metadata used for content relevance.

2.1 Permission Roles



A user can hold multiple roles simultaneously. For example, a Manager can also be a Content Creator. Roles are assigned by Admins.

2.2 Job Function Tags
Job function tags are simple labels assigned to users that indicate their professional role at CLEVR. These are used to power content relevance (e.g., an article can be tagged as relevant for 'Frontend Developer' and 'UX Designer'). Examples include: Frontend Developer, Backend Developer, Full-Stack Developer, UX Designer, QA Engineer, DevOps Engineer, Project Manager, Business Analyst, Scrum Master, Data Engineer, Solution Architect. These are managed by Admins and self-selected by users during onboarding or in their profile settings.

2.3 Team Structure
Teams are flat (no sub-teams). Each team has a name and one or more managers. Employees belong to exactly one team. Admins manage team creation and membership. The team structure enables per-team analytics views for managers and admins.
3. Domain Model & Data Architecture
This section defines all core entities, their relationships, and the Convex schema design. All IDs are Convex document IDs unless otherwise noted.

3.1 Core Entities

3.1.1 User


3.1.2 Article


3.1.3 UserArticleInteraction
Tracks each user's engagement with each article. One record per user-article pair. This is the core engagement tracking entity that powers the traffic-light system, analytics, and reading time calculations.



3.1.4 Reading Time Calculation
Reading time is not tracked by actual time on page. Instead, it is calculated based on engagement level using the article's estimated read time as a base. This should be documented in the application settings/about page so users understand the system.



3.1.5 Domain


Initial domains: Manage Platform, CSS, UX/UI, Testing, AI, JavaScript/TypeScript, DevOps, Architecture, Accessibility, Performance. These are configurable by Admins.

3.1.6 Tag

Tags are cross-domain and can be created by Content Creators when posting articles. They are less structured than domains and emerge organically.

3.1.7 Team


3.1.8 JobFunction


3.1.9 Collection (Playlist)


3.1.10 Bookmark


3.1.11 ArticleSubmission
When an Employee wants to suggest an article to a Content Creator for review and publishing.


3.1.12 ShareLink


3.1.13 Notification


3.1.14 Badge & UserBadge




3.1.15 NewsletterDigest

4. Article Lifecycle & Status Flow

4.1 Article Statuses


4.2 Status Transitions
The following transitions are valid. Any other transition is disallowed by the system.

draft → published: Content Creator publishes immediately.
draft → scheduled: Content Creator sets a future publish date.
scheduled → published: System auto-publishes at the scheduled time.
scheduled → draft: Content Creator cancels the schedule.
published → pushed: Content Creator promotes (removes any existing push in that domain first).
pushed → published: Content Creator un-pushes (demotes back to normal).
published → archived: Content Creator or Admin removes from active feeds.
pushed → archived: Content Creator or Admin removes pushed article.
published → deprecated: System flags when past expiry date, or Content Creator manually deprecates.
deprecated → published: Content Creator reviews and marks as still relevant.
deprecated → archived: Content Creator confirms it should be removed.
archived → published: Content Creator or Admin restores an archived article.

4.3 Submission Flow (Employee to Content Creator)
Employee finds a valuable external article and submits it via the 'Suggest Article' form, providing the URL, an optional note, and a suggested domain.
The submission appears in the Content Creator dashboard for the suggested domain (or all Content Creators if no domain suggested).
Content Creator reviews: they can Approve (creating a new article in draft status, pre-filled with the URL and employee's note) or Reject (with an optional feedback note).
If approved, the Content Creator enriches the article (adds description, curator note, tags, difficulty, template type) and publishes or schedules it.
The submitting employee receives a notification about the outcome. If published, the article's 'submittedBy' field credits them.
5. UI/UX Specification
The application uses the CLEVR brand identity with the following color palette adapted for web. All UI components use Tailwind CSS with custom CLEVR theme tokens.

5.1 CLEVR Web Theme


5.2 Page Structure & Navigation
The application uses a left sidebar navigation with a top bar for search and notifications. The layout is responsive, collapsing the sidebar on mobile.

5.2.1 Sidebar Navigation (All Users)
Home / Feed: Personalized article feed with pushed content banner
Explore: Browse by domain, tag, difficulty, or template type
Bookmarks: Saved articles and read-later list
Collections: User's own playlists and validated/public playlists
Leaderboard: Company-wide and per-domain engagement rankings
Profile: Settings, preferences, badges, reading stats

5.2.2 Additional Nav Items (Role-Based)
Creator Dashboard (Content Creator): Article management, submissions queue, analytics, scheduling, newsletter
Team Analytics (Manager): Team engagement overview, per-member breakdown
Admin Panel (Admin): User management, roles, domains, tags, teams, platform settings, company analytics

5.2.3 Top Bar
Search: Global search across articles, tags, domains, collections
Notifications Bell: In-app notification dropdown with unread count
User Avatar: Quick access to profile and settings

5.3 Article Card Design
The article card is the primary UI element. Its visual appearance changes based on the template type selected by the Content Creator. All cards share a common structure but have distinct visual treatments.

5.3.1 Common Card Elements
Traffic Light Ring: Circular indicator around the card thumbnail/icon showing engagement state. No ring (unvisited), orange ring (partial engagement), green ring (full engagement), gold ring with subtle shimmer (full + shared).
Domain Badge: Color-coded pill showing the domain (e.g., 'CSS' in teal, 'AI' in coral)
Difficulty Indicator: Visual tag: 'Beginner' (green), 'Intermediate' (amber), 'Expert' (red)
Content Origin Icon: Small icon distinguishing CLEVR-internal content from external content
Title: Article title, truncated with ellipsis if too long
Description: 1-2 line preview if description exists
Curator Note Preview: If present, shown as a subtle quote-style element
Metadata Row: Estimated read time, publish date, view count
Tag Pills: Small tag badges (max 3 visible, '+N more' overflow)
Quick Actions: Like button (heart), bookmark icon, share icon
User Engagement Avatars: Small avatar stack showing who from your team has engaged (visible on hover)

5.3.2 Template-Specific Card Variations


5.4 Article Detail View
When a user clicks an article card, rather than navigating away immediately, a detail panel/modal opens showing the full article metadata, engagement options, and a prominent 'Read Article' button that opens the external URL in a new tab. This is critical because the articles are external links.

5.4.1 Detail Panel Contents
Header: Title, domain badge, difficulty, template icon, content origin badge
Curator Note: Full note in a styled callout box (if present)
Description: Full description
Metadata: Published date, creator name, estimated read time, submitted by (if applicable)
Tags: All tags displayed
Read Article Button: Large, prominent CTA that opens the URL in a new tab. This registers the 'clicked' interaction.
Engagement Section: Like button, 5-star rating, reaction chips (Helpful, Mind-blown, Must-read, Practical, Too basic, Too advanced)
Share Button: Generates a unique share URL, copies to clipboard, registers share interaction
Engagement Activity: List of who has engaged, showing names/avatars and their engagement level. Shows reaction chips people selected.
Related Articles: 3-4 articles from same domain or with shared tags
Add to Collection: Button to add to an existing collection or create a new one

5.5 Reaction Chips UI
Reaction chips appear in the detail view as a horizontal row of selectable pill buttons. Users can select multiple reactions. Each chip shows the count of how many people selected it.



The 'Too basic' and 'Too advanced' chips provide actionable feedback to Content Creators. If an article receives significant 'Too basic' or 'Too advanced' reactions, the Content Creator is notified and can adjust the difficulty rating.

5.6 Home Feed / Personalized View
The home feed is the default landing page and shows a personalized, prioritized list of articles.

5.6.1 Feed Sections (top to bottom)
Pushed Content Banner: If any domains the user follows have a pushed article, show it as a prominent banner card at the top. Maximum 3 banners visible (carousel if more).
Continue Reading: Articles the user clicked but hasn't fully engaged with (orange traffic light). Encourages completion.
New for You: Recently published articles matching the user's interest domains, job function tags, and preferred difficulty. Sorted by relevance score.
Popular This Week: Top articles by engagement across the entire platform.
From Your Team: Articles that team members have engaged with and rated highly.
Explore Domains: Horizontal scroll of domain cards with article counts and latest article preview.

5.6.2 Recommendation Algorithm (Simplified)
The feed relevance score for each article is calculated as a weighted sum. This is a simple initial algorithm that can be refined over time.

Domain Match (+3): Article domain matches user's interest domains
Tag Match (+1 per tag): Article tags match user's interest tags (max +3)
Job Function Match (+2): Article is tagged for user's job function
Difficulty Match (+2): Article difficulty matches user's preferred difficulty
Recency Boost (+1 to +3): Published within last 24h (+3), 3 days (+2), 7 days (+1)
Team Popularity (+1): At least 2 team members have engaged with this article
Pushed Status (+5): Article is currently pushed in a domain the user follows

5.7 Pushed Content System
Content Creators can 'push' one article per domain at a time. Pushing an article gives it elevated visibility across the platform.

Banner placement: Pushed articles appear as a banner at the top of the home feed for users who follow that domain.
Domain page pinning: On the domain browse page, pushed articles appear pinned at the top.
Visual distinction: Pushed articles have a special badge and a subtle accent background (using CLEVR coral pink).
One per domain: Pushing a new article in a domain automatically un-pushes the previous one.
Notification: All users who follow the domain receive an in-app notification about the pushed article.

5.8 Onboarding Flow
When a new user first logs in, they are guided through a brief onboarding wizard to set their preferences. This data powers the recommendation engine.

Welcome screen: Brief explanation of the platform and what they can do.
Select your domains: Pick 1-5 domains they are interested in.
Select your job function: Choose their primary job function tag.
Preferred difficulty: Choose their default content difficulty level.
Notification preferences: Choose email digest frequency (daily/weekly/none) and in-app notification settings.
Done: Redirect to personalized home feed.
6. Gamification System

6.1 Reading Streaks
A reading streak increments for each consecutive day a user achieves at least 'partial' engagement (orange level) with at least one article. The streak resets if a full calendar day passes without qualifying engagement. Streaks are displayed on the user's profile and in the leaderboard.

Visual: Flame icon with streak count on profile and next to user's name in engagement lists
Streak milestones: Badges awarded at 7, 30, 90, and 365 day streaks
Streak freeze: Future enhancement: allow users to 'freeze' their streak for vacation days

6.2 Badges & Achievements
Badges are earned automatically when criteria are met. They are displayed on the user's profile. A notification is sent when a badge is earned.



6.3 Leaderboard
The leaderboard ranks users by engagement score. It is opt-in to protect those who prefer not to be ranked publicly. Leaderboard views available:

Company-wide: Top 20 most engaged employees this month
Per-domain: Top readers in each domain
Per-team: Rankings within each team (visible to team members and managers)
Time periods: This week, this month, all time

Engagement score formula: Each 'full' engagement = 3 points, each 'partial' = 1 point, each share = 1 bonus point. Streaks provide a multiplier: 7+ day streak = 1.1x, 30+ = 1.25x.
7. Analytics & Reporting

7.1 Content Creator Analytics
Available on the Creator Dashboard for articles within the creator's assigned domains.

Per-Article Metrics: View count, unique viewers, like count, average rating, rating count, share count, reaction chip breakdown, engagement funnel (clicked → partial → full → shared)
Difficulty Feedback: Count of 'Too basic' vs 'Too advanced' reactions to validate difficulty categorization
Top Performing Articles: Ranked by engagement score over selected time period
Content Calendar: Visual calendar showing scheduled, published, and expiring articles
Submission Queue: Pending employee submissions with accept/reject actions

7.2 Manager Analytics
Available to users with the Manager role, scoped to their team only.

Team Engagement Overview: Total articles engaged with this week/month, average engagement level, team reading streak average
Per-Member Breakdown: Table showing each team member's engagement count, reading time credited, streak, top domains, and engagement level distribution
Team Domain Heatmap: Visual grid showing which domains the team is investing reading time in
Trend Chart: Week-over-week engagement trend for the team

7.3 Admin Analytics
Available to Admins, covering the entire platform.

Platform Overview Dashboard: Total active users, articles published this period, total engagements, platform-wide streak average, most popular domains
Per-Team Comparison: Side-by-side engagement metrics across all teams
Domain Analytics: Per-domain: article count, engagement rate, most popular tags, top articles
User Activity Report: Exportable table of all users with their engagement metrics
Content Health: Articles approaching expiry, deprecated articles, articles with low engagement
Newsletter Analytics: Open rate, click-through rate of digest emails
8. Notifications & Email System

8.1 In-App Notifications
Real-time notifications via Convex subscriptions. Displayed in a dropdown from the bell icon in the top bar.



8.2 Email Digest Newsletter
Automated newsletter generated using Claude API, sent from the platform's dedicated email address.

8.2.1 Configuration (Admin Panel)
Frequency: Daily or weekly (configurable per user in their preferences)
Send mode: Auto-send on schedule OR generate draft for review before sending (configurable globally by Admin)
Content scope: All published articles from the period, with emphasis on pushed and high-engagement articles

8.2.2 Newsletter Generation Flow
Convex cron job triggers at configured time (e.g., Monday 8 AM for weekly).
System collects all articles published in the period, along with engagement metrics.
Claude API is called with the article data and a prompt to generate an engaging newsletter summary. The prompt includes CLEVR brand voice guidelines.
If 'auto-send' mode: the newsletter is sent immediately to all subscribed users. If 'review' mode: a draft is created in the Admin/Creator dashboard for review and manual send.
Each newsletter is personalized per user based on their interest domains (highlight relevant articles first).

8.2.3 Email Template Structure
Header: CLEVR Knowledge Hub logo, period dates
Highlights Section: 2-3 top articles with curator notes (LLM-written summaries)
By Domain: Articles grouped by domain with brief descriptions
Your Stats: Personal reading streak, engagement count this period
CTA: 'Explore more on Knowledge Hub' button linking to the app
Footer: Preference management link, unsubscribe option
9. Sharing System
The sharing system generates unique, trackable URLs that can be sent to other employees who have access to the platform. Sharing is only available to authenticated users.

9.1 Share Link Generation
User clicks 'Share' on an article detail view.
System generates a unique token and creates a ShareLink record.
A URL is generated in the format: https://hub.clevr.com/shared/[token]
URL is copied to the user's clipboard automatically.
The user's interaction record is updated to 'shared = true', which upgrades their traffic light to gold (if already fully engaged).

9.2 Share Link Resolution
When someone clicks a share link, the system resolves the token, increments the click count on the ShareLink record, and redirects to the article detail view. If the user is not authenticated, they are redirected to login first. Share links are internal-only and require platform authentication.
10. Search & Discovery

10.1 Global Search
A search bar in the top navigation provides full-text search across article titles, descriptions, curator notes, tags, and domain names. Convex's built-in search indexes are used. Results are grouped by type: Articles, Collections, Domains.

10.2 Browse / Explore Page
By Domain: Grid of domain cards. Clicking a domain shows all articles in that domain with filters.
By Tag: Tag cloud or searchable tag list. Clicking a tag shows all articles with that tag across domains.
By Difficulty: Filter tabs: All, Beginner, Intermediate, Expert.
By Template Type: Filter tabs: All, Tutorial, Quick Tip, Deep Dive, Tool Review, External Link.
Sort Options: Newest, Most Popular (engagement), Highest Rated, Trending (recent engagement velocity).

10.3 Filter Combinations
All filters can be combined. For example, a user can browse 'AI' domain + 'Beginner' difficulty + 'Tutorial' template. Filters are reflected in the URL for shareability.
11. Convex API Design
All backend logic runs as Convex functions (queries, mutations, and actions). This section outlines the key function groups.

11.1 Convex Function Groups

articles.ts


interactions.ts


sharing.ts


collections.ts


bookmarks.ts


submissions.ts


users.ts


analytics.ts


gamification.ts


newsletters.ts


admin.ts


11.2 Convex Indexes
The following indexes should be defined on the Convex schema for efficient queries:



11.3 Cron Jobs (Convex Scheduled Functions)

12. Convex Schema Definition
This is the complete Convex schema.ts file for the application. Copy this directly into your Convex project.

Note: This schema is provided as a reference. The actual implementation should be created in the convex/schema.ts file. See Section 15 (Implementation Phases) for the build order.

Key schema design decisions:
Denormalized counts: Article viewCount, likeCount, avgRating, shareCount are denormalized on the article document for fast reads. Updated via mutations on interaction.
Single interaction record: One UserArticleInteraction per user-article pair avoids join complexity and enables efficient traffic-light rendering.
Flexible reactions: Stored as an array of strings on the interaction record, allowing easy addition of new reaction types.
Flat team structure: Teams are simple documents with a managerIds array, no nesting.
Permission roles as array: Users can hold multiple roles. Checked in Convex function authorization logic.
13. Project File Structure

The following file structure follows Next.js 15 App Router conventions with Convex integration.


14. Infrastructure & DevOps

14.1 Docker Compose (Development)
The development environment uses Docker Compose for local development with hot reload. The Convex dev server connects to Convex Cloud.



14.2 Environment Variables


14.3 Deployment
Frontend: Vercel (recommended for Next.js) or self-hosted via Docker
Backend: Convex Cloud (managed serverless)
Auth: Clerk Cloud (Phase 1), Microsoft Entra ID (Phase 2)
Email: Resend or SendGrid
CI/CD: GitHub Actions for automated testing and deployment
15. Implementation Phases
The build is organized into 6 phases, each delivering a functional increment. Each phase should be completed and tested before moving to the next. Phases are designed so that Claude Code can implement them sequentially.

Phase 1: Foundation (Week 1-2)
Core infrastructure, authentication, and basic data model.

Set up Next.js 15 project with App Router, Tailwind CSS, and CLEVR theme.
Configure Convex project and define complete schema.ts.
Integrate Clerk authentication with Convex auth adapter.
Build the app shell: sidebar navigation, top bar, responsive layout.
Implement user creation on first login (Clerk webhook or Convex auth trigger).
Build Admin panel: domain CRUD, team CRUD, job function CRUD, user role management.
Seed initial data: domains, job functions, sample teams.
Deliverable: Authenticated app with navigation, admin can manage domains/teams/users.

Phase 2: Core Content (Week 3-4)
Article creation, display, and basic browsing.

Implement article mutations (create, update, updateStatus).
Build Content Creator article form with all fields (title, URL, description, curator note, domain, tags, difficulty, template type, difficulty, internal/external, estimated read time, expiry date).
Build ArticleCard component with all 5 template variants.
Build ArticleDetail panel/modal with full metadata display.
Implement Explore page with domain browsing, tag filtering, difficulty/template filters.
Implement domain-specific article list pages.
Build global search with Convex search indexes.
Implement article statuses: draft, published, archived.
Deliverable: Content Creators can publish articles. Employees can browse and search.

Phase 3: Engagement System (Week 5-6)
Full interaction tracking, traffic lights, reactions, and sharing.

Implement UserArticleInteraction mutations (click, like, rate, react).
Build TrafficLightRing component with all 4 states (none, orange, green, gold).
Integrate traffic lights into ArticleCard list/grid views.
Build ReactionChips component (Helpful, Mind-blown, Must-read, Practical, Too basic, Too advanced).
Build StarRating component.
Implement engagement level calculation and reading time crediting.
Build sharing system: link generation, token resolution, clipboard copy.
Implement engagement activity display (who engaged, how) in article detail.
Build DifficultyBadge, TemplateBadge, ContentOriginBadge components.
Deliverable: Full engagement loop working. Traffic lights visible. Reactions and sharing functional.

Phase 4: Personalization & Collections (Week 7-8)
User preferences, feed algorithm, bookmarks, collections, onboarding.

Build onboarding wizard (domain selection, job function, difficulty preference, notification prefs).
Implement personalized feed with recommendation algorithm.
Build feed sections: Pushed Banner, Continue Reading, New for You, Popular This Week, From Your Team.
Implement pushed content system (push/unpush, one-per-domain, banner display).
Build article scheduling (scheduledFor + cron job to auto-publish).
Implement bookmarks (toggle, list, separate from likes).
Build collections CRUD (create, add/remove articles, set visibility).
Implement collection validation by Content Creators.
Build article submission workflow (employee submit, creator approve/reject).
Implement article expiry/deprecation (cron job + deprecated status + visual warning).
Deliverable: Personalized experience. Scheduling, collections, submissions all working.

Phase 5: Gamification & Analytics (Week 9-10)
Badges, streaks, leaderboards, and all analytics dashboards.

Implement badge system: define all badges in DB, create checkAndAwardBadges logic.
Implement reading streak tracking (daily check, streak milestones).
Build profile page with badge collection and reading stats.
Build leaderboard page (company-wide, per-domain, per-team, time periods).
Build Content Creator analytics dashboard (per-article metrics, difficulty feedback, content calendar).
Build Manager analytics (team overview, per-member breakdown, domain heatmap, trends).
Build Admin analytics (platform overview, team comparison, content health, user activity export).
Deliverable: Complete gamification and analytics. All user roles have their dashboards.

Phase 6: Notifications & Newsletter (Week 11-12)
In-app notifications, email digests, and LLM-generated newsletters.

Implement Convex notification system (create, list, mark as read).
Build notification bell UI with dropdown and unread count.
Trigger notifications for all events (new articles, badges, submissions, pushed content, etc.).
Set up email service integration (Resend or SendGrid).
Implement newsletter generation Convex action with Claude API.
Build newsletter management UI (review drafts, approve, send, view history).
Implement user notification preferences (digest frequency, in-app toggles).
Set up Convex cron jobs for scheduled articles, expiry checks, newsletter generation, streak resets.
End-to-end testing and polish.
Deliverable: Complete application with all features functional.

Phase 7 (Future): Microsoft Entra ID Migration
Replace Clerk with Microsoft Entra ID (Azure AD) for SSO with the company's Teams/Microsoft 365 infrastructure.

Configure Convex auth adapter for Microsoft Entra ID.
Implement MSAL.js for frontend authentication.
Migrate user identity mapping from Clerk IDs to Entra Object IDs.
Test SSO flow with Teams accounts.
Optionally: Add Teams bot integration for article notifications in Teams channels.
16. Testing Strategy

16.1 Approach
Convex Functions: Unit tests using Convex test framework for all mutations and queries. Test authorization logic, status transitions, and engagement calculations.
Components: React Testing Library for key components (ArticleCard, ReactionChips, TrafficLightRing, StarRating).
Integration: End-to-end flows: article creation → publish → view → engage → share. Submission workflow. Badge earning.
Manual QA: Visual testing of template card variants, responsive layout, onboarding flow.

16.2 Key Test Scenarios
Engagement level correctly calculates based on actions (click only = clicked, click + like = partial, click + like + rate = full, full + share = full with share flag).
Reading time credits correctly at 10%, 50%, and 100% based on engagement level.
Traffic light colors render correctly for all engagement states on cards and detail view.
Article status transitions: only valid transitions are allowed, push logic enforces one-per-domain.
Authorization: employees cannot access creator/manager/admin routes or mutations.
Recommendation algorithm correctly weights domain/tag/role/difficulty/recency factors.
Badge criteria are checked and badges are only awarded once.
Streak increments correctly, resets after missed day.
Newsletter generation produces valid HTML and includes correct articles for the period.
Share links resolve correctly and increment click counts.
17. Open Questions & Future Considerations

17.1 For Later Phases
Internal content creation: A rich text editor for creating original articles directly on the platform (not just external links). Could use a WYSIWYG editor or markdown.
Teams bot integration: Post article notifications directly to Microsoft Teams channels.
Advanced recommendation: Move beyond weighted scoring to a more sophisticated recommendation engine that learns from user behavior over time.
Content commenting: Allow employees to comment on articles (discussion threads).
Reading groups: Organized groups that read and discuss articles together.
Streak freeze: Allow users to 'freeze' their streak during vacation.
Mobile app: React Native or PWA for mobile access.
Export / Reports: PDF/CSV export of analytics for management reporting.
Multi-language: i18n support if CLEVR has offices in multiple countries.

17.2 Performance Considerations
Denormalized counts: Article engagement counts are denormalized. If concurrent updates become an issue, consider Convex's built-in conflict resolution or a periodic aggregation job.
Feed caching: The personalized feed query may become expensive with 250 users and hundreds of articles. Consider pre-computing feed scores periodically.
Notification volume: With 250 users, notification volume should be manageable. If it grows, consider batching or digest-style in-app notifications.


import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      /* ---- CLEVR Brand Colors ---- */
      colors: {
        // Brand palette - use these for custom components
        clevr: {
          "dark-navy":   "#203B4C",
          "deep-teal":   "#163D50",
          "light-gray":  "#EEEFEF",
          "teal-blue":   "#94B8BF",
          "medium-teal": "#7DAAB4",
          "cool-gray":   "#B1BEC4",
          "warm-tan":    "#B9AC8D",
          "coral-pink":  "#EE8D8F",
          "slate-blue":  "#5D7582",
        },

        // Engagement traffic light system
        engagement: {
          none:     "#B1BEC4",
          clicked:  "#9AABB5",
          partial:  "#E8943A",
          full:     "#2DA85F",
          champion: "#EAB308",
        },

        // Article complexity levels
        complexity: {
          beginner:     "#2DA85F",
          intermediate: "#E8943A",
          expert:       "#D94545",
        },

        // Content template accents
        template: {
          tutorial:      "#94B8BF",
          "quick-tip":   "#B9AC8D",
          "deep-dive":   "#163D50",
          "tool-review": "#EE8D8F",
          "external":    "#5D7582",
        },

        // Reaction chips
        chip: {
          helpful:       "#94B8BF",
          "must-read":   "#EE8D8F",
          practical:     "#7DAAB4",
          "mind-blown":  "#B9AC8D",
          "too-basic":   "#E8A87C",
          "too-advanced":"#C49BBB",
        },

        // shadcn/ui semantic tokens (mapped from CSS variables)
        border:      "hsl(var(--border))",
        input:       "hsl(var(--input))",
        ring:        "hsl(var(--ring))",
        background:  "hsl(var(--background))",
        foreground:  "hsl(var(--foreground))",
        primary: {
          DEFAULT:    "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT:    "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT:    "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT:    "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT:    "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT:    "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT:    "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT:    "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          muted:      "hsl(var(--sidebar-muted))",
          accent:     "hsl(var(--sidebar-accent))",
          border:     "hsl(var(--sidebar-border))",
        },
      },

      /* ---- Typography ---- */
      fontFamily: {
        sans: ["Calibri", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        heading: ["Calibri", "Segoe UI", "system-ui", "sans-serif"],
        mono: ["Consolas", "Monaco", "Courier New", "monospace"],
      },

      fontSize: {
        // Map to Clevr brand typography scale
        "heading-xl": ["2.75rem", { lineHeight: "1.2", fontWeight: "700" }],   // 44pt - slide titles
        "heading-lg": ["2.25rem", { lineHeight: "1.25", fontWeight: "700" }],  // 36pt - page titles
        "heading-md": ["1.5rem",  { lineHeight: "1.3", fontWeight: "600" }],   // 24pt - section headers
        "heading-sm": ["1.25rem", { lineHeight: "1.35", fontWeight: "600" }],  // 20pt - sub headers
        "body-lg":    ["1rem",    { lineHeight: "1.6" }],                       // 16pt - body
        "body":       ["0.875rem",{ lineHeight: "1.6" }],                       // 14pt - body
        "caption":    ["0.75rem", { lineHeight: "1.5" }],                       // 12pt - captions
        "tiny":       ["0.625rem",{ lineHeight: "1.4" }],                       // 10pt - fine print
      },

      /* ---- Border Radius (using CSS var for shadcn) ---- */
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },

      /* ---- Shadows ---- */
      boxShadow: {
        "card":       "0 1px 3px rgba(32, 59, 76, 0.08), 0 1px 2px rgba(32, 59, 76, 0.06)",
        "card-hover": "0 4px 12px rgba(32, 59, 76, 0.12), 0 2px 4px rgba(32, 59, 76, 0.08)",
        "sidebar":    "2px 0 8px rgba(32, 59, 76, 0.15)",
        "chip":       "0 1px 2px rgba(32, 59, 76, 0.1)",
        "champion":   "0 0 12px rgba(234, 179, 8, 0.4)",
      },

      /* ---- Spacing ---- */
      spacing: {
        "sidebar": "16rem",    // 256px sidebar width
        "sidebar-collapsed": "4.5rem", // 72px collapsed
      },

      /* ---- Animations ---- */
      keyframes: {
        "ring-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(234, 179, 8, 0.4)" },
          "50%":      { boxShadow: "0 0 12px 4px rgba(234, 179, 8, 0.2)" },
        },
        "chip-pop": {
          "0%":   { transform: "scale(1)" },
          "50%":  { transform: "scale(1.15)" },
          "100%": { transform: "scale(1)" },
        },
        "streak-fire": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%":      { transform: "translateY(-2px)" },
        },
        "badge-earn": {
          "0%":   { transform: "scale(0) rotate(-180deg)", opacity: "0" },
          "60%":  { transform: "scale(1.2) rotate(10deg)", opacity: "1" },
          "100%": { transform: "scale(1) rotate(0deg)", opacity: "1" },
        },
        "fade-in": {
          "0%":   { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "ring-pulse":  "ring-pulse 2s ease-in-out infinite",
        "chip-pop":    "chip-pop 0.3s ease-out",
        "streak-fire": "streak-fire 1s ease-in-out infinite",
        "badge-earn":  "badge-earn 0.6s ease-out",
        "fade-in":     "fade-in 0.3s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;


/* ============================================
   CLEVR Knowledge Hub - Brand Theme
   Tailwind CSS Custom Properties & Base Styles
   ============================================ */

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* ---- CLEVR Brand Colors ---- */
    --clevr-dark-navy: 32 59 76;        /* #203B4C - Primary dark background */
    --clevr-deep-teal: 22 61 80;        /* #163D50 - Secondary dark */
    --clevr-light-gray: 238 239 239;    /* #EEEFEF - Light backgrounds */
    --clevr-teal-blue: 148 184 191;     /* #94B8BF - Primary accent */
    --clevr-medium-teal: 125 170 180;   /* #7DAAB4 - Secondary accent */
    --clevr-cool-gray: 177 190 196;     /* #B1BEC4 - Muted text */
    --clevr-warm-tan: 185 172 141;      /* #B9AC8D - Warm accent */
    --clevr-coral-pink: 238 141 143;    /* #EE8D8F - Important emphasis */
    --clevr-slate-blue: 93 117 130;     /* #5D7582 - Neutral accent */

    /* ---- Semantic Design Tokens (shadcn/ui compatible) ---- */
    --background: 0 0% 100%;
    --foreground: 210 41% 21%;                    /* dark-navy */

    --card: 0 0% 100%;
    --card-foreground: 210 41% 21%;

    --popover: 0 0% 100%;
    --popover-foreground: 210 41% 21%;

    --primary: 193 17% 66%;                       /* teal-blue */
    --primary-foreground: 0 0% 100%;

    --secondary: 200 8% 93%;                      /* light-gray */
    --secondary-foreground: 210 41% 21%;

    --muted: 200 8% 93%;
    --muted-foreground: 200 15% 50%;              /* slate-blue range */

    --accent: 200 8% 93%;
    --accent-foreground: 210 41% 21%;

    --destructive: 0 68% 74%;                     /* coral-pink */
    --destructive-foreground: 0 0% 100%;

    --border: 200 12% 85%;
    --input: 200 12% 85%;
    --ring: 193 17% 66%;                          /* teal-blue */

    --radius: 0.5rem;

    /* ---- Engagement Traffic Light Colors ---- */
    --engagement-none: 200 12% 75%;               /* gray */
    --engagement-clicked: 200 12% 75%;            /* gray outline */
    --engagement-partial: 30 90% 55%;             /* orange */
    --engagement-full: 145 63% 42%;               /* green */
    --engagement-champion: 43 96% 56%;            /* gold */

    /* ---- Complexity Level Colors ---- */
    --complexity-beginner: 145 63% 42%;           /* green */
    --complexity-intermediate: 30 90% 55%;        /* orange */
    --complexity-expert: 0 68% 55%;               /* red */

    /* ---- Template Accent Colors ---- */
    --template-tutorial: 193 17% 66%;             /* teal-blue */
    --template-quick-tip: 39 24% 64%;             /* warm-tan */
    --template-deep-dive: 198 57% 20%;            /* deep-teal */
    --template-tool-review: 359 76% 74%;          /* coral-pink */
    --template-external-link: 204 17% 44%;        /* slate-blue */

    /* ---- Reaction Chip Colors ---- */
    --chip-helpful: 193 17% 66%;                  /* teal-blue */
    --chip-must-read: 359 76% 74%;                /* coral-pink */
    --chip-practical: 193 22% 60%;                /* medium-teal */
    --chip-mind-blown: 39 24% 64%;                /* warm-tan */
    --chip-too-basic: 22 72% 70%;
    --chip-too-advanced: 290 30% 67%;

    /* ---- Sidebar ---- */
    --sidebar-background: 210 41% 21%;            /* dark-navy */
    --sidebar-foreground: 0 0% 100%;
    --sidebar-muted: 193 17% 66%;                 /* teal-blue */
    --sidebar-accent: 198 57% 20%;                /* deep-teal */
    --sidebar-border: 198 57% 25%;
  }

  /* Dark mode - adjust if needed later */
  .dark {
    --background: 210 41% 21%;
    --foreground: 200 8% 93%;

    --card: 198 57% 20%;
    --card-foreground: 200 8% 93%;

    --popover: 198 57% 20%;
    --popover-foreground: 200 8% 93%;

    --primary: 193 17% 66%;
    --primary-foreground: 210 41% 21%;

    --secondary: 198 57% 25%;
    --secondary-foreground: 200 8% 93%;

    --muted: 198 57% 25%;
    --muted-foreground: 200 12% 75%;

    --accent: 198 57% 25%;
    --accent-foreground: 200 8% 93%;

    --destructive: 0 68% 74%;
    --destructive-foreground: 0 0% 100%;

    --border: 198 57% 30%;
    --input: 198 57% 30%;
    --ring: 193 17% 66%;
  }
}

@layer base {
  * {
    @apply border-border;
  }

  body {
    @apply bg-background text-foreground;
    font-family: 'Calibri', 'Segoe UI', system-ui, -apple-system, sans-serif;
  }

  /* Smoother font rendering */
  body {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
}

/* ============================================
   CLEVR Component Utilities
   ============================================ */

@layer components {
  /* Traffic light engagement rings */
  .ring-engagement-none {
    @apply ring-2 ring-gray-300 ring-offset-2;
  }
  .ring-engagement-clicked {
    @apply ring-2 ring-gray-400 ring-offset-2 ring-opacity-50;
  }
  .ring-engagement-partial {
    @apply ring-2 ring-offset-2;
    --tw-ring-color: rgb(var(--engagement-partial));
  }
  .ring-engagement-full {
    @apply ring-2 ring-offset-2;
    --tw-ring-color: rgb(var(--engagement-full));
  }
  .ring-engagement-champion {
    @apply ring-2 ring-offset-2;
    --tw-ring-color: rgb(var(--engagement-champion));
    box-shadow: 0 0 8px rgba(var(--engagement-champion), 0.4);
  }

  /* Complexity dots */
  .dot-beginner {
    @apply w-2.5 h-2.5 rounded-full;
    background-color: rgb(var(--complexity-beginner));
  }
  .dot-intermediate {
    @apply w-2.5 h-2.5 rounded-full;
    background-color: rgb(var(--complexity-intermediate));
  }
  .dot-expert {
    @apply w-2.5 h-2.5 rounded-full;
    background-color: rgb(var(--complexity-expert));
  }

  /* Template accent bars (left border on cards) */
  .accent-tutorial {
    @apply border-l-4;
    border-left-color: rgb(var(--template-tutorial));
  }
  .accent-quick-tip {
    @apply border-l-4;
    border-left-color: rgb(var(--template-quick-tip));
  }
  .accent-deep-dive {
    @apply border-l-4;
    border-left-color: rgb(var(--template-deep-dive));
  }
  .accent-tool-review {
    @apply border-l-4;
    border-left-color: rgb(var(--template-tool-review));
  }
  .accent-external-link {
    @apply border-l-4;
    border-left-color: rgb(var(--template-external-link));
  }
}

/**
 * CLEVR Knowledge Hub - Brand Constants
 *
 * Single source of truth for brand values used in code.
 * For Tailwind classes, use the clevr-* prefix (e.g., bg-clevr-dark-navy).
 * For inline styles or charts, import from here.
 */

// ---- Brand Colors (hex) ----
export const CLEVR_COLORS = {
  darkNavy:   "#203B4C",
  deepTeal:   "#163D50",
  lightGray:  "#EEEFEF",
  white:      "#FFFFFF",
  tealBlue:   "#94B8BF",
  mediumTeal: "#7DAAB4",
  coolGray:   "#B1BEC4",
  warmTan:    "#B9AC8D",
  coralPink:  "#EE8D8F",
  slateBlue:  "#5D7582",
} as const;

// ---- Engagement Levels ----
export const ENGAGEMENT_LEVELS = {
  none:     { label: "Not opened",  color: "#B1BEC4", ringClass: "ring-engagement-none",     readCredit: 0   },
  clicked:  { label: "Clicked",     color: "#9AABB5", ringClass: "ring-engagement-clicked",  readCredit: 0.1 },
  partial:  { label: "Engaged",     color: "#E8943A", ringClass: "ring-engagement-partial",  readCredit: 0.5 },
  full:     { label: "Fully rated", color: "#2DA85F", ringClass: "ring-engagement-full",     readCredit: 1.0 },
  champion: { label: "Champion",    color: "#EAB308", ringClass: "ring-engagement-champion", readCredit: 1.0 },
} as const;

export type EngagementLevel = keyof typeof ENGAGEMENT_LEVELS;

// ---- Complexity Levels ----
export const COMPLEXITY_LEVELS = {
  beginner:     { label: "Beginner",     color: "#2DA85F", dotClass: "dot-beginner"     },
  intermediate: { label: "Intermediate", color: "#E8943A", dotClass: "dot-intermediate" },
  expert:       { label: "Expert",       color: "#D94545", dotClass: "dot-expert"       },
} as const;

export type ComplexityLevel = keyof typeof COMPLEXITY_LEVELS;

// ---- Content Templates ----
export const TEMPLATES = {
  tutorial:     { label: "Tutorial",      icon: "BookOpen",     accentClass: "accent-tutorial",      color: "#94B8BF" },
  quickTip:     { label: "Quick Tip",     icon: "Zap",          accentClass: "accent-quick-tip",     color: "#B9AC8D" },
  deepDive:     { label: "Deep Dive",     icon: "BookMarked",   accentClass: "accent-deep-dive",     color: "#163D50" },
  toolReview:   { label: "Tool Review",   icon: "Star",         accentClass: "accent-tool-review",   color: "#EE8D8F" },
  externalLink: { label: "External Link", icon: "ExternalLink", accentClass: "accent-external-link", color: "#5D7582" },
} as const;

export type TemplateType = keyof typeof TEMPLATES;

// ---- Reaction Chips ----
export const REACTION_CHIPS = {
  helpful:     { label: "Helpful",      icon: "ThumbsUp",   color: "#94B8BF", bgClass: "bg-chip-helpful"      },
  mustRead:    { label: "Must-read",    icon: "Star",        color: "#EE8D8F", bgClass: "bg-chip-must-read"    },
  practical:   { label: "Practical",    icon: "Wrench",      color: "#7DAAB4", bgClass: "bg-chip-practical"    },
  mindBlown:   { label: "Mind-blown",   icon: "Lightbulb",   color: "#B9AC8D", bgClass: "bg-chip-mind-blown"  },
  tooBasic:    { label: "Too Basic",    icon: "ArrowDown",   color: "#E8A87C", bgClass: "bg-chip-too-basic"    },
  tooAdvanced: { label: "Too Advanced", icon: "ArrowUp",     color: "#C49BBB", bgClass: "bg-chip-too-advanced" },
} as const;

export type ReactionChipType = keyof typeof REACTION_CHIPS;

// ---- Default Domains ----
export const DEFAULT_DOMAINS = [
  { name: "Development",     slug: "development",     icon: "Code",         color: "#94B8BF" },
  { name: "CSS / UI / UX",   slug: "css-ui-ux",       icon: "Palette",      color: "#EE8D8F" },
  { name: "Testing",         slug: "testing",          icon: "TestTube",     color: "#7DAAB4" },
  { name: "AI / ML",         slug: "ai-ml",            icon: "Brain",        color: "#B9AC8D" },
  { name: "DevOps / Platform", slug: "devops-platform", icon: "Server",     color: "#5D7582" },
  { name: "Management",      slug: "management",       icon: "Users",        color: "#203B4C" },
] as const;

// ---- Badges ----
export const BADGES = {
  first_open:       { label: "First Steps",      description: "Open your first article",                  icon: "BookOpen"  },
  first_full:       { label: "Engaged Reader",   description: "Complete a full engagement (green ring)",   icon: "CheckCircle" },
  first_share:      { label: "Champion Sharer",  description: "Share your first article",                  icon: "Share2"    },
  streak_7:         { label: "Streak Starter",   description: "7-day reading streak",                      icon: "Flame"     },
  streak_30:        { label: "Streak Master",    description: "30-day reading streak",                     icon: "Flame"     },
  streak_100:       { label: "Streak Legend",     description: "100-day reading streak",                    icon: "Trophy"    },
  all_domains:      { label: "Domain Explorer",  description: "Read in every domain",                      icon: "Compass"   },
  rate_50:          { label: "Feedback Guru",    description: "Rate 50 articles",                           icon: "Star"      },
  playlist_starred: { label: "Curator's Pick",   description: "Playlist starred by content creator",       icon: "Award"     },
  read_100:         { label: "Bookworm",         description: "Open 100 articles",                          icon: "Library"   },
  share_25:         { label: "Top Contributor",  description: "Share 25 articles",                          icon: "Share"     },
  expert_20:        { label: "Expert Seeker",    description: "Read 20 expert-level articles",              icon: "GraduationCap" },
  beginner_20:      { label: "Quick Learner",    description: "Read 20 beginner-level articles",            icon: "Rocket"    },
  all_complexity:   { label: "Well Rounded",     description: "10+ articles at each complexity level",      icon: "Target"    },
} as const;

export type BadgeId = keyof typeof BADGES;

// ---- Chart Colors (for recharts/analytics) ----
export const CHART_COLORS = [
  CLEVR_COLORS.tealBlue,
  CLEVR_COLORS.coralPink,
  CLEVR_COLORS.warmTan,
  CLEVR_COLORS.mediumTeal,
  CLEVR_COLORS.slateBlue,
  CLEVR_COLORS.darkNavy,
  CLEVR_COLORS.coolGray,
  CLEVR_COLORS.deepTeal,
];