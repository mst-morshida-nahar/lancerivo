-- LANCERIVO v1: private proposal/order conversations and recipient-only notifications.
-- Conversation participants and notification recipients are derived by private database triggers.

create type public.notification_type as enum (
  'proposal_received',
  'proposal_status_changed',
  'order_requested',
  'order_status_changed',
  'message_received'
);

grant usage on type public.notification_type to authenticated;

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid references public.proposals (id) on delete restrict,
  gig_order_id uuid references public.gig_orders (id) on delete restrict,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  constraint conversations_exactly_one_context check (
    (proposal_id is not null) <> (gig_order_id is not null)
  )
);

create unique index conversations_one_per_proposal_idx
  on public.conversations (proposal_id)
  where proposal_id is not null;

create unique index conversations_one_per_order_idx
  on public.conversations (gig_order_id)
  where gig_order_id is not null;

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, member_id)
);

create index conversation_members_member_idx
  on public.conversation_members (member_id, conversation_id);

create function private.is_conversation_member(
  p_conversation_id uuid,
  p_member_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = p_conversation_id
      and cm.member_id = p_member_id
      and cm.member_id = (select auth.uid())
  );
$$;

revoke all on function private.is_conversation_member(uuid, uuid)
  from public, anon, authenticated;

grant usage on schema private to authenticated;
grant execute on function private.is_conversation_member(uuid, uuid) to authenticated;

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;

create policy "Conversation members can read participants in their conversations"
  on public.conversations
  for select
  to authenticated
  using (
    (select private.is_conversation_member(
      public.conversations.id,
      (select auth.uid())
    ))
  );

create policy "Context participants can start conversations"
  on public.conversations
  for insert
  to authenticated
  with check (created_by = (select auth.uid()));

create policy "Members can see participants in their conversations"
  on public.conversation_members
  for select
  to authenticated
  using (
    (select private.is_conversation_member(
      public.conversation_members.conversation_id,
      (select auth.uid())
    ))
  );

grant select on public.conversations to authenticated;
grant insert (proposal_id, gig_order_id, created_by)
  on public.conversations to authenticated;
grant select on public.conversation_members to authenticated;

create function private.prepare_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  first_member uuid;
  second_member uuid;
begin
  if (new.proposal_id is not null) = (new.gig_order_id is not null) then
    raise exception 'Choose exactly one proposal or gig order conversation context'
      using errcode = 'check_violation';
  end if;

  if new.created_by <> (select auth.uid()) then
    raise exception 'The conversation creator must be the authenticated member'
      using errcode = 'check_violation';
  end if;

  if new.proposal_id is not null then
    select j.client_id, p.freelancer_id
      into first_member, second_member
    from public.proposals p
    join public.jobs j on j.id = p.job_id
    where p.id = new.proposal_id
      and p.status in ('submitted', 'shortlisted', 'accepted');

    if not found then
      raise exception 'The proposal is not available for a conversation'
        using errcode = 'foreign_key_violation';
    end if;
  else
    select o.buyer_id, o.seller_id
      into first_member, second_member
    from public.gig_orders o
    where o.id = new.gig_order_id;

    if not found then
      raise exception 'The order is not available for a conversation'
        using errcode = 'foreign_key_violation';
    end if;
  end if;

  if (select auth.uid()) not in (first_member, second_member) then
    raise exception 'Only a proposal or order participant can start its conversation'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

revoke all on function private.prepare_conversation()
  from public, anon, authenticated;

create trigger conversations_prepare_context
  before insert on public.conversations
  for each row
  execute function private.prepare_conversation();

create function private.add_conversation_members()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  first_member uuid;
  second_member uuid;
begin
  if new.proposal_id is not null then
    select j.client_id, p.freelancer_id
      into first_member, second_member
    from public.proposals p
    join public.jobs j on j.id = p.job_id
    where p.id = new.proposal_id;
  else
    select o.buyer_id, o.seller_id
      into first_member, second_member
    from public.gig_orders o
    where o.id = new.gig_order_id;
  end if;

  insert into public.conversation_members (conversation_id, member_id)
  values (new.id, first_member), (new.id, second_member)
  on conflict (conversation_id, member_id) do nothing;

  return new;
end;
$$;

revoke all on function private.add_conversation_members()
  from public, anon, authenticated;

create trigger conversations_add_members
  after insert on public.conversations
  for each row
  execute function private.add_conversation_members();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete restrict,
  body text not null,
  created_at timestamptz not null default now(),
  constraint messages_body_length check (char_length(btrim(body)) between 1 and 4000)
);

create index messages_conversation_created_idx
  on public.messages (conversation_id, created_at asc);

alter table public.messages enable row level security;

create policy "Messages are visible to conversation members"
  on public.messages
  for select
  to authenticated
  using (
    (select private.is_conversation_member(
      public.messages.conversation_id,
      (select auth.uid())
    ))
  );

create policy "Conversation members can send their own messages"
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and (select private.is_conversation_member(
      public.messages.conversation_id,
      (select auth.uid())
    ))
  );

grant select, insert on public.messages to authenticated;
grant insert (conversation_id, sender_id, body)
  on public.messages to authenticated;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type public.notification_type not null,
  title text not null,
  body text not null,
  href text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_title_length check (char_length(title) between 1 and 100),
  constraint notifications_body_length check (char_length(body) between 1 and 240),
  constraint notifications_href_local check (
    left(href, 1) = '/' and left(href, 2) <> '//'
  )
);

