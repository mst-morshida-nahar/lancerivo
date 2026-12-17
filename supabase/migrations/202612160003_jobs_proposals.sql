-- LANCERIVO v1: jobs and freelancer proposals.
-- Every exposed table has RLS. Mutations remain scoped to the authenticated owner.

create type public.job_budget_type as enum ('fixed', 'hourly');
create type public.job_status as enum ('open', 'closed');
create type public.proposal_status as enum ('submitted', 'shortlisted', 'accepted', 'rejected', 'withdrawn');
create type public.job_workplace_type as enum ('remote', 'onsite', 'hybrid');

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null,
  category text not null,
  budget_type public.job_budget_type not null,
  budget_min numeric(14, 2) not null,
  budget_max numeric(14, 2) not null,
  currency text not null default 'USD',
  workplace public.job_workplace_type not null default 'remote',
  status public.job_status not null default 'open',
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jobs_title_length check (char_length(title) between 8 and 120),
  constraint jobs_description_length check (char_length(description) between 40 and 5000),
  constraint jobs_category_length check (char_length(category) between 2 and 50),
  constraint jobs_budget_min_positive check (budget_min > 0),
  constraint jobs_budget_max_valid check (budget_max >= budget_min),
  constraint jobs_currency_format check (currency ~ '^[A-Z]{3}$')
);

create index jobs_open_published_idx
  on public.jobs (published_at desc, created_at desc)
  where status = 'open';

create index jobs_client_created_idx
  on public.jobs (client_id, created_at desc);

alter table public.jobs enable row level security;

create policy "Open jobs and owned jobs are visible"
  on public.jobs
  for select
  to anon, authenticated
  using ((status = 'open' and published_at <= now()) or client_id = (select auth.uid()));

create policy "Clients can publish their own jobs"
  on public.jobs
  for insert
  to authenticated
  with check (
    client_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.account_type in ('client', 'both')
    )
  );

create policy "Owners can update their own jobs"
  on public.jobs
  for update
  to authenticated
  using (client_id = (select auth.uid()))
  with check (client_id = (select auth.uid()));

grant select on public.jobs to anon, authenticated;
grant insert (client_id, title, description, category, budget_type, budget_min, budget_max, currency, workplace)
  on public.jobs to authenticated;
grant update (title, description, category, budget_type, budget_min, budget_max, currency, workplace, status, updated_at)
  on public.jobs to authenticated;

create trigger jobs_set_updated_at
  before update on public.jobs
  for each row
  execute function private.set_updated_at();

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  freelancer_id uuid not null references public.profiles (id) on delete cascade,
  cover_letter text not null,
  proposed_budget numeric(14, 2) not null,
  estimated_days integer not null,
  status public.proposal_status not null default 'submitted',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint proposals_cover_letter_length check (char_length(cover_letter) between 80 and 4000),
  constraint proposals_budget_positive check (proposed_budget > 0),
  constraint proposals_estimated_days_valid check (estimated_days between 1 and 365),
  constraint proposals_one_per_freelancer_per_job unique (job_id, freelancer_id)
);

create index proposals_job_status_created_idx
  on public.proposals (job_id, status, created_at asc);

create index proposals_freelancer_created_idx
  on public.proposals (freelancer_id, created_at desc);

create unique index proposals_one_accepted_per_job_idx
  on public.proposals (job_id)
  where status = 'accepted';

alter table public.proposals enable row level security;

create policy "Proposals are visible only to their participants"
  on public.proposals
  for select
  to authenticated
  using (
    freelancer_id = (select auth.uid())
    or exists (
      select 1
      from public.jobs j
      where j.id = job_id
        and j.client_id = (select auth.uid())
    )
  );

create policy "Freelancers can apply to open jobs"
  on public.proposals
  for insert
  to authenticated
  with check (
    freelancer_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.account_type in ('freelancer', 'both')
    )
    and exists (
      select 1
      from public.jobs j
      where j.id = job_id
        and j.status = 'open'
        and j.published_at <= now()
        and j.client_id <> (select auth.uid())
    )
  );

create policy "Freelancers can withdraw their own active proposals"
  on public.proposals
  for update
  to authenticated
  using (
    freelancer_id = (select auth.uid())
    and status in ('submitted', 'shortlisted')
  )
  with check (
    freelancer_id = (select auth.uid())
    and status = 'withdrawn'
  );

create policy "Clients can review proposals on their open jobs"
  on public.proposals
  for update
  to authenticated
  using (
    status in ('submitted', 'shortlisted')
    and exists (
      select 1
      from public.jobs j
      where j.id = job_id
        and j.client_id = (select auth.uid())
        and j.status = 'open'
    )
  )
  with check (
    status in ('shortlisted', 'accepted', 'rejected')
    and exists (
      select 1
      from public.jobs j
      where j.id = job_id
        and j.client_id = (select auth.uid())
        and j.status = 'open'
    )
  );

grant select on public.proposals to authenticated;
grant insert (job_id, freelancer_id, cover_letter, proposed_budget, estimated_days)
  on public.proposals to authenticated;
grant update (status) on public.proposals to authenticated;

create function private.guard_proposal_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if old.status = 'submitted'
    and new.status in ('shortlisted', 'accepted', 'rejected', 'withdrawn') then
    return new;
  end if;

  if old.status = 'shortlisted'
    and new.status in ('accepted', 'rejected', 'withdrawn') then
    return new;
  end if;

  raise exception 'Invalid proposal status transition from % to %', old.status, new.status
    using errcode = 'check_violation';
end;
$$;

revoke all on function private.guard_proposal_status_transition() from public, anon, authenticated;

create trigger proposals_guard_status_transition
  before update of status on public.proposals
  for each row
  execute function private.guard_proposal_status_transition();

create trigger proposals_set_updated_at
  before update on public.proposals
  for each row
  execute function private.set_updated_at();

create function private.close_job_after_acceptance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'accepted' and old.status <> 'accepted' then
    update public.jobs
    set status = 'closed'
    where id = new.job_id
      and status = 'open';
  end if;

  return new;
end;
$$;

revoke all on function private.close_job_after_acceptance() from public, anon, authenticated;

create trigger proposals_close_job_after_acceptance
  after update of status on public.proposals
  for each row
  execute function private.close_job_after_acceptance();


-- A job with an accepted proposal is terminal and cannot be reopened.
create function private.prevent_reopening_accepted_job()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'closed'
    and new.status = 'open'
    and exists (
      select 1
      from public.proposals p
      where p.job_id = old.id
        and p.status = 'accepted'
    ) then
    raise exception 'A job with an accepted proposal cannot be reopened'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function private.prevent_reopening_accepted_job() from public, anon, authenticated;

create trigger jobs_prevent_reopening_accepted
  before update of status on public.jobs
  for each row
  execute function private.prevent_reopening_accepted_job();
