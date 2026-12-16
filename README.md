# LANCERIVO

**Your talent. Global opportunities.**

LANCERIVO is an international jobs + gigs marketplace. Clients can publish project briefs and discover fixed-price services; freelancers can apply to projects and package repeatable services.

## Current development status

The first three implementation slices provide:

- A responsive, English-first public marketplace website.
- Search navigation for Jobs and Gigs.
- Honest empty states: no fabricated job posts, gig listings, ratings, or user totals.
- Cloudflare Workers configuration through the OpenNext adapter.
- Supabase browser/server client helpers and cookie-based session refresh.
- Email/password signup and sign-in for Client, Freelancer, or Both account types.
- Email confirmation callback and server-verified protected dashboard.
- Profile editor with display name, handle, headline, country code, bio, skills, and portfolio URL.
- Jobs discovery and search, client job posting and editing, proposal submission, client proposal review, and job close/reopen controls.
- Proposal shortlist, accept, and reject actions; accepting one proposal automatically closes the job.
- PostgreSQL Row-Level Security for profile, job, and proposal ownership boundaries.
- GitHub Actions checks for unit tests, TypeScript, Next.js build, and Cloudflare build output.

The application code and migrations are in place, but live registration, job posting, and proposal persistence are **not active yet**. A dedicated LANCERIVO Supabase project still needs to be created and connected. No other project is being reused, and no database migrations have been applied remotely.

Gigs, service packages, orders, messaging, notifications, moderation, and admin tools remain future implementation slices. OAuth providers, password reset, and profile image uploads are not included yet.

## Stack

- Next.js App Router + React + TypeScript
- Cloudflare Workers + OpenNext adapter
- Supabase Auth + PostgreSQL + Row-Level Security
- Node.js 22

Cloudflare currently recommends vinext for new Next.js Workers apps, but its own documentation marks vinext as beta. This project starts with the OpenNext adapter to prioritize the established Next.js deployment path while compatibility is evaluated. OpenNext currently warns that Node.js middleware support on Cloudflare is experimental; cookie-based Supabase session refresh needs a runtime test on the actual Worker before production.

## Local development

1. Install Node.js 22 and npm.
2. Copy `.env.example` to `.env.local`.
3. Add the dedicated LANCERIVO Supabase project URL and publishable key.
4. Set `NEXT_PUBLIC_APP_URL` to the deployed origin before enabling email confirmation.
5. Install and run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verification

```bash
npm test
npm run typecheck
npm run build
npm run cf:build
```

## Supabase setup

Apply migrations in timestamp order:

1. `supabase/migrations/202612160001_profiles.sql`
2. `supabase/migrations/202612160002_profile_details.sql`
3. `supabase/migrations/202612160003_jobs_proposals.sql`

Migrations create member profiles, private trigger helpers, jobs, proposals, ownership rules, public job discovery, participant-only proposal access, and proposal state-transition constraints. An accepted proposal closes the job and a partial unique index prevents a second accepted proposal for the same job. Closed jobs with accepted proposals cannot be reopened.

Do not add a Supabase service-role key to browser-exposed environment variables. The database migrations have not been run against a live LANCERIVO project yet, so two-user RLS testing remains a release gate.

## Cloudflare preview and deployment

```bash
npm run preview
npm run deploy
```

These commands require an authenticated Cloudflare account. `npm run deploy` is intentionally not run as part of repository setup; production deployment requires a separately approved Cloudflare configuration and domain decision.

## Product boundaries for v1

- Jobs + Gigs hybrid marketplace.
- One account can act as a client, freelancer, or both.
- Payment processing, escrow, wallet, withdrawals, and commission collection are deferred to a later security/compliance phase.
- No fake marketplace inventory or fabricated social proof.
- No paid resources or production deployment without explicit approval.
