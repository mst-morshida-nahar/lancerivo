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
- [x] GitHub Actions validated unit tests, TypeScript, Next.js production build, and OpenNext/Cloudflare build.

## Task 2: Authentication and member profile experience

**Files:** Sign-in/sign-up pages, auth callback, server actions, profile editor, account-aware header/dashboard, profile SQL migrations, and auth input tests.

**Interfaces:**
- validateSignUpInput accepts fullName, email, password, and accountType (client/freelancer/both) and returns field-level errors or normalized values.
- validateSignInInput accepts email/password and preserves password characters exactly.
- validateProfileInput normalizes handle/country code/skills and rejects invalid portfolio URL schemes.
- signUpAction stores the chosen account type only as a member profile preference; it never grants admin permissions.
- signInAction uses Supabase password auth; signOutAction clears the cookie-backed session.
- updateProfileAction verifies getClaims() on the server and updates only the current member's row.
- /auth/callback exchanges the one-time email confirmation code and allows only same-origin relative next paths.

**Steps:**
- [x] Write validation tests before implementation; observe expected missing-module test failure.
- [x] Add signup/sign-in/profile validation and run six auth tests successfully.
- [x] Add signup/sign-in forms, server actions, email confirmation callback, and protected dashboard/profile pages.
- [x] Extend profile schema and RLS so owners can read private profiles and update their own allowed columns.
- [x] GitHub Actions validated 10 total tests, TypeScript, Next.js production build, and OpenNext/Cloudflare build.
- [ ] Apply profile migrations to a dedicated LANCERIVO Supabase project and verify signup, email callback, session refresh, profile update, and two-user RLS isolation.

## Task 3: Jobs and proposal workflow

**Files:** `src/lib/marketplace/marketplace-validation.mjs`, validation tests and declaration file; `src/lib/marketplace/persistence.mjs` and tests; `src/app/actions/marketplace.ts`; jobs listing, posting, editing, and dynamic detail routes; Job/Proposal forms; jobs/proposals migration; dashboard CTA; jobs/proposal styles.

**Interfaces and behavior:**
- validateJobInput normalizes a project title, description, category, fixed/hourly budget range, three-letter currency, and remote/onsite/hybrid workplace.
- validateProposalInput accepts a cover letter, proposed budget, and integer delivery estimate.
- Persistence mapping helpers convert camelCase validated form values to explicit PostgreSQL snake_case columns and accept participant IDs only from the server's verified user claim.
- createJobAction verifies claims, checks Client/Both profile type, and inserts a job owned by the authenticated member. Job state and published timestamp are database defaults; insert permissions do not allow clients to forge either field.
- Public discovery reads published open jobs only; the job owner can also read their own closed job.
- A job owner can edit, close, or reopen their job. An accepted-proposal job is terminal and cannot be reopened.
- submitProposalAction verifies claims, requires Freelancer/Both profile type, rejects own-job applications, and inserts a proposal for an open job. Proposal initial status is database default and cannot be forged by direct insert.
- Proposal reads are restricted to the applicant and the owning client.
- A client may shortlist, accept, or reject a submitted/shortlisted proposal; a freelancer may withdraw their own active proposal.
- A database trigger enforces valid proposal status transitions. A partial unique index allows at most one accepted proposal per job, and acceptance closes the job.

**Steps:**
- [x] Write four job/proposal validation tests before implementation; observe expected missing-module failure.
- [x] Add validation implementation; same four tests pass locally.
- [x] Add jobs/proposals SQL migration with RLS, ownership, unique acceptance, and status transition rules.
- [x] Add public job listing, posting/edit forms, job detail, proposal submission, client review actions, job close/reopen controls, and dashboard link.
- [x] Add and pass database-mapping tests for camelCase form values to PostgreSQL snake_case columns; server-side user IDs are included by the mapping helpers.
- [x] GitHub Actions validated all 16 tests, TypeScript, Next.js production build, and OpenNext/Cloudflare build on commit 33028b153934bcc6e0a6e284cb333c4010a6366f.
- [ ] Apply migration 003 to the dedicated LANCERIVO Supabase project and verify client/freelancer actions, closed-job rejection, proposal privacy, acceptance/auto-close, and two-user RLS isolation.

## Task 4: Gigs and order lifecycle

**Files:** `src/lib/marketplace/gigs-validation.mjs` and tests; `src/lib/marketplace/gigs-persistence.mjs` and tests; gigs/orders migration; Gig package form; public service routes; seller service management; buyer/seller order pages; order delivery form; marketplace actions; dashboard CTAs.

**Interfaces and behavior:**
- validateGigInput normalizes a service title, scope, category, search tags, and 1–3 package tiers. Basic is required; Standard and Premium are optional.
- Each package has a title, included scope, fixed price/currency, delivery days, and revision allowance.
- validateGigOrderInput requires a useful buyer brief; validateOrderDeliveryInput validates a seller delivery note.
- Persistence helpers map authenticated seller/buyer IDs into explicit PostgreSQL columns; order snapshots are created by a database trigger, not trusted form input.
- createGigAction creates a draft listing, saves its packages, then publishes only when an active Basic package exists.
- A freelancer owner can edit service details/packages and pause or republish their listing.
- Public service discovery returns published gigs and active packages only.
- A Client/Both member can request an order on an active package. The database snapshots the service, tier, scope, fixed price, currency, delivery estimate, and revisions so later seller edits cannot rewrite an existing agreement.
- Orders are readable only by their buyer and seller. The seller can accept, start work, cancel, and submit deliveries. A buyer can cancel a request, request a revision, or complete a delivered order.
- Delivery entries are append-only and numbered sequentially. A submitted delivery moves the order into delivered; a buyer revision request returns it to revision_requested.
- No payment status, escrow balance, payout, withdrawal, or commission exists in this release.

**Steps:**
- [x] Write gig validation, order-transition, and persistence mapping tests before implementation; GitHub Actions observed the expected missing-module failure.
- [x] Add validation and persistence helpers; GitHub Actions validated the same test suite after implementation.
- [x] Add Gigs/Orders schema with RLS, package-tier uniqueness, immutable order snapshots, status-transition guard, and append-only delivery history.
- [x] Add public gig discovery, freelancer create/edit/manage flows, buyer order requests, buyer/seller order views, and delivery workflow.
- [x] GitHub Actions validated 28 tests, TypeScript, Next.js production build, and OpenNext/Cloudflare build on commit 2156e83beb348c4490c79b3045dea610b5544cad.
- [ ] Apply migration 004 to the dedicated LANCERIVO Supabase project and verify seller/buyer isolation, package snapshot immutability, order transitions, append-only deliveries, and two-user RLS isolation.

## Task 5: Messaging, notifications, moderation and hardening

**Files:** Messaging, notification, moderation and audit migrations; services; dashboards; admin routes; CI and deployment docs.

- Conversation members only can read/send messages.
- Notifications are recipient-only.
- Moderation requires a server-verified admin role outside user-editable metadata.
- Consequential moderation actions append audit records.
- Test non-member denial, recipient isolation, admin denial, audit append-only behavior and backup/restore.
- Commit: feat: add messaging and marketplace moderation.

## Unresolved release decisions

- Supabase project is not connected; migrations are authored but not applied remotely.
- The user must choose an organization for a new Supabase project. Check the quote and get explicit approval before creating any nonzero-cost resource.
- Domain/DNS ownership is unverified; do not configure a custom domain.
- OAuth providers and identity verification policy need release decisions.
- Payment/escrow/payout/tax/refunds/disputes need separate design and approval.
- Production launch needs backup/restore, abuse controls, monitoring, legal pages and cost review.
