# CLEVR Knowledge Hub - Admin Guide

As an Admin, you have full access to all features including the Admin Panel for managing users, domains, teams, job functions, data seeding, newsletters, and company-wide analytics.

> **Prerequisite**: Read the [Employee Guide](employee-guide.md) for baseline features and the [Content Creator Guide](content-creator-guide.md) for content management capabilities, as Admins have all these features plus admin-specific tools.

---

## Table of Contents

1. [Admin Overview](#admin-overview)
2. [Admin Dashboard](#admin-dashboard)
3. [User Management](#user-management)
4. [Domain Management](#domain-management)
5. [Team Management](#team-management)
6. [Job Function Management](#job-function-management)
7. [Data Seeding](#data-seeding)
8. [Newsletter Management](#newsletter-management)
9. [Feedback Management](#feedback-management)
10. [Admin Analytics](#admin-analytics)
11. [Initial Setup Checklist](#initial-setup-checklist)

---

## Admin Overview

Admins see an additional sidebar section:

| Menu Item | Description |
|-----------|-------------|
| **Admin Panel** | Central hub for all administrative functions |

From the Admin Panel, you can navigate to all sub-pages, including the Feedback review page for managing user-submitted feedback. Admins also have implicit access to all Content Creator and Manager features.

---

## Admin Dashboard

The Admin Panel is your administrative hub.

![Admin Dashboard](screenshots/admin-dashboard.png)

### Summary Cards

Four cards with live counts link to their respective management pages:

| Card | Description | Links To |
|------|-------------|----------|
| **Domains** | Knowledge domains and categories | /admin/domains |
| **Teams** | Team management and assignments | /admin/teams |
| **Job Functions** | Job function definitions | /admin/job-functions |
| **Users** | User accounts and role management | /admin/users |
| **Feedback** | In-app feedback items from users | /admin/feedback |

Click any card to navigate to its management page.

### Action Buttons (top-right)

| Button | Description |
|--------|-------------|
| **Seed Data** | Loads default domains and job functions into the database |
| **Seed Articles** | Creates sample articles for testing/demo purposes |
| **Seed New Features** | Creates sample learning paths, assignments, tasks, and subscriptions |
| **Seed Test Users** | (Development only) Assigns correct roles to test accounts |

---

## User Management

Navigate to Admin Panel > **Users**.

![User Management](screenshots/admin-users.png)

### User Table

| Column | Description |
|--------|-------------|
| **Name** | User's display name |
| **Email** | User's email address |
| **Roles** | Current role badges |
| **Team** | Assigned team name (or "-") |
| **Actions** | Edit button |

### Editing a User

Click **Edit** on any user row to open the edit dialog:

#### Roles
Toggle roles on/off using checkboxes:
- **employee** - Default role, basic access
- **contentCreator** - Can create/manage articles and review submissions
- **manager** - Can view team analytics
- **admin** - Full administrative access

Users can have multiple roles simultaneously. Every user should have at least the "employee" role.

#### Team Assignment
Select a team from the dropdown, or "No team" to unassign. Team assignment affects:
- Manager analytics (managers see their team's data)
- "What your team is reading" feed section
- Team-scoped leaderboard

#### Curator Domains (Content Creator only)
When the user has the **contentCreator** role, an additional section appears:
- **Select All** checkbox to assign all domains
- Individual domain checkboxes
- Content creators can only create/manage articles in their assigned curator domains

Click **Save Changes** to apply.

### Role Definitions

| Role | Access Level |
|------|-------------|
| **employee** | Browse, read, engage, bookmark, collect, submit articles, leaderboard, follow learning paths, track progress, report content issues, manage subscriptions |
| **contentCreator** | + Create/edit/publish articles, manage learning paths, review submissions, validate collections, manage reported tasks, creator analytics |
| **manager** | + Team analytics dashboard, create and track learning assignments for team members |
| **admin** | + Everything: user management, domain/team/job function CRUD, seeding (including new features), newsletters, feedback review, admin analytics |

---

## Domain Management

Navigate to Admin Panel > **Domains**.

![Domain Management](screenshots/admin-domains.png)

Domains are knowledge categories that organize articles. They appear as filter options, color-coded badges, and feed sections throughout the app.

### Domain Properties

| Property | Description |
|----------|-------------|
| **Name** | Display name (e.g., "Development", "AI / ML") |
| **Slug** | URL-friendly identifier (auto-generated) |
| **Icon** | Lucide icon name (e.g., "Code", "Brain") |
| **Color** | Hex color code for badges and borders |
| **Description** | Optional description |
| **Is Active** | Whether the domain appears in filters and content creation |

### Default Domains
The Seed Data function creates these default domains:

| Domain | Icon | Color |
|--------|------|-------|
| Development | Code | #94B8BF |
| CSS / UI / UX | Palette | #EE8D8F |
| Testing | TestTube | #7DAAB4 |
| AI / ML | Brain | #B9AC8D |
| DevOps / Platform | Server | #5D7582 |
| Architecture | Layers | #203B4C |
| Accessibility | Eye | #7DAAB4 |
| Performance | Gauge | #E8943A |
| Management | Users | #163D50 |

### Operations
- **Create** new domains with name, slug, icon, color, and description
- **Edit** existing domains
- **Toggle active/inactive** to hide domains without deleting them

---

## Team Management

Navigate to Admin Panel > **Teams**.

![Team Management](screenshots/admin-teams.png)

Teams group users for:
- Manager analytics (scoped to team members)
- Team reading activity in the dashboard feed
- Team leaderboard scope

### Team Properties

| Property | Description |
|----------|-------------|
| **Name** | Team display name |
| **Managers** | Users with manager role assigned to this team |

### Operations
- **Create** new teams with a name
- **Edit** team details
- **Delete** teams (members become unassigned)

### Assigning Users to Teams
User-team assignment is done through the [User Management](#user-management) page, not the Teams page. Edit a user and select their team from the dropdown.

---

## Job Function Management

Navigate to Admin Panel > **Job Functions**.

![Job Functions](screenshots/admin-job-functions.png)

Job functions describe user roles/positions and are selected during onboarding. They help personalize content recommendations.

### Default Job Functions
The Seed Data function creates these defaults:
- Frontend Developer
- Backend Developer
- Full-Stack Developer
- UX Designer
- QA Engineer
- DevOps Engineer
- Project Manager
- Business Analyst
- Scrum Master
- Data Engineer
- Solution Architect

### Operations
- **Create** new job functions
- **Edit** existing job functions
- **Delete** job functions (users who selected them keep their assignment until they update their profile)

---

## Data Seeding

Data seeding populates the database with default reference data. Available from the Admin Dashboard header.

### Seed Data
Loads default **domains** and **job functions**. Safe to run multiple times - skips existing entries.

Use this when:
- Setting up a new deployment
- After clearing the database
- To add missing default entries

### Seed Articles
Creates sample articles across all domains for testing and demonstration. Reports how many articles were created and how many duplicates were skipped.

Use this when:
- Setting up a demo environment
- Testing the employee experience with realistic content

### Seed New Features
Creates sample data for the new platform features: learning paths, learning path items, assignments, resource tasks, and subscriptions. Safe to run multiple times - checks for existing data first.

Use this when:
- Setting up a demo environment with the full feature set
- Testing learning paths, assignments, and task management
- After clearing the database to restore sample feature data

### Seed Test Users (Development only)
Assigns the correct roles to pre-configured test accounts:

| Account | Role |
|---------|------|
| employee+clerk_test@clevr.dev | employee |
| creator+clerk_test@clevr.dev | contentCreator |
| manager+clerk_test@clevr.dev | manager |
| admin+clerk_test@clevr.dev | admin |

This button only appears in development mode.

---

## Newsletter Management

Navigate to Admin Panel > **Newsletters**.

![Newsletter Management](screenshots/admin-newsletters.png)

The newsletter system generates email digest drafts summarizing recent platform activity.

### Newsletter Properties

| Property | Description |
|----------|-------------|
| **Period Start** | Start of the digest period |
| **Period End** | End of the digest period |
| **Subject** | Email subject line |
| **HTML Content** | Generated email body |
| **Status** | Draft, Approved, or Sent |

### Workflow
1. **Generate Draft** - Creates a newsletter digest summarizing articles published during the period
2. **Review** - Preview the generated HTML content
3. **Approve** - Mark the newsletter as ready to send
4. **Mark Sent** - Record that the newsletter has been distributed

---

## Feedback Management

Navigate to Admin Panel > **Feedback**.

![Feedback Management](screenshots/admin-feedback.png)

The Feedback page lets admins review and manage feedback submitted by users through the in-app feedback widget (the floating button visible on every page).

### Summary Cards

Three cards at the top show feedback counts by status:
- **New** - Unreviewed feedback items
- **Reviewed** - Feedback that has been acknowledged
- **Resolved** - Feedback that has been addressed

### Status Filter Tabs

Filter feedback by status: **New** (with count badge), **Reviewed**, **Resolved**, **All**.

### Feedback Cards

Each feedback item is displayed as a card showing:

| Field | Description |
|-------|-------------|
| **Category badge** | Bug (red), Suggestion (blue), or Question |
| **Status badge** | New, Reviewed, or Resolved |
| **Description** | The feedback content |
| **Submitted by** | Name of the user who submitted it |
| **Page** | The page URL where the feedback was submitted |
| **Date** | Submission date and time |
| **Actions** | "Mark Reviewed" and "Mark Resolved" buttons |

### Status Workflow
- **New** → Reviewed or Resolved
- **Reviewed** → Resolved
- Admins can transition feedback through statuses using the action buttons on each card

### Tips
- Check the feedback page regularly to stay on top of user issues
- Feedback submitted as "Bug" should be prioritized
- Use feedback trends to identify areas for platform improvement

---

## Admin Analytics

Navigate to Admin Panel > **Analytics**.

![Admin Analytics](screenshots/admin-analytics.png)

Admin Analytics provides a company-wide view of platform engagement, extending beyond the team-scoped Manager Analytics.

### Metrics Available
- Company-wide engagement totals
- Cross-team comparisons
- Domain popularity across the organization
- User engagement trends
- Content performance across all creators

### Period Filter
Filter by: This Week, This Month, All Time.

---

## Initial Setup Checklist

When setting up CLEVR Knowledge Hub for the first time:

### 1. Seed Default Data
1. Sign in as an admin
2. Navigate to Admin Panel
3. Click **Seed Data** to create default domains and job functions

### 2. Create Teams
1. Go to Admin Panel > Teams
2. Create teams matching your organization structure

### 3. Set Up User Accounts
As users sign in for the first time, their accounts are auto-created. Then:
1. Go to Admin Panel > Users
2. Assign roles (contentCreator, manager, admin) as needed
3. Assign users to teams
4. For content creators, assign curator domains

### 4. Assign Managers
1. Give the "manager" role to team leads
2. Ensure managers are assigned to their respective teams

### 5. Enable Content Creators
1. Give the "contentCreator" role to designated curators
2. Assign curator domains - these determine which domains the creator can publish to
3. Content creators can then start creating articles

### 6. Seed Sample Articles (Optional)
For demo/testing, click **Seed Articles** on the Admin Dashboard to populate sample content.

### 7. Seed New Features (Optional)
For demo/testing of the complete feature set, click **Seed New Features** on the Admin Dashboard. This creates:
- Sample learning paths across different domains
- Learning path items linking to existing articles
- Sample assignments for team members
- Sample resource tasks and subscriptions

### 8. Configure Clerk Authentication
Ensure your Clerk application is properly configured:
- JWT template named "convex" is set up
- Clerk issuer domain is added to Convex authentication settings
- Sign-in and sign-up pages are accessible

### 9. Verify Environment
Check that all environment variables are set:
- `.env.local`: Convex deployment, Clerk keys
- Convex dashboard: S3/MinIO credentials (if using file uploads)

---

## Troubleshooting

### User Can't Access a Page
- Check their roles in User Management
- Ensure the role includes the required access level
- Remember: Content Creator pages require "contentCreator" role, Manager pages require "manager" role

### Team Analytics Show No Data
- Verify team members are assigned to the team
- Check that the team members have completed onboarding
- Ensure team members have interacted with articles

### Articles Not Appearing for Content Creators
- Verify the creator has curator domains assigned
- Creators only see articles in their assigned domains
- Admins see all articles regardless of domain assignment

### Seeding Fails
- Ensure `bunx convex dev` is running (or deployment is active)
- Check Convex dashboard for error logs
- Seed data is idempotent - safe to retry

### Learning Paths Not Appearing
- Verify learning paths have "active" status (draft paths are not visible to employees)
- Check that the learning path has items added to it
- Ensure the domain associated with the path is active

### Users Missing from User List
- Users are only created when they sign in for the first time
- Ask the user to sign in, then refresh the Users page
