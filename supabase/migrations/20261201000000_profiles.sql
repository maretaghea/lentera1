create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  username text not null,
  username_normalized text not null unique,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
  profile_username text;
begin
  profile_name := nullif(btrim(new.raw_user_meta_data ->> 'name'), '');
  profile_username := lower(btrim(coalesce(
    new.raw_user_meta_data ->> 'username',
    profile_name,
    split_part(new.email, '@', 1)
  )));

  if profile_username = '' then
    raise exception 'A username is required to create a profile';
  end if;

  insert into public.profiles (id, display_name, username, username_normalized, email)
  values (
    new.id,
    coalesce(profile_name, profile_username),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'username'), ''), profile_username),
    profile_username,
    new.email
  );

  return new;
end;
$$;

create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();
