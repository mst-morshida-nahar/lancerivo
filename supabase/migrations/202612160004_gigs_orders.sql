-- LANCERIVO v1: freelancer service listings, fixed-price packages, and gig orders.
-- Payments, escrow, balances, withdrawals, and commissions are deliberately excluded.

create type public.gig_status as enum ('draft', 'published', 'paused');
create type public.gig_package_tier as enum ('basic', 'standard', 'premium');
create type public.gig_order_status as enum (
  'requested',
  'accepted',
  'in_progress',
  'delivered',
  'revision_requested',
  'completed',
  'cancelled'
);

create table public.gigs (
  id uuid primary key default gen_random_uuid(),
  freelancer_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null,
  category text not null,
  tags text[] not null default '{}',
  status public.gig_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gigs_title_length check (char_length(title) between 8 and 120),
  constraint gigs_description_length check (char_length(description) between 40 and 4000),
  constraint gigs_category_length check (char_length(category) between 2 and 50),
  constraint gigs_tag_count check (cardinality(tags) <= 10)
);

create index gigs_public_published_idx
  on public.gigs (published_at desc, created_at desc)
  where status = 'published';

create index gigs_freelancer_created_idx
  on public.gigs (freelancer_id, created_at desc);

alter table public.gigs enable row level security;

create policy "Published gigs and their owners are visible"
  on public.gigs
  for select
  to anon, authenticated
  using (status = 'published' or freelancer_id = (select auth.uid()));

create policy "Freelancers can create their own gigs"
  on public.gigs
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
  );

create policy "Freelancers can update their own gigs"
  on public.gigs
  for update
  to authenticated
  using (freelancer_id = (select auth.uid()))
  with check (freelancer_id = (select auth.uid()));

grant select on public.gigs to anon, authenticated;
grant insert (freelancer_id, title, description, category, tags)
  on public.gigs to authenticated;
grant update (title, description, category, tags, status, updated_at)
  on public.gigs to authenticated;

create trigger gigs_set_updated_at
  before update on public.gigs
  for each row
  execute function private.set_updated_at();

create table public.gig_packages (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid not null references public.gigs (id) on delete cascade,
  tier public.gig_package_tier not null,
  title text not null,
  description text not null,
  price numeric(14, 2) not null,
  currency text not null default 'USD',
  delivery_days integer not null,
  revisions integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gig_packages_title_length check (char_length(title) between 4 and 80),
  constraint gig_packages_description_length check (char_length(description) between 20 and 1000),
  constraint gig_packages_price_positive check (price > 0),
  constraint gig_packages_currency_format check (currency ~ '^[A-Z]{3}$'),
  constraint gig_packages_delivery_days_valid check (delivery_days between 1 and 365),
  constraint gig_packages_revisions_valid check (revisions between 0 and 99),
  constraint gig_packages_one_tier_per_gig unique (gig_id, tier)
);

create index gig_packages_gig_active_idx
  on public.gig_packages (gig_id, tier)
  where is_active = true;

alter table public.gig_packages enable row level security;

create policy "Active public packages and gig owner packages are visible"
  on public.gig_packages
  for select
  to anon, authenticated
  using (
    (
      is_active = true
      and exists (
        select 1
        from public.gigs g
        where g.id = gig_id
          and g.status = 'published'
      )
    )
    or exists (
      select 1
      from public.gigs g
      where g.id = gig_id
        and g.freelancer_id = (select auth.uid())
    )
  );

create policy "Gig owners can add packages"
  on public.gig_packages
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.gigs g
      where g.id = gig_id
        and g.freelancer_id = (select auth.uid())
    )
  );

create policy "Gig owners can update packages"
  on public.gig_packages
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.gigs g
      where g.id = gig_id
        and g.freelancer_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.gigs g
      where g.id = gig_id
        and g.freelancer_id = (select auth.uid())
    )
  );

grant select on public.gig_packages to anon, authenticated;
grant insert (gig_id, tier, title, description, price, currency, delivery_days, revisions)
  on public.gig_packages to authenticated;
grant update (title, description, price, currency, delivery_days, revisions, is_active, updated_at)
  on public.gig_packages to authenticated;

create trigger gig_packages_set_updated_at
  before update on public.gig_packages
  for each row
  execute function private.set_updated_at();

create function private.require_basic_gig_package()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'published' and old.status <> 'published'
    and not exists (
      select 1
      from public.gig_packages gp
      where gp.gig_id = new.id
        and gp.tier = 'basic'
        and gp.is_active = true
    ) then
    raise exception 'A published gig must have an active Basic package'
      using errcode = 'check_violation';
  end if;

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;

  return new;
end;
$$;

revoke all on function private.require_basic_gig_package() from public, anon, authenticated;

create trigger gigs_require_basic_package
  before update of status on public.gigs
  for each row
  execute function private.require_basic_gig_package();



