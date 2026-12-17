# LANCERIVO

**Your talent. Global opportunities.**

LANCERIVO is an international jobs + gigs marketplace. Clients can publish project briefs, submit order requests for fixed-price services, and discover independent talent. Freelancers can apply to projects and package repeatable services into Basic, Standard, and Premium offers.

## Current development status

The current development branch provides:

- Responsive English-first marketplace pages, Jobs and Gigs discovery, and search.
- Client, Freelancer, and dual-role signup/sign-in screens, email confirmation callback, member dashboard, and profile editing.
- Job posting, editing, public discovery, freelancer proposals, client review, shortlist, acceptance, and job close/reopen.
- Freelancer service publishing and management with Basic, Standard, and Premium packages.
- Buyer/seller order requests, immutable package snapshots, order state changes, delivery history, revision requests, and completion.
- Private two-party proposal/order conversations, append-only messages, and recipient-only in-app notifications.
- Member reports for Jobs, Gigs, and profiles.
- Trusted admin moderation workspace, report review, target hiding, and immutable moderation audit history. Members cannot republish jobs, gigs, or public profiles hidden by admin moderation.
- PostgreSQL Row-Level Security, database constraints, and private trigger functions across the marketplace domains.
- GitHub Actions verification: 64 tests passing, TypeScript clean, Next.js production build passing, and Cloudflare OpenNext build passing.
- Migration release-readiness tests verify all 14 application tables enable RLS, privileged functions pin an empty `search_path` and revoke default execution, SQL bodies are balanced, and migration files are ordered.
- Latest verified application baseline commit: `f18e829d500a011f3e273087e3655e337617d619`.
- GitHub-connected Vercel preview deployments for this branch.

The application code and migrations are in place, but live account registration, marketplace persistence, cross-account RLS isolation, and moderation workflows are **not active yet**. A dedicated LANCERIVO Supabase project still needs to be created and connected. Migrations have not been applied to a live database, and no administrator has been provisioned. No other project is being reused.

## Stack

- Next.js App Router + React + TypeScript
- Vercel Git-connected preview deployments
- Cloudflare Workers + OpenNext adapter (alternative hosting path; middleware compatibility must be tested)
- Supabase Auth + PostgreSQL + Row-Level Security
- Node.js 22

The latest verified Vercel Preview deployment (application baseline `f18e829`) is available at:

- https://lancerivo-qw6uubm1b-tasnimamin38-4884s-projects.vercel.app

Stable branch preview alias:

- https://lancerivo-git-feat-v1-foundation-tasnimamin38-4884s-projects.vercel.app

Latest verified baseline CI: https://github.com/mst-morshida-nahar/lancerivo/actions/runs/49719101916. New commits on `feat/v1-foundation` automatically produce Vercel Preview deployments. This preview does not mean Supabase is connected, and it is not the Production deployment.

## Local development

1. Install Node.js 22 and npm.
2. Copy `.env.example` to `.env.local`.
3. Add a dedicated LANCERIVO Supabase project URL and publishable key.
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
5. `supabase/migrations/202612160005_messaging_notifications.sql`
6. `supabase/migrations/202612160006_admin_moderation.sql`

Do not place a Supabase service-role key in browser-exposed environment variables. Each transactional table uses Row-Level Security. Live two-account RLS verification remains a launch gate.

### Provisioning the first trusted administrator

Migration 006 intentionally creates no admin account automatically. After the LANCERIVO Supabase project exists, a database owner must provision the first admin from the Supabase SQL Editor using an exact account email:

```sql
insert into private.admin_members (user_id)
select id
from auth.users
where lower(email) = lower('YOUR_ADMIN_EMAIL')
on conflict (user_id) do update set is_active = true;
```

Replace `YOUR_ADMIN_EMAIL` with the email of the account that should receive trusted admin access. Run this only as the database owner. No signup form or editable profile field can grant this role.

To revoke access, run:

```sql
update private.admin_members
set is_active = false
where user_id = (
  select id from auth.users
  where lower(email) = lower('YOUR_ADMIN_EMAIL')
);
```

## Product and release boundaries

- Jobs + Gigs hybrid marketplace.
- One account can act as a client, freelancer, or both.
- Payment processing, escrow, wallet, withdrawals, payout, tax collection, and commission collection are excluded from v1.
- No fake marketplace inventory, fabricated social proof, or automatic admin privileges.
- No paid resources or production deployment without explicit approval.
