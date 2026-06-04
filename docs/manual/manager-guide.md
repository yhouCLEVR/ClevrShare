# CLEVR Knowledge Hub - Manager Guide

As a Manager, you have all Employee features plus access to **Team Analytics** to monitor your team's learning engagement and reading habits, and **Assignments** to assign learning resources to your team members.

> **Prerequisite**: Read the [Employee Guide](employee-guide.md) first for baseline features (browsing, engagement, bookmarks, collections, leaderboard, profile).

---

## Table of Contents

1. [Manager Overview](#manager-overview)
2. [Team Analytics Dashboard](#team-analytics-dashboard)
3. [Assignments](#assignments)
4. [Creating Assignments](#creating-assignments)
5. [Tracking Assignments](#tracking-assignments)
6. [Interpreting the Data](#interpreting-the-data)
7. [Best Practices](#best-practices)

---

## Manager Overview

Managers see an additional sidebar section:

| Menu Item | Description |
|-----------|-------------|
| **Team Analytics** | Monitor your team's learning engagement |
| **Assignments** | Create and track learning assignments for team members |

Your team is defined by the admin in the Teams management page. You see analytics only for members assigned to your team.

---

## Team Analytics Dashboard

Navigate to **Team Analytics** in the sidebar.

![Manager Analytics](screenshots/manager-analytics.png)

### Period Filter
Filter all data by time period using the dropdown in the top-right:
- **This Week** - Current week's activity
- **This Month** - Current month's activity
- **All Time** - Cumulative data since the team was created

---

### Overview Cards

Five summary cards are displayed at the top, each with a trend indicator showing change compared to the previous period:

| Card | Description |
|------|-------------|
| **Total Engagements** | Total number of article interactions across your team (with % change arrow) |
| **Avg Engagement Level** | Average engagement depth across the team (0-4 scale, with % change arrow) |
| **Avg Streak** | Average consecutive reading day streak across team members |
| **Completion Rate** | Percentage of assignments completed by team members |
| **Member Spotlight** | Highlights the top-performing team member with their article count (star icon) |

---

### Engagement Over Time Chart

A line/area chart visualizing your team's engagement trends over the selected period:

- **X-axis**: Time intervals (weeks or days depending on period)
- **Y-axis**: Number of engagements
- **Tooltip**: Hover over data points to see exact engagement counts per interval (e.g., "Week 6: 139 engagements")

This helps you identify engagement trends, spikes, and drops.

---

### Insights & Alerts Panel

An actionable insights panel displayed alongside the engagement chart, showing automatically generated observations:

- **Streak highlights**: Identifies team members with notable streaks (e.g., "Sophie Visser is on a 14-day streak — longest on the team!")
- **Domain gaps**: Flags underrepresented domains (e.g., "Finance/Operations underrepresented — only 5% of engagement")
- **Assignment alerts**: Warns about low completion rates (e.g., "Only 30% of assignments completed")

Each insight has an icon for quick visual identification.

---

### Team Member Ranking

A chart visualizing team member engagement rankings, showing how each member compares to their peers.

---

### Domain Engagement Chart

A bar chart showing which knowledge domains your team is engaging with most:

- Each domain is represented as a bar
- Bar length corresponds to engagement volume
- Color-coded by domain

This helps identify:
- Knowledge areas your team is focusing on
- Domains that may need more attention or encouragement
- Skill gaps across the team

---

### Engagement Funnel

A visual funnel showing the conversion through engagement stages across your team:

- **Impressions** → **Clicked** → **Partial** → **Full**
- Each stage shows the count and conversion rate
- Helps identify where team members drop off in the engagement pipeline

---

### Team Members Table

A detailed table showing individual team member performance:

| Column | Description |
|--------|-------------|
| **Name** | Team member's display name |
| **Articles Engaged** | Number of unique articles the member has interacted with |
| **Reading Time (min)** | Total reading time credits earned |
| **Streak** | Current consecutive reading day streak |
| **Top Domain** | The knowledge domain the member engages with most |

**Click any row** to open the **Member Spotlight Dialog** — a deep-dive view into that individual's learning activity, progress, and engagement patterns.

---

## Assignments

Navigate to **Assignments** in the sidebar.

![Manager Assignments](screenshots/manager-assignments.png)

The Assignments page lets you assign specific articles or learning paths to your team members, set due dates, and track their completion.

### Dashboard Cards

Four summary cards at the top:

| Card | Description |
|------|-------------|
| **Total** | Total number of assignments you've created |
| **Completed** | Assignments marked as completed by team members |
| **Overdue** | Assignments past their due date that haven't been completed |
| **Completion Rate** | Percentage of completed assignments |

### Status Tabs

Filter assignments by status: All, Assigned, In Progress, Completed, Overdue.

### Assignments Table

| Column | Description |
|--------|-------------|
| **Employee** | Team member the resource was assigned to |
| **Resource** | Article or learning path title (with optional notes shown below) |
| **Type** | "Article" or "Learning Path" badge |
| **Due Date** | Due date or "--" if none set |
| **Status** | Color-coded status badge (Assigned=blue, In Progress=yellow, Completed=green, Overdue=red) |
| **Read** | Whether the employee has marked the resource as read (checkmark icon if read, empty if not) |
| **Created** | Date the assignment was created |

### Per-Employee Breakdown

Below the main table, a breakdown table shows per-employee statistics:

| Column | Description |
|--------|-------------|
| **Employee** | Team member name |
| **Total Assigned** | Number of resources assigned |
| **Completed** | Number completed |
| **Completion Rate** | Percentage completed |

---

## Creating Assignments

1. Click **Create Assignment** button in the top-right corner
2. In the dialog:
   - **Assign To**: Select a team member from the dropdown (only members on your team are shown)
   - **Resource Type**: Toggle between "Article" and "Learning Path"
   - **Search**: Type at least 2 characters to search for published articles or active learning paths. Click a result to select it.
   - **Due Date** (optional): Set a deadline
   - **Notes** (optional): Add instructions or context for the team member
3. Click **Create Assignment**

The team member will see the assignment on their History page under "My Assignments".

---

## Tracking Assignments

### Assignment Status Workflow

```
assigned → in_progress → completed
assigned → overdue (automatic when past due date)
in_progress → overdue (automatic when past due date)
assigned → completed (direct completion)
```

Team members update their own assignment status:
- Click **Start** to move from "Assigned" to "In Progress"
- Click **Complete** to mark as "Completed"

Managers can now see a **"Read" indicator** in the assignments table showing whether team members have explicitly marked assigned resources as read. This provides visibility into reading activity beyond just completion status.

---

## Interpreting the Data

### Engagement Levels Explained

The "Avg Engagement Level" metric uses a 0-4 scale based on user interactions:

| Level | Value | Meaning |
|-------|-------|---------|
| None | 0 | No interaction |
| Clicked | 1 | Opened the article |
| Partial | 2 | Liked or added reactions |
| Full | 3 | Liked AND rated the article |

An average of **2.0+** indicates your team is meaningfully engaging (not just clicking).

### Streak Health
- **0-3 days avg**: Team engagement is sporadic. Consider encouraging daily reading habits.
- **3-7 days avg**: Good baseline engagement.
- **7+ days avg**: Excellent! Team has strong learning habits.

### Domain Gaps
If your team works in a specific technical area but the heatmap shows low engagement in that domain, it may indicate:
- Insufficient content in that domain
- Content difficulty mismatch
- Lack of awareness about available resources

---

## Best Practices

### Encouraging Team Engagement
1. **Set an example** - Maintain your own reading streak and leaderboard presence
2. **Discuss articles in team meetings** - Reference CLEVR articles during standups or retrospectives
3. **Use the leaderboard** - Encourage friendly competition via the leaderboard (all users are visible by default)
4. **Share curated collections** - Create public collections of articles relevant to your team's current projects

### Using Analytics Effectively
1. **Check weekly** - Review the Team Members table at least once a week
2. **Identify low engagement** - Reach out to team members with 0 engagements to understand barriers
3. **Track domain coverage** - Ensure your team is learning across relevant domains, not just their comfort zone
4. **Monitor streaks** - A sudden drop in a team member's streak might indicate workload issues or disengagement

### Assignment Management
1. **Set realistic due dates** - Give team members enough time to complete learning resources.
2. **Add context notes** - Explain why the resource is important and how it relates to current work.
3. **Mix resource types** - Assign both individual articles for quick learning and full learning paths for deeper expertise.
4. **Review the completion dashboard weekly** - Monitor the per-employee breakdown to identify team members who may need support.
5. **Follow up on overdue assignments** - Check in with team members to understand blockers.
6. **Monitor the Read column** - Use the "Read" indicator to distinguish between team members who have read the material but not formally completed the assignment, and those who haven't started reading yet.

### Working with Content Creators
- If your team needs content in specific domains, communicate this to content creators
- Share feedback about article difficulty levels - if your team finds content "Too Basic" or "Too Advanced", relay this to creators
- Suggest articles your team found valuable for the "Pushed" content feature

### Team Setup
- Work with your Admin to ensure all team members are correctly assigned to your team
- New team members won't appear in analytics until they're assigned by an admin
- If you manage multiple sub-teams, coordinate with your admin about team structure
