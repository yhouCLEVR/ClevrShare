# Feedback User Stories — External Blockers

> These blockers must be resolved before the dependent user stories can be implemented.

---

## 1. Third-Party Services / Infrastructure

### BLK-01: Email Delivery Service
**Status:** Not set up
**Unblocks:** ONB-05, EML-01, NTF-01

Currently no email provider is configured. The `newsletterDigests` table exists in Convex but nothing actually sends emails.

**Action required:** Choose and integrate a transactional email provider (e.g., Resend, SendGrid, or Postmark). Set up sending domain, API keys, and a Convex action to dispatch emails.

---

### BLK-02: SCIM Provisioning and CLEVR SSO
**Status:** Not set up
**Unblocks:** ONB-01

The app currently uses Clerk for authentication. Stakeholder feedback requests SCIM-based auto-provisioning and CLEVR SSO so users are added/removed automatically and managers can assign tasks before first login.

**Action required:** Evaluate whether Clerk supports SCIM/SAML enterprise connections, or whether a migration to a different identity provider (e.g., Entra ID / OIDC) is needed. This is the largest infrastructure decision.

---

### BLK-03: Search Service
**Status:** Using Convex built-in search
**Unblocks:** SRC-02

Convex provides a basic `searchIndex` on articles, but the feedback asks for full-text search with filters, fuzzy matching, and typo tolerance.

**Action required:** Choose a dedicated search engine (e.g., Typesense, Meilisearch, or Algolia). Define the indexing strategy, sync pipeline from Convex, and filter/facet requirements.

---

### BLK-04: Usage Monitoring / Analytics Platform
**Status:** Not set up
**Unblocks:** GEN-02

DAU, MAU, page views, and feature usage tracking cannot be built purely in-app. Requires a dedicated analytics or product analytics tool.

**Action required:** Choose and integrate an analytics platform (e.g., PostHog, Mixpanel, Vercel Analytics, or Plausible). Define which events to track.

---

### BLK-05: External Data Export for PowerBI
**Status:** Not set up
**Unblocks:** ADM-04

Stakeholder wants to build PowerBI dashboards on top of team analytics data. This requires an externally accessible API or data export.

**Action required:** Build a Convex HTTP action that exposes analytics data as JSON/CSV, or set up a scheduled export pipeline. Define the data contract with the BI team.

---

## 2. Stakeholder Input Required

### BLK-06: Leaderboard Messaging Approval
**Status:** Awaiting review
**Unblocks:** LDB-01
**Owners:** Angelo, Robert

The leaderboard feature is mostly built, but stakeholders want to review the copy, ranking labels, and overall tone before it goes live to ensure it's motivational and not punitive.

**Action required:** Schedule a review session with Angelo and Robert. Present current leaderboard UI and gather sign-off or change requests.

---

### BLK-07: Article Rating Dimensions
**Status:** Awaiting input
**Unblocks:** ART-02

The stakeholder wants a more fine-grained rating mechanism (e.g., "relevance to me", "content quality") but hasn't defined the specific dimensions yet. Quote: *"I need to look what my thoughts were here."*

**Action required:** Follow up with stakeholder to get the specific 2-3 rating questions/dimensions they want.

---

### BLK-08: Learning Path Completion Feedback Questions
**Status:** Awaiting input
**Unblocks:** LP-05

A feedback form should appear after completing a learning path, with questions like *"Does this make you feel you are better able to..."*. The stakeholder committed to providing the exact questions but hasn't delivered them yet.

**Action required:** Follow up with stakeholder for the specific feedback form questions.

---

## Summary

| Blocker | Type | Unblocks | Stories affected |
|---------|------|----------|-----------------|
| BLK-01 | Service | Email provider | ONB-05, EML-01, NTF-01 |
| BLK-02 | Service | SCIM / SSO | ONB-01 |
| BLK-03 | Service | Search engine | SRC-02 |
| BLK-04 | Service | Analytics platform | GEN-02 |
| BLK-05 | Service | Data export API | ADM-04 |
| BLK-06 | Stakeholder | Leaderboard review | LDB-01 |
| BLK-07 | Stakeholder | Rating questions | ART-02 |
| BLK-08 | Stakeholder | Feedback form questions | LP-05 |

**Total stories blocked:** 10 out of 46