create table public.gig_orders (
  id uuid primary key default gen_random_uuid(),
  gig_id uuid not null references public.gigs (id) on delete restrict,
  package_id uuid not null references public.gig_packages (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  seller_id uuid not null references public.profiles (id) on delete restrict,
  gig_title_snapshot text not null,
  package_tier_snapshot public.gig_package_tier not null,
  package_title_snapshot text not null,
  package_description_snapshot text not null,
  price_snapshot numeric(14, 2) not null,
  currency_snapshot text not null,
  delivery_days_snapshot integer not null,
  revisions_snapshot integer not null,
  buyer_brief text not null,
  status public.gig_order_status not null default 'requested',
  delivery_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gig_orders_buyer_brief_length check (char_length(buyer_brief) between 40 and 2000),
  constraint gig_orders_price_snapshot_positive check (price_snapshot > 0),
  constraint gig_orders_delivery_snapshot_valid check (delivery_days_snapshot between 1 and 365),
  constraint gig_orders_revisions_snapshot_valid check (revisions_snapshot between 0 and 99),
  constraint gig_orders_participants_differ check (buyer_id <> seller_id)
);

create index gig_orders_buyer_created_idx
  on public.gig_orders (buyer_id, created_at desc);

create index gig_orders_seller_created_idx
  on public.gig_orders (seller_id, created_at desc);

create index gig_orders_active_seller_idx
  on public.gig_orders (seller_id, created_at desc)
  where status in ('requested', 'accepted', 'in_progress', 'delivered', 'revision_requested');

alter table public.gig_orders enable row level security;

create policy "Orders are visible only to buyer and seller"
  on public.gig_orders
  for select
  to authenticated
  using (
    buyer_id = (select auth.uid())
    or seller_id = (select auth.uid())
  );

create policy "Clients can request active published gig packages"
  on public.gig_orders
  for insert
  to authenticated
  with check (
    buyer_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.account_type in ('client', 'both')
    )
    and exists (
      select 1
      from public.gig_packages gp
      join public.gigs g on g.id = gp.gig_id
      where gp.id = package_id
        and gp.gig_id = public.gig_orders.gig_id
        and gp.is_active = true
        and g.status = 'published'
        and g.freelancer_id = seller_id
        and g.freelancer_id <> (select auth.uid())
    )
  );

create policy "Sellers can update their own order workflow"
  on public.gig_orders
  for update
  to authenticated
  using (
    seller_id = (select auth.uid())
    and status in ('requested', 'accepted', 'in_progress', 'revision_requested')
  )
  with check (
    seller_id = (select auth.uid())
    and status in ('accepted', 'in_progress', 'delivered', 'cancelled')
  );

create policy "Buyers can review or cancel their own orders"
  on public.gig_orders
  for update
  to authenticated
  using (
    buyer_id = (select auth.uid())
    and status in ('requested', 'delivered')
  )
  with check (
    buyer_id = (select auth.uid())
    and status in ('cancelled', 'revision_requested', 'completed')
  );

grant select on public.gig_orders to authenticated;
grant insert (gig_id, package_id, buyer_id, buyer_brief)
  on public.gig_orders to authenticated;
grant update (status) on public.gig_orders to authenticated;

create function private.snapshot_gig_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  package_snapshot record;
begin
  select
    g.freelancer_id as freelancer_id,
    g.title as gig_title,
    gp.tier as package_tier,
    gp.title as package_title,
    gp.description as package_description,
    gp.price as package_price,
    gp.currency as package_currency,
    gp.delivery_days as package_delivery_days,
    gp.revisions as package_revisions
  into package_snapshot
  from public.gig_packages gp
  join public.gigs g on g.id = gp.gig_id
  where gp.id = new.package_id
    and gp.gig_id = new.gig_id
    and gp.is_active = true
    and g.status = 'published';

  if not found then
    raise exception 'The selected gig package is not available'
      using errcode = 'foreign_key_violation';
  end if;

  if package_snapshot.freelancer_id = new.buyer_id then
    raise exception 'You cannot order your own gig'
      using errcode = 'check_violation';
  end if;

  new.seller_id := package_snapshot.freelancer_id;
  new.gig_title_snapshot := package_snapshot.gig_title;
  new.package_tier_snapshot := package_snapshot.package_tier;
  new.package_title_snapshot := package_snapshot.package_title;
  new.package_description_snapshot := package_snapshot.package_description;
  new.price_snapshot := package_snapshot.package_price;
  new.currency_snapshot := package_snapshot.package_currency;
  new.delivery_days_snapshot := package_snapshot.package_delivery_days;
  new.revisions_snapshot := package_snapshot.package_revisions;
  new.status := 'requested';
  new.delivery_count := 0;

  return new;
end;
$$;

revoke all on function private.snapshot_gig_order() from public, anon, authenticated;

create trigger gig_orders_snapshot_on_create
  before insert on public.gig_orders
  for each row
  execute function private.snapshot_gig_order();

