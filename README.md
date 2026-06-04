# CLEVR Knowledge Hub

An internal knowledge-sharing platform with content management, engagement tracking, gamification, and learning paths. Built for organizations that want to cultivate a culture of continuous learning.

## Features

- **Content Management** — Articles with status workflows (draft, scheduled, published, pushed, archived, deprecated), domain categorization, and template types (tutorial, article, podcast, quickTip, toolReview, video, newsletter)
- **Learning Paths (101s)** — Structured curricula with ordered modules, progress tracking, completion stats, social proof counters, assigned section with due dates, bookmark support, and step undo
- **Engagement Tracking** — Click tracking, 5-star ratings, emoji reactions, likes, reading time credits, and explicit mark-as-read
- **Gamification** — Daily streaks, 12 achievement badges with progress tracking, and leaderboards with scoring and streak multipliers
- **Task-Driven Learning** — Managers assign resources and 101s to team members with due dates, completion tracking, and mark-as-read visibility
- **Content Flagging** — Employees flag content as outdated, incorrect, or broken; curators manage via Kanban board with action-based workflow
- **Subscriptions** — Subscribe to domains and learning paths; followed categories appear in sidebar navigation
- **Collections & Bookmarks** — User-created playlists with visibility controls, read/unread bookmark filters, unread count badge, and collection-to-learning-path promotion
- **Share Links** — Copy-to-clipboard article sharing with toast confirmation
- **Analytics Dashboards** — Creator, manager (team-scoped), and admin (company-wide) analytics; history with monthly/yearly stats
- **In-App Feedback** — Persistent feedback widget across all pages with admin review dashboard
- **Per-Domain Difficulty** — Users set different difficulty preferences per domain for tailored recommendations
- **Role-Based Access** — Employee, Content Creator, Manager, and Admin roles with granular permissions

## Tech Stack

- [Convex](https://convex.dev) — Reactive backend & database
- [Next.js 14](https://nextjs.org) — React framework (App Router)
- [Clerk](https://clerk.com) — Authentication
- [shadcn/ui](https://ui.shadcn.com) + [Tailwind CSS](https://tailwindcss.com) — UI

## Getting Started

```bash
# Install dependencies
bun install

# Copy env template
cp .env.example .env.local
# Fill in your Clerk and Convex credentials

# Start Convex (first run creates a deployment)
bunx convex dev

# Start Next.js (separate terminal)
bun dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Project Structure

```
convex/           # Backend functions & schema
src/app/          # Next.js pages (dashboard, explore, creator, manager, admin, etc.)
src/components/   # Shared React components + shadcn/ui
```

See [CLAUDE.md](./CLAUDE.md) for detailed architecture documentation and [SETUP.md](./SETUP.md) for full setup instructions.

## License

MIT
