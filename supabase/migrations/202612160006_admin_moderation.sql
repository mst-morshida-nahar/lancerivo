-- LANCERIVO v1: trusted moderation roles, member reports, and immutable audit history.
-- No signup flow, profile metadata, or public API can create an admin role.

create type public.moderation_target_type as enum ('job', 'gig', 'profile');
create type public.moderation_reason as enum (
  'scam',
  'spam',
  'harassment',
  'misleading',
  'inappropriate',
  'other'
);
create type public.moderation_report_status as enum (
  'open',
  'reviewing',
  'resolved',
  'dismissed'
);

create table private.admin_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

alter table private.admin_members enable row level security;
revoke all on table private.admin_members from public, anon, authenticated;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.admin_members as admin_members
    where admin_members.user_id = (select auth.uid())
      and admin_members.is_active = true
  );
$$;

revoke all on function private.is_admin() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

create policy "Admins can moderate jobs"
  on public.jobs
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admins can moderate gigs"
  on public.gigs
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "Admins can hide public profiles"
  on public.profiles
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Only returns the current caller's boolean role state; it never reveals role rows.
create function public.is_current_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin();
$$;

revoke all on function public.is_current_admin() from public, anon, authenticated;
grant execute on function public.is_current_admin() to authenticated;

create table public.moderation_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete restrict,
  target_type public.moderation_target_type not null,
  target_id uuid not null,
  reason public.moderation_reason not null,
  details text not null,
  status public.moderation_report_status not null default 'open',
  resolution_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint moderation_reports_details_length check (char_length(btrim(details)) between 30 and 2000),
  constraint moderation_reports_resolution_note_length check (
    resolution_note is null or char_length(btrim(resolution_note)) between 10 and 1000
  )
);

create index moderation_reports_queue_idx
  on public.moderation_reports (status, created_at asc);

create index moderation_reports_reporter_idx
  on public.moderation_reports (reporter_id, created_at desc);

create unique index moderation_reports_one_active_report_idx
  on public.moderation_reports (reporter_id, target_type, target_id)
  where status in ('open', 'reviewing');

alter table public.moderation_reports enable row level security;

create policy "Reporters and admins can read reports"
  on public.moderation_reports
  for select
  to authenticated
  using (
    reporter_id = (select auth.uid())
    or (select private.is_admin())
  );

create policy "Members can submit reports for themselves"
  on public.moderation_reports
  for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
    and reviewed_by is null
    and reviewed_at is null
    and resolution_note is null
  );

create policy "Admins can review reports"
  on public.moderation_reports
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

grant usage on type public.moderation_target_type, public.moderation_reason, public.moderation_report_status to authenticated;
grant select, insert on public.moderation_reports to authenticated;
grant insert (reporter_id, target_type, target_id, reason, details)
  on public.moderation_reports to authenticated;

create function private.validate_moderation_report_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reporter_id <> (select auth.uid()) then
    raise exception 'The report author must be the authenticated member'
      using errcode = 'insufficient_privilege';
  end if;

  if new.target_type = 'job' then
    perform 1 from public.jobs where id = new.target_id;
    if not found then
      raise exception 'The reported job does not exist'
        using errcode = 'foreign_key_violation';
    end if;
  elsif new.target_type = 'gig' then
    perform 1 from public.gigs where id = new.target_id;
    if not found then
      raise exception 'The reported service does not exist'
        using errcode = 'foreign_key_violation';
    end if;
  elsif new.target_type = 'profile' then
    if new.target_id = new.reporter_id then
      raise exception 'Members cannot report their own profile'
        using errcode = 'check_violation';
    end if;
    perform 1 from public.profiles where id = new.target_id;
    if not found then
      raise exception 'The reported profile does not exist'
        using errcode = 'foreign_key_violation';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.validate_moderation_report_insert() from public, anon, authenticated;

create trigger moderation_reports_validate_insert
  before insert on public.moderation_reports
  for each row
  execute function private.validate_moderation_report_insert();