create function private.guard_gig_order_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  actor_id uuid;
begin
  if row(
    new.gig_id,
    new.package_id,
    new.buyer_id,
    new.seller_id,
    new.gig_title_snapshot,
    new.package_tier_snapshot,
    new.package_title_snapshot,
    new.package_description_snapshot,
    new.price_snapshot,
    new.currency_snapshot,
    new.delivery_days_snapshot,
    new.revisions_snapshot,
    new.buyer_brief
  ) is distinct from row(
    old.gig_id,
    old.package_id,
    old.buyer_id,
    old.seller_id,
    old.gig_title_snapshot,
    old.package_tier_snapshot,
    old.package_title_snapshot,
    old.package_description_snapshot,
    old.price_snapshot,
    old.currency_snapshot,
    old.delivery_days_snapshot,
    old.revisions_snapshot,
    old.buyer_brief
  ) then
    raise exception 'Gig order details and package snapshots are immutable'
      using errcode = 'check_violation';
  end if;

  if new.status = old.status then
    return new;
  end if;

  actor_id := (select auth.uid());

  if actor_id = old.seller_id then
    if old.status = 'requested' and new.status in ('accepted', 'cancelled') then
      return new;
    end if;
    if old.status = 'accepted' and new.status in ('in_progress', 'cancelled') then
      return new;
    end if;
    if old.status in ('in_progress', 'revision_requested') and new.status in ('delivered', 'cancelled') then
      return new;
    end if;
  end if;

  if actor_id = old.buyer_id then
    if old.status = 'requested' and new.status = 'cancelled' then
      return new;
    end if;
    if old.status = 'delivered' and new.status in ('revision_requested', 'completed') then
      return new;
    end if;
  end if;

  raise exception 'Invalid gig order status transition from % to %', old.status, new.status
    using errcode = 'check_violation';
end;
$$;

revoke all on function private.guard_gig_order_update() from public, anon, authenticated;

create trigger gig_orders_guard_update
  before update on public.gig_orders
  for each row
  execute function private.guard_gig_order_update();

create trigger gig_orders_set_updated_at
  before update on public.gig_orders
  for each row
  execute function private.set_updated_at();

create table public.order_deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.gig_orders (id) on delete cascade,
  seller_id uuid not null references public.profiles (id) on delete restrict,
  message text not null,
  revision_number integer not null,
  created_at timestamptz not null default now(),
  constraint order_deliveries_message_length check (char_length(message) between 40 and 3000),
  constraint order_deliveries_revision_valid check (revision_number between 1 and 100),
  constraint order_deliveries_one_revision_per_order unique (order_id, revision_number)
);

create index order_deliveries_order_created_idx
  on public.order_deliveries (order_id, created_at asc);

alter table public.order_deliveries enable row level security;

create policy "Order deliveries are visible to participants"
  on public.order_deliveries
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.gig_orders o
      where o.id = order_id
        and (
          o.buyer_id = (select auth.uid())
          or o.seller_id = (select auth.uid())
        )
    )
  );

create policy "Sellers can submit delivery notes on active orders"
  on public.order_deliveries
  for insert
  to authenticated
  with check (
    seller_id = (select auth.uid())
    and exists (
      select 1
      from public.gig_orders o
      where o.id = order_id
        and o.seller_id = (select auth.uid())
        and o.status in ('in_progress', 'revision_requested')
    )
  );

grant select on public.order_deliveries to authenticated;
grant insert (order_id, seller_id, message)
  on public.order_deliveries to authenticated;

create function private.prepare_order_delivery()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  order_record record;
begin
  select seller_id, status, delivery_count
    into order_record
  from public.gig_orders
  where id = new.order_id
  for update;

  if not found
    or order_record.seller_id <> (select auth.uid())
    or order_record.status not in ('in_progress', 'revision_requested') then
    raise exception 'This order is not ready for a seller delivery'
      using errcode = 'check_violation';
  end if;

  new.seller_id := order_record.seller_id;
  new.revision_number := order_record.delivery_count + 1;

  update public.gig_orders
  set delivery_count = new.revision_number
  where id = new.order_id;

  return new;
end;
$$;

revoke all on function private.prepare_order_delivery() from public, anon, authenticated;

create trigger order_deliveries_prepare
  before insert on public.order_deliveries
  for each row
  execute function private.prepare_order_delivery();

create function private.mark_order_delivered()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.gig_orders
  set status = 'delivered'
  where id = new.order_id;

  return new;
end;
$$;

revoke all on function private.mark_order_delivered() from public, anon, authenticated;

create trigger order_deliveries_mark_order_delivered
  after insert on public.order_deliveries
  for each row
  execute function private.mark_order_delivered();

create function private.guard_order_delivery_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Order delivery records are append-only'
    using errcode = 'check_violation';
end;
$$;

revoke all on function private.guard_order_delivery_changes() from public, anon, authenticated;

create trigger order_deliveries_append_only
  before update or delete on public.order_deliveries
  for each row
  execute function private.guard_order_delivery_changes();
