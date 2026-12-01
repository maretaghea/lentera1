create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_roles
  add column if not exists is_active boolean not null default true;

alter table public.user_roles enable row level security;

create or replace function public.has_current_user_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = p_role
      and is_active
  );
$$;

revoke all on function public.has_current_user_role(text) from public;
grant execute on function public.has_current_user_role(text) to authenticated;

drop policy if exists "Users can read own role or admins can read all"
  on public.user_roles;
create policy "Users can read own role or admins can read all"
  on public.user_roles
  for select
  to authenticated
  using (user_id = (select auth.uid()) or public.has_current_user_role('admin'));

grant select on public.user_roles to authenticated;
revoke insert, update, delete on public.user_roles from anon, authenticated;

create or replace function public.assign_default_user_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_roles (user_id, role)
  values (new.id, 'user')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_assign_role on auth.users;
create trigger on_auth_user_created_assign_role
  after insert on auth.users
  for each row execute function public.assign_default_user_role();

insert into public.user_roles (user_id, role)
select id, 'user'
from auth.users
on conflict (user_id) do nothing;

do $$
declare
  initial_admin_id uuid;
begin
  select id
  into initial_admin_id
  from auth.users
  where lower(email) = lower('maretaghea6@gmail.com')
  limit 1;

  if initial_admin_id is null then
    raise exception 'Initial admin account maretaghea6@gmail.com was not found in auth.users.';
  end if;

  insert into public.user_roles (user_id, role)
  values (initial_admin_id, 'admin')
  on conflict (user_id) do update
  set role = 'admin', is_active = true, updated_at = now();
end;
$$;

create table if not exists public.spatial_layers (
  layer_key text primary key check (layer_key in ('pl', 'znt', 'persil', 'toponim')),
  geojson jsonb not null
    check (
      jsonb_typeof(geojson) = 'object'
      and coalesce(geojson ->> 'type' = 'FeatureCollection', false)
      and coalesce(jsonb_typeof(geojson -> 'features') = 'array', false)
    ),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.spatial_layers enable row level security;

drop policy if exists "Spatial layers are public to read"
  on public.spatial_layers;
create policy "Spatial layers are public to read"
  on public.spatial_layers
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage spatial layers"
  on public.spatial_layers;
create policy "Admins can manage spatial layers"
  on public.spatial_layers
  for all
  to authenticated
  using (public.has_current_user_role('admin'))
  with check (public.has_current_user_role('admin'));

grant select on public.spatial_layers to anon, authenticated;
grant insert, update, delete on public.spatial_layers to authenticated;
