# Clevr-Share — Project Setup Guide

## 1. Install Dependencies

```bash
bun install
```

## 2. Start Convex Dev Server

```bash
bunx convex dev
```

- On first run, this provisions a new deployment and writes `CONVEX_DEPLOYMENT` + `NEXT_PUBLIC_CONVEX_URL` to `.env.local`
- If you get "You don't have access to the selected project", run it interactively in a terminal (needs prompt input to select/create a project)
- Keep this running — it auto-syncs schema and functions on file save

## 3. Sync Environment Variables to Convex Dashboard

All service credentials live in `.env.local` but must also be set on the Convex dashboard for backend functions to access them.

```bash
# Auth
bunx convex env set CLERK_JWT_ISSUER_DOMAIN <value>

# AI / LLM
bunx convex env set OPENROUTER_API_KEY <value>
bunx convex env set DEFAULT_OPENROUTER_MODEL google/gemini-3-flash-preview

# MinIO / S3 Object Storage
bunx convex env set S3_ENDPOINT <value>
bunx convex env set S3_REGION us-east-1
bunx convex env set S3_ACCESS_KEY <value>
bunx convex env set S3_SECRET_KEY <value>
bunx convex env set S3_BUCKET_NAME <value>
bunx convex env set S3_URL_TTL_SECONDS 3600

# NCAT Transcription
bunx convex env set NCAT_BASE_URL <value>
bunx convex env set NCAT_API_KEY <value>
```

All values can be found in `.env.local`. Verify with:

```bash
bunx convex env list
```

## 4. Start Next.js Frontend

```bash
bun dev
```

## 5. Verify

- Visit http://localhost:3000 — should show landing page
- Sign in via Clerk — should redirect to /dashboard
- Convex dashboard: check via URL printed by `bunx convex dev`

## 6. Seed Data

Once the app is running and you can sign in as an admin:

1. Navigate to `/admin`
2. Click **"Seed Data"** to populate domains and job functions
3. Click **"Seed Articles"** to create sample articles across domains
4. Click **"Seed New Features"** to populate learning paths, assignments, problem reports, and subscriptions

The "Seed New Features" button seeds the gap analysis features: learning paths with ordered items, manager-to-employee assignments, sample resource tasks (problem reports), and domain/learning path subscriptions.

## Gotchas

- `bunx convex dev` must be running for schema changes to take effect
- If provisioning a fresh deployment, ALL Convex env vars need to be re-set (they don't carry over)
- Clerk JWT issuer domain must match what's configured in Clerk Dashboard > JWT Templates
- Clerk auth routes must be catch-all: `sign-in/[[...rest]]/page.tsx` and `sign-up/[[...rest]]/page.tsx`
