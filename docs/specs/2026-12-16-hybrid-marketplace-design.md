# LANCERIVO — Hybrid Marketplace v1 Design Specification

**Status:** Approved direction; implementation in progress  
**Product model:** Jobs + Gigs hybrid marketplace  
**Primary language:** English  
**Audience:** International clients and independent freelancers

## 1. Product intent

LANCERIVO is an international marketplace where clients can publish project briefs and freelancers can submit proposals, while freelancers can also publish fixed-price service packages (Gigs) that clients can order.

A member may act as a client, a freelancer, or both. The marketplace must support both project-based hiring and productized services without forcing users into separate accounts.

## 2. v1 scope

### Public marketplace
- Responsive, SEO-friendly landing page.
- Job and service discovery routes with search and category entry points.
- Public freelancer profile pages.
- Clear empty states when there are no live records; never invent jobs, gigs, ratings, reviews, transactions, user counts, or trust badges.

### Accounts and profiles
- Email/password signup and sign-in, then approved social login providers when configured.
- Profile display name, handle, avatar, headline, location, skills, portfolio, and account type.
- Account type values: client, freelancer, or both.
- Members may update their own profile only.

### Jobs and proposals
- Clients create, edit, close, and review their own project briefs.
- Freelancers search/filter open jobs and submit proposals.
- A proposal is visible to its author and the owning client only.
- Clients can shortlist, accept, or reject proposals; acceptance creates a project contract record in a later implementation task.

### Gigs and orders
- Freelancers create and manage service listings and packages.
- Packages have a clear title, scope, delivery estimate, revisions, and price.
- Clients submit an order request for a selected package.
- Sellers manage their own gig orders; buyers can see only their orders.

### Messaging and administration
- Private client/freelancer conversations connected to a job, proposal, or order.
- Notifications for proposal, order, message, and status changes.
- Admin moderation for accounts and listings, with audit records for consequential actions.

## 3. Explicit exclusions for v1

- No payment processing, escrow, wallet, withdrawal, or commission collection in the first release.
- No fake listings or seeded production activity.
- No public access to private messages, proposals, or orders.
- No microservices until scale or operational constraints justify them.

Payment and escrow require a separately reviewed compliance, fraud, dispute, and provider integration design before implementation.

## 4. Architecture

### Approved platform direction
- Next.js App Router, React, TypeScript.
- Cloudflare Workers for application hosting.
- Supabase Auth and PostgreSQL for identity and transactional data.
- Supabase Row-Level Security (RLS) for tenant/member data boundaries.
- Cloudflare R2 may be introduced for portfolio and gig media after upload authorization and file validation are designed.

### Cloudflare adapter decision
Cloudflare's current Next.js guide recommends vinext but marks it beta. The initial repository uses the OpenNext Cloudflare adapter to favor the established Next.js deployment route. Re-evaluate vinext after the app's compatibility needs are known; do not switch adapters without a build/route/auth verification pass.

### Application organization
Use a modular monolith with domain boundaries:
- identity: authentication and profile ownership.
- jobs: job briefs and discovery.
- proposals: freelancer applications and client review.
- gigs: service listings and packages.
- orders: gig-order lifecycle.
- messaging: private conversations and messages.
- notifications: in-app events.
- admin: moderation and audit actions.

## 5. Data ownership and security

- Every private record has an explicit owner or participant relationship.
- RLS is enabled on all user-owned and transaction-related tables.
- Public profile selection returns only fields intended for public display.
- A user cannot read or mutate another user's private proposal, order, or conversation.
- Admin privileges are not derived from user-editable profile metadata.
- Supabase service-role credentials are server-only and must never be exposed through NEXT_PUBLIC variables.
- Server-side authorization must verify claims; getSession() alone is not an authorization check.
- Uploads must validate file type, size, ownership, and object path before R2 integration.

## 6. Initial data model

| Domain | Core tables | Main ownership rule |
|---|---|---|
| Identity | profiles | Member can update only their profile; public read only when visible |
| Jobs | jobs | Client owner controls job mutations; open jobs are publicly discoverable |
| Proposals | proposals | Visible to proposal author and job owner |
| Gigs | gigs, gig_packages | Freelancer owner controls listing and packages |
| Orders | gig_orders, order_deliveries | Buyer and seller only |
| Messaging | conversations, conversation_members, messages | Conversation members only |
| Notifications | notifications | Recipient only |
| Admin | moderation_reports, audit_events | Role-restricted; append-only audit records where possible |

The exact column definitions and state transitions will be added alongside each domain migration, not guessed into one oversized initial migration.

## 7. First delivery slice

The first slice provides the public brand shell, working Jobs/Gigs search URL navigation, real empty states, Cloudflare build configuration, Supabase client helpers, and an initial public-profile migration. It does not claim that authentication, live inventory, proposals, orders, or payments are already operational.

## 8. Product success criteria

- A new visitor can understand the two marketplace paths within the first viewport.
- Job and service searches preserve and encode a user's query safely in the URL.
- The layout works on desktop and mobile without horizontal overflow.
- No unverified social proof or fake inventory appears.
- Every protected domain action is backed by server-side authorization and RLS before release.
- Production launch is blocked until Supabase backup/restore, abuse controls, observability, and domain ownership are verified.

## 9. Deployment and cost guardrails

- Prefer Cloudflare and Supabase free tiers during development.
- Do not create paid resources, upgrade plans, enable paid add-ons, or deploy production without explicit approval.
- Supabase free-tier pause/backup limitations must be considered before a public production launch.
- Domain availability and trademark clearance are separate checks; this specification does not claim lancerivo.com is available or legally cleared.


## 10. Messaging and notification implementation decisions

- A conversation is attached to exactly one existing proposal or gig order. A proposal already links the conversation to its job; an order links it to its purchased service.
- v1 does not create unrestricted member-to-member direct messages.
- Each conversation has exactly two participants, derived from its proposal or order by a database trigger. The caller must be one of those participants; clients cannot add arbitrary members.
- Messages are append-only. Only conversation participants can read them, and only a participant can send a message as their own authenticated identity.
- Starting a conversation is idempotent for its context: one conversation per proposal and one per gig order.
- In-app notifications are created atomically by database triggers for new proposals, proposal status changes, new orders, order status changes, and new messages.
- A notification is visible only to its recipient. The recipient may mark it read; members cannot create, retarget, or delete notifications directly.
- v1 messaging notifications are in-app only. Email alerts, push notifications, standalone direct messages, file attachments, and message editing are deferred.

## 11. Admin moderation implementation decisions

- Admin access is represented by a server/database-owned private role record, never by profile fields or user-editable auth metadata.
- The application must fail closed when an admin role cannot be verified.
- Reports cover jobs, gigs, and member profiles. Reporter access is limited to their own reports; admins can review and resolve all reports.
- Moderator decisions and listing/account status changes append audit records. Audit entries are immutable to normal clients.
- The initial administrator is provisioned manually by a trusted database owner after the LANCERIVO Supabase project exists; no public signup path may grant admin access.