create function private.guard_moderation_report_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only trusted admins can review reports'
      using errcode = 'insufficient_privilege';
  end if;

  if new.reporter_id <> old.reporter_id
    or new.target_type <> old.target_type
    or new.target_id <> old.target_id
    or new.reason <> old.reason
    or new.details <> old.details
    or new.created_at <> old.created_at then
    raise exception 'Report evidence and ownership are immutable'
      using errcode = 'check_violation';
  end if;

  if old.status in ('resolved', 'dismissed') then
    raise exception 'A completed report cannot be reopened'
      using errcode = 'check_violation';
  end if;

  if old.status = 'open' and new.status not in ('reviewing', 'resolved', 'dismissed') then
    raise exception 'Invalid report status transition'
      using errcode = 'check_violation';
  end if;

  if old.status = 'reviewing' and new.status not in ('resolved', 'dismissed') then
    raise exception 'Invalid report status transition'
      using errcode = 'check_violation';
  end if;

  new.reviewed_by := (select auth.uid());
  new.reviewed_at := case
    when new.status in ('resolved', 'dismissed') then now()
    else null
  end;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.guard_moderation_report_update() from public, anon, authenticated;

create trigger moderation_reports_guard_update
  before update on public.moderation_reports
  for each row
  execute function private.guard_moderation_report_update();

create table public.moderation_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles (id) on delete restrict,
  report_id uuid references public.moderation_reports (id) on delete set null,
  target_type public.moderation_target_type not null,
  target_id uuid not null,
  action text not null,
  before_state jsonb not null default '{}'::jsonb,
  after_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint moderation_audit_action_length check (char_length(action) between 3 and 80)
);

create index moderation_audit_created_idx
  on public.moderation_audit (created_at desc);

create index moderation_audit_target_idx
  on public.moderation_audit (target_type, target_id, created_at desc);

alter table public.moderation_audit enable row level security;

create policy "Admins can read moderation audit"
  on public.moderation_audit
  for select
  to authenticated
  using ((select private.is_admin()));

grant select on public.moderation_audit to authenticated;

create function private.prevent_moderation_audit_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Moderation audit history is append-only'
    using errcode = 'check_violation';
end;
$$;

revoke all on function private.prevent_moderation_audit_mutation() from public, anon, authenticated;

create trigger moderation_audit_append_only
  before update or delete on public.moderation_audit
  for each row
  execute function private.prevent_moderation_audit_mutation();

create function private.audit_moderation_report_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
    and (select private.is_admin())
    and (select auth.uid()) is not null then
    insert into public.moderation_audit (
      actor_id, report_id, target_type, target_id, action, before_state, after_state
    )
    values (
      (select auth.uid()),
      new.id,
      new.target_type,
      new.target_id,
      'report_' || new.status::text,
      jsonb_build_object('status', old.status, 'resolution_note', old.resolution_note),
      jsonb_build_object('status', new.status, 'resolution_note', new.resolution_note)
    );
  end if;
  return new;
end;
$$;

revoke all on function private.audit_moderation_report_change() from public, anon, authenticated;

create trigger moderation_reports_audit
  after update on public.moderation_reports
  for each row
  execute function private.audit_moderation_report_change();

create function private.audit_admin_target_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_kind public.moderation_target_type;
  target_identifier uuid;
  before_value jsonb;
  after_value jsonb;
  action_name text;
  current_report_id uuid;
begin
  if not (select private.is_admin()) or (select auth.uid()) is null then
    return new;
  end if;

  target_identifier := (to_jsonb(new) ->> 'id')::uuid;
  current_report_id := nullif(current_setting('lancerivo.moderation_report_id', true), '')::uuid;

  if tg_table_name = 'jobs' then
    target_kind := 'job';
    before_value := jsonb_build_object('status', to_jsonb(old) -> 'status');
    after_value := jsonb_build_object('status', to_jsonb(new) -> 'status');
    action_name := case
      when to_jsonb(new) ->> 'status' = 'closed' then 'job_closed'
      else 'job_reopened'
    end;
  elsif tg_table_name = 'gigs' then
    target_kind := 'gig';
    before_value := jsonb_build_object('status', to_jsonb(old) -> 'status');
    after_value := jsonb_build_object('status', to_jsonb(new) -> 'status');
    action_name := case
      when to_jsonb(new) ->> 'status' = 'paused' then 'gig_paused'
      else 'gig_republished'
    end;
  elsif tg_table_name = 'profiles' then
    target_kind := 'profile';
    before_value := jsonb_build_object('is_public', to_jsonb(old) -> 'is_public');
    after_value := jsonb_build_object('is_public', to_jsonb(new) -> 'is_public');
    action_name := case
      when (to_jsonb(new) ->> 'is_public')::boolean then 'profile_published'
      else 'profile_hidden'
    end;
  else
    return new;
  end if;

  if before_value is distinct from after_value then
    insert into public.moderation_audit (
      actor_id, report_id, target_type, target_id, action, before_state, after_state
    )
    values (
      (select auth.uid()), current_report_id, target_kind, target_identifier, action_name, before_value, after_value
    );
  end if;

  return new;
