# LANCERIVO v1 Implementation Plan

> **For agentic workers:** Use the host's available task-by-task implementation workflow. Steps use checkbox syntax for tracking.

**Goal:** Deliver the first safe, responsive release foundation for the LANCERIVO jobs + gigs marketplace.

**Architecture:** Build a Next.js App Router modular monolith deployed to Cloudflare Workers through OpenNext, with Supabase Auth/PostgreSQL as the identity and data platform. Implement each marketplace domain with its own migration, server-side authorization, and RLS policies; do not introduce microservices in v1.

**Tech Stack:** Next.js 16, React 19, TypeScript, Cloudflare Workers, OpenNext Cloudflare adapter, Supabase Auth, PostgreSQL, SQL migrations, GitHub Actions, Node.js 22.

## Global Constraints

- Build a Jobs + Gigs hybrid marketplace; an account may be client, freelancer, or both.
- Use English for the initial public interface.
- Do not fabricate listings, user counts, reviews, ratings, or trust badges.
- Do not expose private proposals, orders, or messages to non-participants.
- Use RLS for all user-owned and transactional tables before enabling their UI.
- Do not implement payments, escrow, wallet, withdrawals, or commission collection in v1.
- Do not create paid resources or deploy production without explicit approval.
- Keep LANCERIVO in mst-morshida-nahar/lancerivo, separate from the user's other repositories.

## Task 1: Repository foundation and public marketplace shell

**Files:** Project config; src/app routes and stylesheet; shared components; marketplace search utility and tests; Supabase client helpers; initial profile migration; CI workflow; README.

**Interfaces:**
- normalizeSearchQuery(value: unknown): string collapses whitespace and returns empty string for non-string values.
- buildMarketplaceSearchUrl(surface: 'jobs' | 'gigs', query: unknown): string encodes a normalized query; unsupported surfaces throw TypeError.
- getSupabasePublicConfig() returns URL/key only when both public values are configured.
- Browser/server Supabase client helpers return null without configuration.
- Session helper refreshes cookie-backed auth state and validates claims when configured.

**Steps:**
- [x] Write tests first for whitespace, encoding, blank queries, and unsupported marketplace surfaces.
- [x] Observe the missing-module failure before implementation.
- [x] Add the utility and responsive public marketplace pages.
- [x] Run focused tests: four pass.
- [x] GitHub Actions validated unit tests, TypeScript, Next.js production build, and OpenNext/Cloudflare build on the foundation commit.

## Task 2: Authentication and member profile experience

**Files:** Sign-in/sign-up pages, auth callback, server actions, profile editor, account-aware header/dashboard, profile SQL migrations, and auth input tests.

**Interfaces:**
- validateSignUpInput accepts fullName, email, password, and accountType (client/freelancer/both) and returns field-level errors or normalized values.
- validateSignInInput accepts email/password and preserves password characters exactly.
- validateProfileInput normalizes handle/country code/skills and rejects invalid portfolio URL schemes.
- signUpAction stores the chosen account type only as member profile metadata; it is never used to grant admin permissions.
- signInAction uses Supabase password auth; signOutAction clears the cookie-backed session.
- updateProfileAction verifies getClaims() on the server and updates only the current member's row.
- /auth/callback exchanges the one-time email confirmation code and allows only same-origin relative next paths.

**Steps:**
- [x] Write validation tests before implementation; observe missing-module test failure.
- [x] Add signup/sign-in/profile validation and run the same six tests: all pass locally.
- [x] Add signup/sign-in forms, server actions, email confirmation callback, and protected dashboard/profile pages.
- [x] Extend profile schema and RLS so owners can read private profiles and update their own allowed columns.
- [ ] GitHub Actions must validate the full application after this commit.
- [ ] Apply both profile migrations to a dedicated LANCERIVO Supabase project and verify signup, email callback, session refresh, profile update, and two-user RLS isolation. No dedicated project currently exists, so this live integration step remains blocked until one is created.

## Task 3: Jobs and proposal workflow

**Files:** Jobs/proposals migration, domain service modules, job detail/post-job/dashboard routes and tests.

- Only the client owner may create/update/close a job.
- Public discovery returns open and published jobs.
- Authenticated freelancers submit proposals only to open jobs.
- Proposals are visible only to their author and owning client.
- Test listing visibility, owner-only writes, closed-job proposal rejection and cross-account access denial.
- Commit: feat: add jobs and proposals.

## Task 4: Gigs and order lifecycle

**Files:** Gigs/orders migration, domain services, gig detail/create and buyer/seller views.

- Freelancer owner controls gig/package mutations.
- Order stores an immutable snapshot of agreed package content and price.
- Buyer and seller are the only readers of an order.
- State values: requested, accepted, in_progress, delivered, revision_requested, completed, cancelled.
- No payment status or escrow balance in v1.
- Test package ownership, snapshot immutability, participant access and invalid transitions.
- Commit: feat: add gigs and order workflow.

## Task 5: Messaging, notifications, moderation and hardening

**Files:** Messaging, notification, moderation and audit migrations; services; dashboards; admin routes; CI and deployment docs.

- Conversation members only can read/send messages.
- Notifications are recipient-only.
- Moderation requires a server-verified admin role outside user-editable metadata.
- Consequential admin actions append audit records.
- Test non-member denial, recipient isolation, admin denial, audit append-only behavior and backup/restore.
- Commit: feat: add messaging and marketplace moderation.

## Unresolved release decisions

- Supabase project is not connected; migrations are authored but not applied remotely.
- The user must choose an organization for a new Supabase project. Check the quote and get explicit approval before creating any nonzero-cost resource.
- Domain/DNS ownership is unverified; do not configure a custom domain.
- OAuth providers and identity verification policy need release decisions.
- Payment/escrow/payout/tax/refunds/disputes need separate design and approval.
- Production launch needs backup/restore, abuse controls, monitoring, legal pages and cost review.
