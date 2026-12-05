-- Session 11: profiles. Run in the Supabase SQL editor. Safe to run more than once.

alter table profiles enable row level security;

alter table profiles drop constraint if exists profiles_display_name_len;
alter table profiles add constraint profiles_display_name_len
  check (char_length(display_name) between 1 and 20);

-- A logged-in user may read/update only their own row directly.
drop policy if exists "profiles_select_own" on profiles;
create policy "profiles_select_own" on profiles for select using (auth.uid() = id);

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Public, email-free view for leaderboards (session 12 reads from this).
create or replace view public_profiles as
  select id, display_name, avatar_url from profiles;
grant select on public_profiles to anon, authenticated;
