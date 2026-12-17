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

## Task 5: Private messaging and in-app notifications

**Files:** `src/lib/marketplace/messaging-validation.mjs` and tests; message persistence helpers and tests; `src/app/actions/messaging.ts`; `supabase/migrations/202612160005_messaging_notifications.sql`; message start form; inbox/thread pages; notifications page; header links; proposal and order conversation entry points; styles.

**Status:** Implemented on the current branch in commit `4a9f47ceaa91acb1bb0b7646442ca6e30d468779`. GitHub Actions, Next.js, TypeScript, and OpenNext builds passed on that commit. The migration still requires application to a dedicated Supabase project and two-user RLS verification.

**Interfaces and behavior:**
- A conversation is linked to exactly one proposal or gig order. There is no standalone direct-message path in v1.
- A database trigger derives exactly two participants from the proposal (job client and proposal freelancer) or order (buyer and seller). The authenticated caller must be one of them.
- One conversation exists per proposal or order. Repeated starts return the existing conversation.
- Messages are append-only, have a body of 1–4,000 characters, and are readable only by conversation members. Sender identity is derived from verified claims and database policy.
- Database triggers create in-app notifications for proposal submission/status changes, order creation/status changes, and new messages. Notifications are readable only by the recipient; only the recipient may set read_at.
- Message and notification access is enforced by RLS, not only page/action checks.

**Steps:**
- [x] Write message/context validation, persistence mapping, and migration security tests first; observe expected failure.
- [x] Implement message validation and persistence mapping helpers; verify targeted tests and full suite.
- [x] Add conversation, participant, message, and notification tables with RLS and private trigger functions.
- [x] Add create/open conversation, send message, mark notification read, inbox, thread, and notification screens.
- [x] Add conversation entry points to job proposal review and gig order pages.
- [x] GitHub Actions validated the current branch, TypeScript, Next.js production build, and OpenNext/Cloudflare build on commit `4a9f47ceaa91acb1bb0b7646442ca6e30d468779`.
- [ ] Apply migration 005 to the dedicated LANCERIVO Supabase project and test a two-account proposal conversation and order conversation, sender-only messaging, non-member denial, and recipient-only notification isolation.

## Task 6: Admin moderation and release hardening

**Files:** private trusted-admin registry, moderation validation/persistence, member reports, protected admin routes/actions, moderation triggers, and append-only audit migration.

**Implementation notes:**
- `private.admin_members` is private, has no authenticated table grants, and is populated only by a trusted database owner.
- `public.is_current_admin()` returns only the caller's boolean role state. `public.review_moderation_report()` rechecks the trusted role inside an atomic database transaction.
- Members can report Jobs, Gigs, or profiles; they can read only their own report records.
- Admins can review reports, close jobs, pause gigs, or hide public profiles.
- Moderation audit rows record actor, target, action, before/after state, and timestamp.
- Database triggers prevent owners from reopening jobs, republishing gigs, or re-exposing profiles hidden by admin moderation. Only a trusted admin can reverse that state.

**Steps:**
- [x] Write moderation validation, persistence, RLS, audit, and owner-republish guard tests before implementation.
- [x] Add private trusted admin registry; no signup/profile field can grant admin.
- [x] Add job/gig/profile report forms and report-specific ownership rules.
- [x] Add admin report queue and atomic review/hide operations.
- [x] Add append-only audit trail and admin-only audit visibility.
- [x] Add database guards blocking owners from reversing admin moderation.
- [x] GitHub Actions run 49718398165 passed: 53 tests, 0 failed; TypeScript, Next.js production build, and OpenNext/Cloudflare build all passed.
- [ ] Apply migrations 001–006 to a dedicated Supabase project. Provision the first trusted admin manually, then verify admin denial for normal users, report privacy, target hiding, append-only audit, and owner re-publication denial using two or more real accounts.

## Task 7: Release readiness and migration security regression suite

**Files:** `src/lib/marketplace/release-readiness.test.mjs`, `README.md`, and this implementation plan.

**Verification behavior:**
- Confirm all six versioned SQL migrations exist in strictly increasing, unique timestamp order.
- Inspect all tables created across the migrations and fail if any table is missing `ENABLE ROW LEVEL SECURITY`.
- Inspect every `SECURITY DEFINER` function and fail if it lacks `SET search_path = ''` or an explicit revoke of default execution from `PUBLIC`, `anon`, and `authenticated`.
- Restrict public-schema `SECURITY DEFINER` functions to the reviewed admin RPCs: `public.is_current_admin` and `public.review_moderation_report`.
- Fail on odd SQL dollar-quote delimiters.
- Keep README and plan deployment/test references aligned with the verified application baseline.

**Steps:**
- [x] Add release-readiness tests for migration order, RLS coverage, privileged function hardening, SQL delimiter balance, and deployment documentation.
- [x] Observe the expected RED result: 63 passed, 1 failed because README did not identify the verified application baseline commit.
- [x] Update README and this plan with the 64-test suite target, verified baseline SHA, and current Vercel Preview reference.
- [x] GitHub Actions run [49946221063](https://github.com/mst-morshida-nahar/lancerivo/actions/runs/49946221063) passed: 64 tests, 0 failed; TypeScript, Next.js production build, and OpenNext/Cloudflare build all passed on commit `447775d53eeee1ff3b0483f3777dfb766cd31239`.
- [ ] Apply migrations 001–006 to a dedicated LANCERIVO Supabase project and run live two-user RLS and transactional workflow tests.

## Current deployment

- Vercel Project: lancerivo, connected to mst-morshida-nahar/lancerivo.
- Verified application baseline commit: `f18e829d500a011f3e273087e3655e337617d619`.
- Latest verified Preview (application baseline `f18e829`): https://lancerivo-35qyv1flw-tasnimamin38-4884s-projects.vercel.app
- Stable branch alias: https://lancerivo-git-feat-v1-foundation-tasnimamin38-4884s-projects.vercel.app
- Release-readiness suite expects 64 tests, including migration RLS and privileged-function checks.
- This is a Preview deployment, not a Production custom-domain launch.

## Unresolved release decisions

- No dedicated LANCERIVO Supabase project exists yet; migrations are authored but not applied remotely. Live signup, persistence, cross-account RLS, and moderation integration are not verified.
- The user must choose an organization for a new Supabase project. Check the quote and get explicit approval before creating any nonzero-cost resource.
- Domain/DNS ownership is unverified; do not configure a custom domain.
- OAuth providers and identity verification policy need release decisions.
- Payment/escrow/payout/tax/refunds/disputes need separate design and approval.
- Production launch needs backup/restore, abuse controls, monitoring, legal pages, runtime verification, and cost review.
