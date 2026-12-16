# LANCERIVO

**Your talent. Global opportunities.**

LANCERIVO is an international jobs + gigs marketplace. Clients can publish project briefs and discover fixed-price services; freelancers can apply to projects and package repeatable services.

## Current development status

The first foundation slice provides:

- A responsive, English-first public marketplace website.
- Search navigation for `/jobs` and `/gigs`.
- Honest empty states: no fabricated job posts, gig listings, ratings, or user totals.
- Cloudflare Workers deployment configuration through the OpenNext adapter.
- Supabase browser/server client helpers and a first public-profile migration with Row-Level Security.
- GitHub Actions checks for unit tests, TypeScript, Next.js build, and Cloudflare build output.

User authentication flows, live listings, proposals, orders, messaging, moderation, and admin tools are not implemented yet.

## Stack

- Next.js App Router + React + TypeScript
- Cloudflare Workers + OpenNext adapter
- Supabase Auth + PostgreSQL + Row-Level Security
- Node.js 22

Cloudflare currently recommends vinext for new Next.js Workers apps, but its own documentation marks vinext as beta. This project starts with the OpenNext adapter to prioritize the established Next.js deployment path while compatibility is evaluated.

## Local development

1. Install Node.js 22 and npm.
2. Copy `.env.example` to `.env.local`.
3. Add the Supabase project URL and publishable key when a Supabase project is ready.
4. Install and run:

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

Apply the SQL migration in `supabase/migrations/202612160001_profiles.sql` to a new Supabase project. The migration creates public member profiles, a signup trigger, and Row-Level Security policies. Do not add a service-role key to browser-exposed environment variables.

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
- No fake marketplace inventory or fabricated social proof is permitted.
