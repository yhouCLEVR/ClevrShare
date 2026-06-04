# CLEVR Knowledge Hub - Content Creator Guide

As a Content Creator, you have all Employee features plus the ability to create, manage, and publish articles, review submissions from employees, and track your content's performance through analytics.

> **Prerequisite**: Read the [Employee Guide](employee-guide.md) first for baseline features (browsing, engagement, bookmarks, collections, leaderboard, profile).

---

## Table of Contents

1. [Content Creator Overview](#content-creator-overview)
2. [Creator Dashboard](#creator-dashboard)
3. [Creating Articles](#creating-articles)
4. [Managing Articles](#managing-articles)
5. [Article Status Workflow](#article-status-workflow)
6. [Reviewing Submissions](#reviewing-submissions)
7. [Creator Analytics](#creator-analytics)
8. [Task Management](#task-management)
9. [Collections: Promote to Learning Path](#collections-promote-to-learning-path)
10. [Best Practices](#best-practices)

---

## Content Creator Overview

Content Creators are responsible for curating and managing the knowledge content that employees consume. Your additional sidebar section shows:

| Menu Item | Description |
|-----------|-------------|
| **Creator Dashboard** | Create and manage articles |
| **Tasks** | Review and resolve reported content issues |

Additional pages accessible from the Creator Dashboard:
- **Submissions** - Review employee article suggestions
- **Analytics** - Track article performance

### Curator Domains
As a Content Creator, you are assigned specific **Curator Domains** by an admin. You can only create and manage articles within your assigned domains. Admins can see and manage articles across all domains.

---

## Creator Dashboard

The Creator Dashboard is your central hub for article management.

![Creator Dashboard](screenshots/creator-dashboard.png)

### Tabs

The dashboard has two main tabs:

#### My Articles Tab
A table view of all articles in your assigned domains, with columns:
- **Title** - Article title (with image icon if cover image is set)
- **Domain** - Knowledge domain category
- **Status** - Current status badge (color-coded)
- **Difficulty** - Beginner / Intermediate / Expert badge
- **Created** - Creation date
- **Actions** - Edit, Change Status, Delete buttons

#### Create New Tab
The article creation form (see [Creating Articles](#creating-articles) below).

### Status Filter
Filter articles by status using the dropdown: All, Draft, Scheduled, Published, Pushed, Archived, Deprecated.

The article count updates dynamically as you filter.

---

## Creating Articles

Navigate to Creator Dashboard > **Create New** tab.

### Article Form Fields

| Field | Required | Description |
|-------|----------|-------------|
| **Title** | Yes | The article headline |
| **URL** | Yes | Link to the external article |
| **Cover Image** | No | Image URL or picker for the article card thumbnail |
| **Description** | No | Brief summary of the article content |
| **Curator Note** | No | Your personal note about why this article is worth reading. Displayed as a highlighted quote in the article detail modal. |
| **Domain** | Yes | Knowledge domain (only your assigned domains are shown; admins see all) |
| **Difficulty** | Yes | Beginner, Intermediate, or Expert |
| **Template Type** | Yes | Tutorial, Quick Tip, Tool Review, Video, Newsletter, Article, Podcast |
| **Estimated Read Time** | Yes | Reading time in minutes (default: 5) |

### Image Picker
The cover image field includes a picker that can auto-extract images from the article URL or accept a direct image URL.

### Submitting
Click **Create Article** to save. The article is created in **Draft** status by default. You then need to publish it using the status workflow.

---

## Managing Articles

### Editing Articles
1. In the My Articles tab, click **Edit** on any article row
2. The edit dialog opens with the form pre-filled
3. Modify any fields and click **Update Article**

### Changing Status
Use the **Change Status** dropdown on each article row. Only valid transitions are shown (see workflow below).

### Deleting Articles
1. Click **Delete** on an article row
2. Confirm in the confirmation dialog
3. The article is permanently removed

---

## Article Status Workflow

Articles follow a defined lifecycle:

```
                   ┌──────────┐
                   │  Draft   │
                   └────┬─────┘
                        │
              ┌─────────┴─────────┐
              ▼                   ▼
        ┌───────────┐      ┌────────────┐
        │ Published │      │ Scheduled  │
        └─────┬─────┘      └─────┬──────┘
              │                  │
              │     (auto-publish when time arrives)
              │                  │
              ▼                  ▼
        ┌───────────┐      ┌───────────┐
        │  Pushed   │      │ Published │
        └─────┬─────┘      └───────────┘
              │
              ▼
        ┌───────────┐
        │ Archived  │ ◄── Deprecated
        └───────────┘
```

### Status Definitions

| Status | Description | Badge Color |
|--------|-------------|-------------|
| **Draft** | Work in progress, not visible to employees | Gray |
| **Scheduled** | Queued for automatic publishing at a future date | Blue |
| **Published** | Live and visible to all employees | Green |
| **Pushed** | Featured/highlighted content (only 1 per domain at a time) | Purple |
| **Archived** | Removed from active views but preserved | Yellow |
| **Deprecated** | Auto-expired or manually marked as outdated | Red |

### Valid Transitions

| From | Can Transition To |
|------|-------------------|
| Draft | Published, Scheduled |
| Scheduled | Published, Draft |
| Published | Pushed, Archived, Deprecated |
| Pushed | Published, Archived |
| Deprecated | Published, Archived |
| Archived | Published |

### Pushed Content Rules
- Only **one article per domain** can be in "Pushed" status at a time
- Setting a new article to "Pushed" automatically unsets the previous pushed article in that domain back to "Published"
- Pushed articles appear in the prominent "Pushed Content" banner on the employee dashboard

### Automatic Transitions
- **Scheduled articles**: A cron job runs hourly and automatically publishes articles whose `scheduledFor` timestamp has passed
- **Expired articles**: A daily cron job deprecates published articles whose `expiryDate` has passed

---

## Reviewing Submissions

Navigate to Creator Dashboard > **Submissions** (link in sidebar or tab).

![Submissions](screenshots/creator-submissions.png)

### Submission Queue
Employees can suggest articles for the platform. As a Content Creator, you review these submissions.

### Tabs
- **Pending** - Submissions awaiting your review (shows count badge)
- **Reviewed** - Previously approved or rejected submissions

### Pending Submissions Table

| Column | Description |
|--------|-------------|
| URL | Link to the submitted article (opens in new tab) |
| Note | Submitter's note about why the article is worth sharing |
| Domain | Suggested domain for the article |
| Submitter | Name of the employee who submitted it |
| Date | Submission date |
| Status | Pending (yellow badge) |
| Actions | Approve (checkmark) and Reject (X) buttons |

### Reviewing a Submission
1. Click the article URL to read the submitted content
2. Click **Approve** (green checkmark) or **Reject** (red X)
3. A dialog opens where you can add an optional **Review Note**
4. Click **Approve** or **Reject** to confirm

### After Approval
When you approve a submission:
- The submission status changes to "Approved"
- You can then create an article based on the submission using the Creator Dashboard

### After Rejection
When you reject a submission:
- The submission status changes to "Rejected"
- Your review note is visible to the submitter
- The article is not added to the platform

---

## Creator Analytics

Navigate to Creator Dashboard > **Analytics** (link or tab).

![Creator Analytics](screenshots/creator-analytics.png)

### Period Filter
Filter analytics by time period: This Week, This Month, All Time.

### Overview Cards
Four summary metrics at the top:
- **Total Views** - Total article views across all your content
- **Total Likes** - Total likes received
- **Avg Rating** - Average star rating across all articles
- **Total Shares** - Total times your articles were shared

### Article Performance Table

A sortable table showing per-article metrics:

| Column | Sortable | Description |
|--------|----------|-------------|
| Title | Yes | Article title (click to expand details) |
| Domain | No | Knowledge domain |
| Views | Yes | Total view count |
| Likes | Yes | Total like count |
| Avg Rating | Yes | Average star rating (1-5) |
| Shares | Yes | Total share count |
| Status | No | Current article status |

Click column headers to sort ascending/descending (arrows indicate direction).

### Expanded Article Details
Click any article row to expand and see:

#### Engagement Funnel
Visual bar chart showing conversion through engagement stages:
- **Clicked** - Users who opened the article
- **Partial** - Users who liked or reacted
- **Full** - Users who liked AND rated
- **Shared** - Users who shared the article

Bars are proportional to the clicked count, giving you a visual funnel.

#### Reaction Breakdown
Badge chips showing counts for each reaction type:
- Helpful, Must-read, Practical, Mind-blown, Too Basic, Too Advanced

#### Difficulty Feedback
If users have selected "Too Basic" or "Too Advanced" reactions, a special highlighted section appears with counts. Use this feedback to adjust the difficulty classification of your articles.

---

## Task Management

Navigate to **Tasks** in the Creator sidebar section (`/creator/tasks`).

![Task Management](screenshots/creator-tasks.png)

Task Management lets content creators review and resolve content issues reported by employees. Tasks are scoped to your curator domains (admins see all tasks across all domains).

### Stats Cards

Four summary cards are displayed at the top of the page:
- **Open Tasks** - Number of tasks currently in "Reported" status
- **In Progress** - Number of tasks currently being worked on
- **Resolved This Month** - Number of tasks closed in the current month
- **Total Closed** - Lifetime count of all resolved tasks

### Views

The page supports two views:
- **Kanban Board** (default) — Tasks organized in three columns: Reported, In Progress, Closed. Drag-and-drop between columns or use action buttons.
- **List View** — Traditional table view with all tasks in a sortable list.

Toggle between views using the view switcher in the top-right.

### Task Detail Dialog

Click any task card (Kanban) or row (List) to open a **Task Detail Dialog** showing:
- Full task description
- Article reference with link
- Reporter info
- Severity badge
- Status with action buttons:
  - **Reported** → "Start Working" (moves to In Progress) or "Close"
  - **In Progress** → "Resolve & Close" (opens resolution input)
- Resolution note (for closed tasks)

### Kanban Board

- Three columns: **Reported** (orange), **In Progress** (blue), **Closed** (green)
- Each card shows: type badge, article name, description preview, severity, reporter
- Action buttons directly on cards for quick status changes

### Type Badges

Type badges are color-coded for quick identification:
- **Problem** - Red
- **Suggestion** - Blue
- **Stale Content** - Yellow
- **Broken Link** - Orange

### Status Badges

Status badges use the following colors:
- **Reported** - Orange
- **In Progress** - Blue
- **Closed** - Green

---

## Collections: Promote to Learning Path

In addition to the standard collection features described in the [Employee Guide](employee-guide.md), content creators can **promote a collection to a learning path**. On the Collections page, click the **"Promote to Learning Path"** button on any collection, select a target domain, and a learning path will be auto-created from the collection's articles.

---

## Best Practices

### Content Curation
1. **Write meaningful curator notes** - Explain why an article matters in 1-2 sentences. This appears as a highlighted quote and helps employees decide whether to read it.
2. **Set accurate difficulty levels** - Monitor "Too Basic" and "Too Advanced" reactions and adjust accordingly.
3. **Promote well-curated collections to learning paths** to formalize learning journeys.

### Status Management
1. **Use Draft** for articles still being prepared or waiting for review.
2. **Use Scheduled** for planned publishing dates (e.g., coordinated with campaigns).
3. **Push sparingly** - Only push your most important content. Only one pushed article per domain.
4. **Archive** outdated content rather than deleting to preserve engagement history.

### Submission Review
1. **Review promptly** - Employees are notified of review outcomes.
2. **Provide review notes** - Especially for rejections, explain why so employees can improve future submissions.
3. **Use approved submissions** as a signal for what topics employees want to learn about.

### Task Management
1. **Prioritize by severity** - Address high-severity issues (broken links, major problems) first.
2. **Provide clear resolutions** - Document what was done so reporters understand the outcome.
3. **Check regularly** - Review the tasks page weekly to stay on top of reported issues.
4. **Use status transitions** - Move tasks to "In Progress" when you start working on them to signal activity.

### Analytics Monitoring
1. Check analytics weekly to understand what content resonates.
2. Articles with high views but low engagement may need better curator notes or different difficulty settings.
3. Track the engagement funnel - a big drop from "Clicked" to "Partial" suggests content quality issues.
4. Use reaction feedback to refine your content strategy.
