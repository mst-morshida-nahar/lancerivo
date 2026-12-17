-- LANCERIVO v1: fields used by the member profile editor.

alter table public.profiles
  add column bio text not null default '',
  add column skills text[] not null default '{}',
  add column portfolio_url text;

alter table public.profiles
  add constraint profiles_bio_length check (char_length(bio) <= 1600),
  add constraint profiles_headline_length check (headline is null or char_length(headline) <= 120),
  add constraint profiles_handle_format check (
    handle is null or handle ~ '^[a-z0-9][a-z0-9_-]{1,22}[a-z0-9]$'
  ),
  add constraint profiles_country_code_format check (
    country_code is null or country_code ~ '^[A-Z]{2}$'
  ),
  add constraint profiles_skill_count check (cardinality(skills) <= 20),
  add constraint profiles_portfolio_url_format check (
    portfolio_url is null or portfolio_url ~* '^https?://[^[:space:]]+$'
  );

create unique index profiles_handle_lower_idx
  on public.profiles (lower(handle))
  where handle is not null;

grant update (bio, skills, portfolio_url)
  on public.profiles to authenticated;
