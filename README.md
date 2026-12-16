# LANCERIVO

**Your talent. Global opportunities.**

LANCERIVO is an international jobs + gigs marketplace. Clients can publish project briefs, submit order requests for fixed-price services, and discover independent talent. Freelancers can apply to projects and package repeatable services into Basic, Standard, and Premium offers.

## Current development status

The first four implementation slices provide:

- A responsive, English-first public marketplace website with real empty states and search for Jobs and Gigs.
- Email/password signup and sign-in for Client, Freelancer, or Both account types, email confirmation callback, protected dashboard, and member profile editing.
- Jobs discovery, client job posting/editing/close/reopen, freelancer proposals, and client shortlist/accept/reject review.
- Freelancer service publishing, editable Basic/Standard/Premium packages, public service discovery, and seller-owned listing controls.
- Client order requests with an immutable snapshot of the selected gig and package price.
- Buyer/seller order workspace, seller acceptance and start-work steps, append-only delivery history, buyer revision requests, and completion.
- PostgreSQL Row-Level Security for profiles, jobs, proposals, gigs, packages, orders, and order-delivery records.
- Database constraints and triggers for ownership, package availability, order state transitions, immutable order snapshots, and sequential delivery history.
- GitHub Actions checks for unit tests, TypeScript, Next.js build, and Cloudflare build output.
- A linked Vercel project and GitHub deployment integration.

The application code and migrations are in place, but live registration, job posting, proposals, service publishing, and order persistence are **not active yet**. A dedicated LANCERIVO Supabase project still needs to be created and connected. Migrations have not been applied remotely, and cross-account RLS behavior has not yet been tested against a live database. No other project is being reused.

Messaging, notifications, moderation, admin tools, OAuth providers, password reset, and profile/media uploads remain future slices. Payment processing, escrow, wallets, withdrawals, and commission collection remain excluded from v1.

## Stack

- Next.js App Router + React + TypeScript
- Cloudflare Workers + OpenNext adapter (planned primary hosting path)
- Vercel Git-connected preview/deployment project
- Supabase Auth + PostgreSQL + Row-Level Security
- Node.js 22

Cloudflare's Next.js adapter reports Node.js middleware support as experimental. Cookie-based Supabase session refresh must be runtime-tested on the actual Cloudflare Worker before that hosting path is considered production-ready.

## Vercel project

The GitHub repository is connected to the Vercel project **lancerivo**. The deployed site is available at:

- https://lancerivo.vercel.app

New commits pushed to the connected Git branch can trigger Vercel deployments. The current Vercel deployment is a website preview; it does not mean the Supabase backend is connected.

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
4. `supabase/migrations/202612160004_gigs_orders.sql`

The migrations create member profiles, jobs, proposals, public gig listings, fixed-price packages, buyer/seller-only orders, immutable order snapshots, and append-only delivery history. Order status transitions and role checks are enforced in PostgreSQL as well as server actions.

Do not add a Supabase service-role key to browser-exposed environment variables. The migrations have not been run against a live LANCERIVO project yet, so signup, order creation, and two-user RLS isolation remain release gates.

## Cloudflare preview and deployment

```bash
npm run preview
npm run deploy
```

These commands require an authenticated Cloudflare account. `npm run deploy` is intentionally not run as part of repository setup; production deployment requires a separately approved Cloudflare configuration and domain decision.

## Product boundaries for v1

- Jobs + Gigs hybrid marketplace.
- One account can act as a client, freelancer, or both.
- No payment processing, escrow, wallet, withdrawals, or commission collection in v1.
- No fake marketplace inventory or fabricated social proof.
- No paid resources or production deployment without explicit approval.
