# CLEVR Knowledge Hub - Employee User Guide

Welcome to the CLEVR Knowledge Hub! This guide covers everything you need to know as an Employee to browse, engage with, and share knowledge articles across your organization.

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Onboarding](#onboarding)
3. [Dashboard (Home)](#dashboard-home)
4. [Exploring Articles](#exploring-articles)
5. [Reading an Article](#reading-an-article)
6. [Engagement Features](#engagement-features)
7. [Bookmarks](#bookmarks)
8. [Collections](#collections)
9. [Learning Paths (101s)](#learning-paths-101s)
10. [My Tasks](#my-tasks)
11. [History](#history)
12. [Leaderboard](#leaderboard)
13. [Profile & Preferences](#profile--preferences)
14. [Submitting Articles](#submitting-articles)
15. [Sharing Articles](#sharing-articles)
16. [Notifications](#notifications)
17. [In-App Feedback](#in-app-feedback)
18. [Global Search](#global-search)

---

## Getting Started

### Signing In

1. Navigate to the CLEVR Knowledge Hub URL provided by your organization.
2. Click **Sign In** on the landing page.
3. Enter your email and password on the sign-in page.
4. You will be redirected to your personalized dashboard.

![Sign In Page](screenshots/sign-in.png)

### First-Time Login

On your first login, CLEVR automatically creates your user account and launches the **Onboarding Wizard** to personalize your experience.

---

## Onboarding

The onboarding wizard is a 5-step process that tailors your content feed to your interests and role.

### Step 1: Welcome
A brief introduction to CLEVR Knowledge Hub. Click **Next** to proceed.

### Step 2: Select Your Job Function
Choose the job function that best describes your role (e.g., Frontend Developer, QA Engineer, Project Manager, etc.).

### Step 3: Choose Your Domains
Select 1 to 5 knowledge domains that interest you. Domains are grouped by category with descriptions to help you understand each one, and displayed in a scrollable container for easy browsing. Available domains include:
- Development
- CSS / UI / UX
- Testing
- AI / ML
- DevOps / Platform
- Architecture
- Accessibility
- Performance
- Management

Selected domains influence your personalized feed recommendations.

### Step 4: Preferred Difficulty
Select your preferred content difficulty level:
- **Beginner** - Getting started
- **Intermediate** - Some experience
- **Expert** - Advanced topics

### Step 5: Email Preferences
Choose how often you'd like email digests:
- **Daily digest** - Summary every morning
- **Weekly digest** - Curated roundup each Monday
- **No emails** - Check the app directly

Click **Get Started** to complete onboarding and access your dashboard.

---

## Dashboard (Home)

The Dashboard is your personalized home page with curated content in a modern bento grid layout.

![Dashboard](screenshots/employee-dashboard.png)

### Welcome Header
Displays a personalized greeting with your name and a subtitle.

### Highlighted Section (Bento Grid)

The dashboard uses a **bento grid layout** to showcase featured content:

- **Hero card** (large, left side): A prominent article card with a full cover image overlay, gradient background, domain/difficulty/template badges, title, read time, and like count. Includes a bookmark button overlay.
- **Compact sidebar cards** (right side): Up to 3 stacked article cards with a thumbnail, title, domain pill, and metadata. These provide quick access to additional highlighted articles.
- **Overflow grid**: If there are more highlighted articles, they appear in a standard 3-column grid below the hero section.

### Continue Learning

A horizontally scrollable section showing **learning paths you're currently working on**. Each card displays:
- Learning path name and domain badge
- Progress bar with completion stats (e.g., "1/3 completed")
- Estimated duration

This section only appears if you have learning paths in progress.

### For You

A second bento grid section with content recommended based on your interest domains and difficulty preferences.

### What Your Team is Reading

Articles your team members have recently engaged with, displayed in a standard 3-column grid.

### Interacting with the Dashboard

- **Click any article card** to open the Article Detail modal.
- **Bookmark articles** by clicking the bookmark icon on cards.
- Each article card shows: title, domain badge (color-coded), difficulty badge, template type, estimated read time, and engagement stats.

---

## Exploring Articles

The Explore page lets you browse all published articles with powerful filtering.

![Explore Page](screenshots/explore.png)

### Filters

The filter bar at the top provides four dropdowns:

| Filter | Options |
|--------|---------|
| **Domain** | All Domains, or select a specific domain |
| **Difficulty** | All Levels, Beginner, Intermediate, Expert |
| **Template Type** | All Types, Tutorial, Quick Tip, Tool Review, Article, Podcast, Video, Newsletter |
| **Sort** | Newest, Most Popular, Highest Rated |

Click **Clear Filters** (X icon) to reset all filters.

### Featured 101s
At the top of the Explore page, a **Featured 101s** section highlights popular learning paths. This gives you quick access to structured learning journeys without navigating to the Learning Paths page.

### Suggest Content
A **"Suggest Content"** button is available on the Explore page, allowing you to suggest articles directly. Provide a URL and optional notes, and a content creator will review your submission.

### Domain Cards
When no domain filter is active, a grid of domain cards appears showing each domain's name, icon, and article count. Click a card to filter by that domain. Each domain card includes a **subscribe/unsubscribe bell icon** that lets you follow or unfollow domains. Subscribing to a domain adds it to your "My Categories" section in the sidebar for quick access.

When viewing a domain-specific page, **curator avatars** are displayed to show who curates content for that domain.

### Article Grid
Articles are displayed in a responsive grid (1-3 columns depending on screen size). Each card shows:
- **Title** (2-line clamp)
- **Description** (2-line clamp)
- **Domain badge** with color-coded left border
- **Difficulty badge** (green = Beginner, orange = Intermediate, red = Expert)
- **Template type badge**
- **Relative publication date** (e.g., "2 days ago", "3 weeks ago")
- **Estimated read time** and **view count**
- **Bookmark button** (appears on hover)
- **Cover image** (if available)

Click any article card to open the Article Detail modal.

---

## Reading an Article

When you click an article card, the **Article Detail modal** opens with full information and engagement tools.

![Article Detail](screenshots/article-detail.png)

### Article Detail Modal

The modal contains:

1. **Header badges**: Domain pill, difficulty badge, template type badge, and your engagement traffic-light ring indicator
2. **Title**: Full article title
3. **Metadata**: Publication date, estimated read time, internal content flag
4. **Cover image**: Hero image if available
5. **Curator note**: A highlighted quote from the content creator explaining why the article is worth reading
6. **Description**: Full article summary
7. **Tags**: Topic tags applied to the article

### Action Buttons

- **Read Article** (primary button) - Opens the article URL in a new tab and records your click
- **Like** (heart icon) - Toggle like on/off
- **Share** (share icon) - Copies a shareable link to your clipboard with a toast confirmation
- **Overflow menu** (three-dot icon) - Opens a dropdown with additional actions:
  - **Bookmark** - Save or unsave the article
  - **Mark as Read** - Explicitly mark as read without full engagement (visible to managers)
  - **Add to Collection** - Add to one of your collections
  - **Report a Problem** - Flag content issues (see below)
- **Copy for VCD** - Available when viewing an article within a learning path context, copies article details formatted for VCD use

### Community Rating

Below the action buttons, the article's community star rating and total rating count are displayed.

### Post-Read Engagement

After you click **Read Article** and return to the modal, a **post-read engagement section** appears:

- **Rate this article** - A 5-star picker to rate the article
- **Top Reactions** - Emoji reaction chips for specific feedback (Helpful, Must-read, Practical, Mind-blown, Too Basic, Too Advanced)
- **Text feedback** - A free-text area that appears after you give a rating, for additional comments

This section only appears after you have opened the article, encouraging engagement after reading.

### Content Flagging

From the overflow menu, select **Report a Problem** to flag content that is outdated, incorrect, or contains broken links. A dialog opens where you can select the problem type, severity, and provide a description. Reports are sent to the content creators and curators responsible for that domain.

---

## Engagement Features

CLEVR tracks your engagement with articles through a **traffic light ring** system that reflects your interaction depth.

### Engagement Levels

| Level | Color | How to Achieve | Reading Time Credit |
|-------|-------|----------------|-------------------|
| **None** | Gray | No interaction | 0% |
| **Clicked** | Light teal | Clicked "Read Article" | 10% |
| **Partial** | Orange | Liked OR added reactions | 50% |
| **Full** | Green | Liked AND rated | 100% |

### Star Rating
Rate articles from 1-5 stars. The modal shows your rating alongside the article's average rating and total rating count. Rating an article (combined with liking) achieves "Full" engagement.

### Reaction Chips
Express specific feedback with emoji reaction chips:
- **Helpful** - General positive feedback
- **Must-read** - Strongly recommended
- **Practical** - Directly applicable content
- **Mind-blown** - Surprising or innovative
- **Too Basic** - Content below your level
- **Too Advanced** - Content above your level

Each reaction chip shows how many other users selected it. You can toggle reactions on/off.

### Mark as Read
You can explicitly mark articles as "read" using the **Mark as Read** button (BookCheck icon) on the article detail page, even without achieving full engagement. This is useful for tracking articles you have reviewed but do not wish to rate or react to. Your manager can see which articles you have marked as read in the assignments table.

### Engagement Activity
Below reactions, you can see who else has engaged with the article and their engagement levels.

---

## Bookmarks

Save articles for later reading on the Bookmarks page.

![Bookmarks](screenshots/bookmarks.png)

### Saving a Bookmark
- **From the Explore page**: Hover over an article card and click the bookmark icon
- **From the Article Detail modal**: The bookmark button is available in the actions area

### Bookmarks Page
- Navigate to **Bookmarks** in the sidebar. An **unread badge** on the Bookmarks nav item shows the count of unread bookmarked articles.
- Bookmarks are displayed using the same **ArticleCard UI** as the Explore page for a consistent experience
- **Filter tabs** at the top let you filter bookmarks by status: **All**, **Unread**, or **Read**
- A **hide-read toggle** is available to quickly filter out already-read bookmarks
- Each bookmark card shows: title, description, domain badge, difficulty badge, read time, view count, and cover image
- Click a card to open the Article Detail modal
- Click the **bookmark icon** on a card to remove the bookmark

### Learning Path Bookmarks
At the bottom of the Bookmarks page, a **Learning Path Bookmarks** section displays any learning paths (101s) you have bookmarked. This lets you save interesting learning paths for later and access them quickly from one place.

---

## Collections

Collections are personal playlists that let you organize articles by theme.

![Collections](screenshots/collections.png)

### Creating a Collection
1. Navigate to **Collections** in the sidebar
2. Click **Create Collection**
3. Fill in:
   - **Name** (required) - e.g., "React Best Practices"
   - **Description** (optional) - What the collection is about
   - **Visibility**: Private (only you) or Public (everyone)
4. Click **Create**

### Tabs
- **My Collections** - Collections you've created
- **Discover** - Public collections from other users

### Managing Collections
- **Expand/collapse** a collection by clicking its header
- View articles within a collection with title, difficulty, and read time
- **Open article** via the external link icon
- **Remove article** from your collection via the X icon (owner only)
- **Delete collection** via the trash icon with confirmation dialog
- **Promote to Learning Path** - Click the **"Promote to Learning Path"** button on a collection to convert it into a structured learning path. A domain selector dialog will appear so you can assign the appropriate domain to the new learning path.

### Adding Articles to Collections
From the Article Detail modal, click **Add to Collection** to add the current article to any of your collections.

### Visibility Options
| Visibility | Who Can See |
|-----------|-------------|
| Private | Only you |
| Public | All users in the Discover tab |
| Validated | Approved by a content creator (set by creators) |

---

## Learning Paths (101s)

Learning Paths are curated, step-by-step learning journeys organized by domain. They provide structured guidance to help you build expertise in specific topics.

![Learning Paths](screenshots/101s.png)

### Assigned to Me

At the top of the Learning Paths page, an **"Assigned to Me"** section displays any learning paths that your manager has assigned to you. Each assigned path shows:
- **Path name** and **description**
- **Due date** (if set by your manager)
- **Your progress** toward completion

This section helps you prioritize manager-assigned learning before browsing other paths.

### Browsing Learning Paths

Navigate to **Learning Paths** in the sidebar to view all active learning paths.

- **Filter by domain** using the domain buttons at the top of the page
- Each learning path card shows:
  - **Name** and **description**
  - **Domain badge** (color-coded)
  - **Number of articles** in the path
  - **Estimated duration** to complete
  - **Completion count** (how many users have finished it)
  - **Progress bar** showing your completion status for the path
  - **"NEW" badge** if the path was created within the last 7 days
  - **Cover image** (if available)
  - **Bookmark button** - Save the learning path for later (appears in your Bookmarks page under Learning Path Bookmarks)
- Click a card to open the learning path detail page

### Learning Path Detail Page

![Learning Path Detail](screenshots/101-detail.png)

The detail page provides a full overview of the path and your progress through it:

- **Header**: Path name, domain badge, and description
- **Bookmark button**: Save this learning path for later access from your Bookmarks page
- **Subscribe bell**: Click the bell icon to subscribe to updates for this learning path
- **Creator name**: Who curated the learning path
- **Progress bar**: Shows your completion status (e.g., "1 / 3 completed (33%)")
- **Stats ribbon** (4 cards): Articles count, estimated duration, total completions, and your progress percentage
- **Social proof banner**: Shows what percentage of users in your role have completed the path (e.g., "X% of Consultants have completed this path")

### Working Through a Learning Path

Each article in the path is displayed in order with the following details:

- **Status icon** (left side):
  - Circle = Not started
  - Play = In progress
  - Checkmark = Completed
- **Order number** - The article's position in the sequence
- **Title** and **description**
- **Curator note** (if any, in italics) - Guidance from the path creator on why this article matters
- **Estimated read time** and **difficulty badge** (Beginner, Intermediate, Expert)
- **Open link button** - Opens the article URL in a new tab
- **Done / Undo button** - Mark items as completed or revert

### Tracking Your Progress

- Click the **open link icon** on an article to open it in a new tab. This automatically marks the article as "in progress."
- Click **Done** to mark an item as completed. A **rate-and-complete dialog** may appear, allowing you to rate the article and leave a comment as part of completion.
- **Undo button**: If you accidentally mark a step as completed, click the undo button to revert the step to its previous status.
- **"Copy for VCD"** button is available on each article within a learning path, allowing you to copy article details for VCD use.
- Progress is tracked per-user and persists across sessions, so you can pick up right where you left off.

---

## My Tasks

The My Tasks page provides a centralized view of all learning resources assigned to you by your manager.

![My Tasks](screenshots/my-tasks.png)

### Overview Cards

Four summary cards at the top show your assignment status at a glance:

| Card | Description |
|------|-------------|
| **Total** | Total number of resources assigned to you |
| **In Progress** | Assignments you've started but not completed |
| **Completed** | Assignments you've finished |
| **Overdue** | Assignments past their due date |

### Status Filter Tabs

Filter your assignments by status: **All**, **Assigned**, **In Progress**, **Completed**, **Overdue**.

### Task Cards

Each assignment card shows:
- **Title** (linked to the resource)
- **Resource type badge** (Article or Learning Path)
- **Status badge** (color-coded: blue=Assigned, yellow=In Progress, green=Completed, red=Overdue)
- **Assigner name** and **due date** (highlighted red if overdue)
- **Notes** from your manager (if any)
- **Action buttons**: Open the resource, Start or Complete the assignment

Assignment statuses progress as follows: **Assigned** → **In Progress** → **Completed** (or **Overdue** if the due date has passed).

---

## History

The History page provides a complete view of your engagement activity with articles.

![History](screenshots/history.png)

### Statistics Card

A **Statistics card** with a time period filter appears at the top of the page. Use the filter to switch between **This Week**, **This Month**, and **All Time** views. The statistics card shows monthly and yearly engagement stats along with a domain breakdown chart/visualization so you can see which domains you engage with most.

### Overview Stats

Three stat cards appear at the top of the page:

| Stat | Description |
|------|-------------|
| **Articles Engaged** | Total number of articles you have interacted with |
| **Full Engagements** | Articles where you achieved full engagement (liked and rated) |
| **Avg Rating Given** | Your average star rating across all rated articles |

### Browsing Your History

- Use the **search bar** to filter history entries by article title or domain name
- **Tab filters** let you narrow by engagement status:
  - **All** - Every interaction
  - **Completed** - Fully engaged articles
  - **In Progress** - Articles you've started but not completed
  - **Rated** - Articles you've given a star rating

### History Entries

Each history entry displays:

- **Traffic light engagement ring** (indicating your engagement level)
- **Article title**
- **Domain badge** (color-coded)
- **Read time**
- **Star rating** (if you gave one)
- **Date** of interaction
- **Engagement level badge**

Click any entry to open the article detail modal. Entries are sorted by most recent activity first.

---

## Leaderboard

The Leaderboard gamifies learning engagement with rankings and scoring. All users are visible on the leaderboard by default.

![Leaderboard](screenshots/leaderboard.png)

### Filters

| Filter | Options |
|--------|---------|
| **Period** | This Week, This Month, All Time |
| **Domain** | All Domains, or specific domain |
| **Scope** (tabs) | Company-wide, Team only |

### Scoring System

| Action | Points |
|--------|--------|
| Full engagement (liked + rated) | +3 |
| Partial engagement (liked or reacted) | +1 |
| Share | +1 |

**Streak multipliers**:
- 7+ day streak: 1.1x multiplier
- 30+ day streak: 1.25x multiplier

### Table Columns
- **Rank** - Position (top 3 get medal icons: gold, silver, bronze)
- **User** - Name (your row is highlighted)
- **Score** - Total points
- **Streak** - Consecutive reading days (flame icon)
- **Articles** - Number of articles engaged with

---

## Profile & Preferences

The Profile page shows your reading stats, badges, and lets you update preferences.

![Profile](screenshots/profile.png)

### Profile Header
- Your avatar, name, email
- Role badges (Employee, Content Creator, Manager, Admin)
- Current streak count with flame icon

### Reading Stats
Four stat cards:
- **Articles Read** - Total articles you've engaged with
- **Minutes Credited** - Total reading time credits earned
- **Day Streak** - Current consecutive reading day count
- **Fully Rated** - Articles where you achieved full engagement

Below, an engagement level breakdown shows counts per level (Not opened, Clicked, Engaged, Fully rated).

### Badges
CLEVR awards 14 achievement badges:

| Badge | How to Earn |
|-------|-------------|
| First Steps | Open your first article |
| Engaged Reader | Complete a full engagement (green ring) |
| Champion Sharer | Share your first article |
| Streak Starter | 7-day reading streak |
| Streak Master | 30-day reading streak |
| Streak Legend | 100-day reading streak |
| Domain Explorer | Read in every domain |
| Feedback Guru | Rate 50 articles |
| Curator's Pick | Playlist starred by content creator |
| Bookworm | Open 100 articles |
| Top Contributor | Share 25 articles |
| Expert Seeker | Read 20 expert-level articles |
| Quick Learner | Read 20 beginner-level articles |
| Well Rounded | 10+ articles at each complexity level |

Earned badges are shown in full color; unearned badges appear grayed out. Unearned badges now display **progress bars** indicating how close you are to earning them (e.g., "15/50 articles rated" for the Feedback Guru badge).

### Subscriptions

The Subscriptions section of your profile manages your domain and learning path subscriptions with granular channel controls:

- **Domains** and **Learning Paths** are listed separately
- Each subscription shows:
  - **Name** of the domain or learning path
  - **In-App toggle** - Enable/disable in-app notifications for updates
  - **Email toggle** - Enable/disable email notifications for updates
  - **Unsubscribe button** - Remove the subscription entirely
- **Add Subscription** button opens a dialog where you can subscribe to additional domains or learning paths and choose which notification channels to enable

### Editable Preferences
- **Display Name** - Change your visible name
- **Interest Domains** - Toggle domains on/off (pill buttons)
- **Job Functions** - Toggle job functions on/off
- **Preferred Difficulty** - Beginner / Intermediate / Expert dropdown
- **Per-Domain Difficulty** - Set different difficulty preferences for each of your interest domains individually (e.g., Expert in Development, Beginner in AI/ML). A dropdown appears for each selected interest domain, allowing you to receive tailored recommendations that match your expertise level in each specific area.
- **Email Digest Frequency** - Daily / Weekly / None

Click **Save Changes** to persist updates.

---

## Submitting Articles

As an Employee, you can suggest articles for content creators to review and potentially add to the platform.

### How to Submit
Article submissions can be made through the platform's submission feature. Provide:
- **URL** of the article you're recommending
- **Note** (optional) explaining why it's worth sharing
- **Suggested Domain** (optional) where the article fits best

Once submitted, a content creator will review your submission and either approve or reject it with a review note.

---

## Sharing Articles

Share articles with colleagues via tokenized share links.

### How to Share
1. Open an article via the Article Detail modal
2. Click the **Share** button (share icon)
3. A unique share link is generated and copied to your clipboard
4. Share the link with colleagues

### Share Link Tracking
Each share link has a unique token. When someone clicks your share link, the click is tracked and contributes to your leaderboard score.

---

## Notifications

The notification system keeps you informed about platform activity.

### Notification Bell
- Located in the top bar (header)
- Shows a badge with unread count when you have new notifications
- Click to open the notification dropdown

### Notification Actions
- **Mark as read** - Dismiss individual notifications
- **Mark all as read** - Clear all unread notifications
- **Click a notification** - Navigate to the related content

---

## In-App Feedback

CLEVR includes a built-in feedback system to help improve the platform continuously.

### Feedback Widget
A persistent **floating feedback button** appears in the bottom-right corner of every page. Click it to open the feedback dialog.

### Submitting Feedback
In the feedback dialog, you can submit:
- **Category**: Choose from Bug, Suggestion, or Question
- **Description**: A free-text field where you can explain your feedback in detail

### What Happens Next
Your feedback submissions are sent to platform administrators for review. Admins can track, prioritize, and resolve feedback items. This is the best way to report issues, request new features, or ask questions about the platform.

---

## Global Search

The global search in the top bar lets you quickly find articles across all domains.

### How to Search
1. Click the search icon in the top bar
2. Type your search query
3. Results are filtered by article title with domain and status filters
4. Click a result to navigate directly to the article page (`/articles/{id}`) for the full reading experience

---

## Navigation

The sidebar provides quick access to all sections:

| Menu Item | Icon | Page |
|-----------|------|------|
| Home | House | Dashboard / Personalized Feed |
| Explore | Compass | Browse all articles with filters |
| Learning Paths | GraduationCap | Browse curated learning journeys |
| My Tasks | ClipboardCheck | Your assigned articles and learning paths |
| Bookmarks | Bookmark | Your saved articles (with **unread badge** showing count of unread bookmarked articles) |
| Collections | Folder | Your article playlists |
| History | Clock | Your engagement history |
| Leaderboard | Trophy | Gamification rankings |
| Docs | FileText | Documentation |
| Profile | User | Stats, badges, and preferences |

### My Categories
Below the main navigation items, a **"My Categories"** section displays your subscribed domains for quick access. Subscribe to domains from the Explore page using the bell icon on domain cards. Clicking a subscribed domain in the sidebar takes you directly to that domain's article listing.

The sidebar can be collapsed/expanded using the chevron button at the top.

---

## Tips for Getting the Most Out of CLEVR

1. **Complete your engagement**: Like AND rate articles to earn "Full" engagement (green ring) and maximize your leaderboard points.
2. **Maintain your streak**: Read at least one article every day to build your streak multiplier.
3. **Use reactions**: Provide specific feedback to help content creators improve article selection.
4. **Create collections**: Organize articles by project, topic, or learning path.
5. **Share articles**: Share valuable content with colleagues and earn sharing badges.
6. **Update your interests**: Keep your domain preferences current in your Profile to get better recommendations.
7. **Follow learning paths**: Follow learning paths to build structured expertise in specific domains.
8. **Mark articles as read**: Use the Mark as Read option in the overflow menu to track articles you have reviewed, even without full engagement. This helps your manager see your progress.
9. **Set per-domain difficulty**: Customize your difficulty preferences for each domain in your Profile to get recommendations tailored to your expertise level in each area.
10. **Subscribe to domains**: Use the bell icon on domain cards to follow domains you care about. Subscribed domains appear in your sidebar for quick access.
11. **Manage notification channels**: In your Profile subscriptions, toggle In-App and Email channels independently for each subscription.
12. **Bookmark learning paths**: Save interesting learning paths for later by clicking the bookmark button on path cards or detail pages. Find them in your Bookmarks page.
13. **Check My Tasks**: Visit the My Tasks page regularly to see and track resources assigned to you by your manager.
14. **Use the feedback widget**: Found a bug or have a suggestion? Click the floating feedback button in the bottom-right corner to submit feedback directly to the platform administrators.
