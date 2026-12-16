-- LANCERIVO v1: public member profiles.
-- Apply with the Supabase SQL editor or Supabase CLI after configuring a project.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create type public.account_type as enum ('client', 'freelancer', 'both');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Member',
  handle text unique,
  avatar_url text,
  headline text,
  country_code text,
  account_type public.account_type not null default 'freelancer',
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_country_code_length check (
    country_code is null or char_length(country_code) = 2
  )
);

create index profiles_public_account_type_idx
  on public.profiles (account_type, created_at desc)
  where is_public = true;

alter table public.profiles enable row level security;

create policy "Public profiles and their owners are visible"
  on public.profiles
  for select
  to anon, authenticated
  using (is_public = true or (select auth.uid()) = id);

create policy "Members can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant usage on type public.account_type to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (display_name, handle, avatar_url, headline, country_code, account_type, is_public, updated_at)
  on public.profiles to authenticated;

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function private.set_updated_at();

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_account_type public.account_type;
  selected_display_name text;
begin
  selected_account_type := case
    when new.raw_user_meta_data ->> 'account_type' = 'client' then 'client'::public.account_type
    when new.raw_user_meta_data ->> 'account_type' = 'both' then 'both'::public.account_type
    else 'freelancer'::public.account_type
  end;

  selected_display_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Member'
  );

  insert into public.profiles (id, display_name, account_type)
  values (new.id, selected_display_name, selected_account_type)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();