end;
$$;

revoke all on function private.audit_admin_target_change() from public, anon, authenticated;

create trigger jobs_moderation_audit
  after update of status on public.jobs
  for each row
  execute function private.audit_admin_target_change();

create trigger gigs_moderation_audit
  after update of status on public.gigs
  for each row
  execute function private.audit_admin_target_change();

create trigger profiles_moderation_audit
  after update of is_public on public.profiles
  for each row
  execute function private.audit_admin_target_change();

create function private.prevent_reopening_admin_moderated_job()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'closed'
    and new.status = 'open'
    and not (select private.is_admin())
    and exists (
      select 1
      from public.moderation_audit moderation_event
      where moderation_event.target_type = 'job'
        and moderation_event.target_id = old.id
        and moderation_event.action = 'job_closed'
        and not exists (
          select 1
          from public.moderation_audit restored
          where restored.target_type = 'job'
            and restored.target_id = old.id
            and restored.action = 'job_reopened'
            and restored.created_at > moderation_event.created_at
        )
    ) then
    raise exception 'A job closed by admin moderation cannot be reopened by its owner'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

revoke all on function private.prevent_reopening_admin_moderated_job() from public, anon, authenticated;

create trigger jobs_block_moderation_reopen
  before update of status on public.jobs
  for each row
  execute function private.prevent_reopening_admin_moderated_job();

create function private.prevent_republishing_admin_moderated_gig()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'paused'
    and new.status = 'published'
    and not (select private.is_admin())
    and exists (
      select 1
      from public.moderation_audit moderation_event
      where moderation_event.target_type = 'gig'
        and moderation_event.target_id = old.id
        and moderation_event.action = 'gig_paused'
        and not exists (
          select 1
          from public.moderation_audit restored
          where restored.target_type = 'gig'
            and restored.target_id = old.id
            and restored.action = 'gig_republished'
            and restored.created_at > moderation_event.created_at
        )
    ) then
    raise exception 'A gig paused by admin moderation cannot be republished by its owner'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

revoke all on function private.prevent_republishing_admin_moderated_gig() from public, anon, authenticated;

create trigger gigs_block_moderation_republish
  before update of status on public.gigs
  for each row
  execute function private.prevent_republishing_admin_moderated_gig();

create function private.prevent_republishing_admin_hidden_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.is_public = false
    and new.is_public = true
    and not (select private.is_admin())
    and exists (
      select 1
      from public.moderation_audit moderation_event
      where moderation_event.target_type = 'profile'
        and moderation_event.target_id = old.id
        and moderation_event.action = 'profile_hidden'
        and not exists (
          select 1
          from public.moderation_audit restored
          where restored.target_type = 'profile'
            and restored.target_id = old.id
            and restored.action = 'profile_published'
            and restored.created_at > moderation_event.created_at
        )
    ) then
    raise exception 'A profile hidden by admin moderation cannot be republished by its owner'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

revoke all on function private.prevent_republishing_admin_hidden_profile() from public, anon, authenticated;

create trigger profiles_block_moderation_republish
  before update of is_public on public.profiles
  for each row
  execute function private.prevent_republishing_admin_hidden_profile();