create index notifications_recipient_unread_idx
  on public.notifications (recipient_id, created_at desc)
  where read_at is null;

create index notifications_recipient_created_idx
  on public.notifications (recipient_id, created_at desc);

alter table public.notifications enable row level security;

create policy "Recipients can read their notifications"
  on public.notifications
  for select
  to authenticated
  using (recipient_id = (select auth.uid()));

create policy "Recipients can mark their notifications read"
  on public.notifications
  for update
  to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create function private.add_notification(
  p_recipient_id uuid,
  p_actor_id uuid,
  p_event_type public.notification_type,
  p_title text,
  p_body text,
  p_href text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_recipient_id is null or p_recipient_id = p_actor_id then
    return;
  end if;

  insert into public.notifications (
    recipient_id, actor_id, event_type, title, body, href
  )
  values (
    p_recipient_id,
    p_actor_id,
    p_event_type,
    left(p_title, 100),
    left(p_body, 240),
    p_href
  );
end;
$$;

revoke all on function private.add_notification(uuid, uuid, public.notification_type, text, text, text)
  from public, anon, authenticated;

create function private.notify_new_proposal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  job_record record;
begin
  select j.client_id, j.title
    into job_record
  from public.jobs j
  where j.id = new.job_id;

  perform private.add_notification(
    job_record.client_id,
    new.freelancer_id,
    'proposal_received',
    'New project proposal',
    'A freelancer submitted a proposal for ' || coalesce(job_record.title, 'your job'),
    '/jobs/' || new.job_id::text
  );

  return new;
end;
$$;

revoke all on function private.notify_new_proposal()
  from public, anon, authenticated;

create trigger proposals_notify_client
  after insert on public.proposals
  for each row
  execute function private.notify_new_proposal();

create function private.notify_proposal_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  job_title text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  select title into job_title
  from public.jobs
  where id = new.job_id;

  perform private.add_notification(
    new.freelancer_id,
    (select auth.uid()),
    'proposal_status_changed',
    'Proposal ' || replace(new.status::text, '_', ' '),
    'Your proposal for ' || coalesce(job_title, 'a project') || ' was updated.',
    '/jobs/' || new.job_id::text
  );

  return new;
end;
$$;

revoke all on function private.notify_proposal_status_change()
  from public, anon, authenticated;

create trigger proposals_notify_freelancer
  after update of status on public.proposals
  for each row
  when (old.status is distinct from new.status)
  execute function private.notify_proposal_status_change();

create function private.notify_new_gig_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.add_notification(
    new.seller_id,
    new.buyer_id,
    'order_requested',
    'New service order',
    'A client requested ' || new.package_title_snapshot || '.',
    '/orders/' || new.id::text
  );

  return new;
end;
$$;

revoke all on function private.notify_new_gig_order()
  from public, anon, authenticated;

create trigger gig_orders_notify_seller
  after insert on public.gig_orders
  for each row
  execute function private.notify_new_gig_order();

create function private.notify_gig_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
  actor uuid;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  actor := (select auth.uid());
  recipient := case
    when actor = new.seller_id then new.buyer_id
    when actor = new.buyer_id then new.seller_id
    else null
  end;

  perform private.add_notification(
    recipient,
    actor,
    'order_status_changed',
    'Order ' || replace(new.status::text, '_', ' '),
    'The order for ' || new.package_title_snapshot || ' has changed status.',
    '/orders/' || new.id::text
  );

  return new;
end;
$$;

revoke all on function private.notify_gig_order_status_change()
  from public, anon, authenticated;

create trigger gig_orders_notify_status
  after update of status on public.gig_orders
  for each row
  when (old.status is distinct from new.status)
  execute function private.notify_gig_order_status_change();

create function private.validate_message_sender()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.sender_id <> (select auth.uid())
    or not private.is_conversation_member(new.conversation_id, (select auth.uid())) then
    raise exception 'Only a conversation member can send a message as themselves'
      using errcode = 'insufficient_privilege';
  end if;

  return new;
end;
$$;

revoke all on function private.validate_message_sender()
  from public, anon, authenticated;

create trigger messages_validate_sender
  before insert on public.messages
  for each row
  execute function private.validate_message_sender();

create function private.handle_new_conversation_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient uuid;
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;

  select member_id into recipient
  from public.conversation_members
  where conversation_id = new.conversation_id
    and member_id <> new.sender_id
  limit 1;

  perform private.add_notification(
    recipient,
    new.sender_id,
    'message_received',
    'New message',
    left(new.body, 180),
    '/messages/' || new.conversation_id::text
  );

  return new;
end;
$$;

revoke all on function private.handle_new_conversation_message()
  from public, anon, authenticated;

create trigger messages_update_conversation_and_notify
  after insert on public.messages
  for each row
  execute function private.handle_new_conversation_message();

create function private.prevent_message_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Messages are append-only'
    using errcode = 'check_violation';
end;
$$;

revoke all on function private.prevent_message_mutation()
  from public, anon, authenticated;

create trigger messages_append_only
  before update or delete on public.messages
  for each row
  execute function private.prevent_message_mutation();
