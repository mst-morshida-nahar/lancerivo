# LANCERIVO

**Your talent. Global opportunities.**

LANCERIVO is an international jobs + gigs marketplace. Clients can publish project briefs and discover fixed-price services; freelancers can apply to projects and package repeatable services.

## Current development status

The first two implementation slices provide:

- A responsive, English-first public marketplace website.
- Search navigation for `/jobs` and `/gigs`.
- Honest empty states: no fabricated job posts, gig listings, ratings, or user totals.
- Cloudflare Workers deployment configuration through the OpenNext adapter.
- Supabase browser/server client helpers and cookie-based session refresh.
- Email/password signup and sign-in actions for client, freelancer, or both account types.
- Email confirmation callback and server-verified protected dashboard.
- Member profile editor with display name, handle, headline, country code, bio, skills, and portfolio URL.
- Profile RLS policies and database-level field constraints.
- GitHub Actions checks for unit tests, TypeScript, Next.js build, and Cloudflare build output.

The application code is in place, but live registration and profile persistence are **not active yet**. A dedicated LANCERIVO Supabase project still needs to be created and connected. No other project is being reused.

Jobs, proposals, gig listings, orders, messaging, moderation, and admin tools are still future slices. OAuth providers, password reset, and profile image uploads are not included in this authentication release.

## Stack

- Next.js App Router + React + TypeScript
- Cloudflare Workers + OpenNext adapter
- Supabase Auth + PostgreSQL + Row-Level Security
- Node.js 22

Cloudflare currently recommends vinext for new Next.js Workers apps, but its own documentation marks vinext as beta. This project starts with the OpenNext adapter to prioritize the established Next.js deployment path while compatibility is evaluated.

## Local development

1. Install Node.js 22 and npm.
2. Copy `.env.example` to `.env.local`.
3. Add the LANCERIVO Supabase project URL and publishable key.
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

The migrations create member profiles, signup profile creation, non-exposed trigger helpers, and Row-Level Security policies. Public profiles are readable by visitors; each signed-in member can also read and update their own private profile. Do not add a service-role key to browser-exposed environment variables.

## Cloudflare preview and deployment

```bash
npm run preview
npm run deploy
```

These commands require an authenticated Cloudflare account. `npm run deploy` is intentionally not run as part of repository setup; production deployment requires a separately approved Cloudflare configuration and domain decision.

## Product boundaries for v1

- Jobs + Gigs hybrid marketplace.
- One account can act as a client, freelancer, or both.
- Payment processing, escrow, and commission collection are deferred to a later security/compliance phase.
- No fake marketplace inventory or fabricated social proof.
- No paid resources or production deployment without explicit approval.