-- This is the sole report-review command. It is atomic: if the target cannot be hidden,
-- the report stays unchanged and no partial audit entry is committed.
create function public.review_moderation_report(
  p_report_id uuid,
  p_decision text,
  p_action text,
  p_resolution_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  report_row public.moderation_reports%rowtype;
begin
  if not (select private.is_admin()) then
    raise exception 'Trusted admin access is required'
      using errcode = 'insufficient_privilege';
  end if;

  if p_decision is null or p_decision not in ('reviewing', 'resolved', 'dismissed') then
    raise exception 'Unsupported report decision'
      using errcode = 'check_violation';
  end if;

  if p_action is null or p_action not in ('none', 'hide_target') then
    raise exception 'Unsupported moderation action'
      using errcode = 'check_violation';
  end if;

  if p_action = 'hide_target' and p_decision <> 'resolved' then
    raise exception 'A target can only be hidden when resolving a report'
      using errcode = 'check_violation';
  end if;

  if char_length(btrim(coalesce(p_resolution_note, ''))) not between 10 and 1000 then
    raise exception 'A resolution note between 10 and 1,000 characters is required'
      using errcode = 'check_violation';
  end if;

  select *
    into report_row
  from public.moderation_reports
  where id = p_report_id
  for update;

  if not found then
    raise exception 'Moderation report not found'
      using errcode = 'no_data_found';
  end if;

  if report_row.status in ('resolved', 'dismissed') then
    raise exception 'This report has already been completed'
      using errcode = 'check_violation';
  end if;

  if report_row.status = 'open'
    and p_decision not in ('reviewing', 'resolved', 'dismissed') then
    raise exception 'Invalid report status transition'
      using errcode = 'check_violation';
  end if;

  if report_row.status = 'reviewing'
    and p_decision not in ('resolved', 'dismissed') then
    raise exception 'Invalid report status transition'
      using errcode = 'check_violation';
  end if;

  if p_action = 'hide_target' then
    perform set_config('lancerivo.moderation_report_id', report_row.id::text, true);

    if report_row.target_type = 'job' then
      update public.jobs set status = 'closed' where id = report_row.target_id;
      if not found then
        raise exception 'The reported job no longer exists' using errcode = 'foreign_key_violation';
      end if;
      if not exists (
        select 1 from public.moderation_audit
        where report_id = report_row.id
          and target_type = 'job'
          and target_id = report_row.target_id
          and action = 'job_closed'
      ) then
        insert into public.moderation_audit (
          actor_id, report_id, target_type, target_id, action, before_state, after_state
        ) values (
          (select auth.uid()), report_row.id, 'job', report_row.target_id, 'job_closed',
          jsonb_build_object('status', 'unchanged'),
          jsonb_build_object('status', 'closed', 'moderation_report', report_row.id)
        );
      end if;
    elsif report_row.target_type = 'gig' then
      update public.gigs set status = 'paused' where id = report_row.target_id;
      if not found then
        raise exception 'The reported service no longer exists' using errcode = 'foreign_key_violation';
      end if;
      if not exists (
        select 1 from public.moderation_audit
        where report_id = report_row.id
          and target_type = 'gig'
          and target_id = report_row.target_id
          and action = 'gig_paused'
      ) then
        insert into public.moderation_audit (
          actor_id, report_id, target_type, target_id, action, before_state, after_state
        ) values (
          (select auth.uid()), report_row.id, 'gig', report_row.target_id, 'gig_paused',
          jsonb_build_object('status', 'unchanged'),
          jsonb_build_object('status', 'paused', 'moderation_report', report_row.id)
        );
      end if;
    elsif report_row.target_type = 'profile' then
      update public.profiles set is_public = false where id = report_row.target_id;
      if not found then
        raise exception 'The reported profile no longer exists' using errcode = 'foreign_key_violation';
      end if;
      if not exists (
        select 1 from public.moderation_audit
        where report_id = report_row.id
          and target_type = 'profile'
          and target_id = report_row.target_id
          and action = 'profile_hidden'
      ) then
        insert into public.moderation_audit (
          actor_id, report_id, target_type, target_id, action, before_state, after_state
        ) values (
          (select auth.uid()), report_row.id, 'profile', report_row.target_id, 'profile_hidden',
          jsonb_build_object('is_public', 'unchanged'),
          jsonb_build_object('is_public', false, 'moderation_report', report_row.id)
        );
      end if;
    end if;

    perform set_config('lancerivo.moderation_report_id', '', true);
  end if;

  update public.moderation_reports
  set status = p_decision::public.moderation_report_status,
      resolution_note = btrim(p_resolution_note)
  where id = p_report_id;

  return p_report_id;
end;
$$;

revoke all on function public.review_moderation_report(uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.review_moderation_report(uuid, text, text, text)
  to authenticated;
