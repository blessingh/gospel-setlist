-- Detach Gospel Setlist from other apps' tables (e.g. fin-dash public.profiles).
-- Run on an existing DB after 004_fin_dash_shared_project.sql + 005.

create table if not exists public.gs_user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  default_notation text not null default 'number'
    check (default_notation in ('number', 'letter')),
  default_key text,
  theme text not null default 'light'
    check (theme in ('light', 'dark')),
  worship_role text not null default 'musician'
    check (worship_role in ('admin', 'leader', 'musician', 'viewer')),
  updated_at timestamptz not null default now()
);

alter table public.gs_user_settings enable row level security;

drop policy if exists gs_user_settings_own on public.gs_user_settings;
create policy gs_user_settings_own on public.gs_user_settings
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Copy worship prefs off shared profiles if those columns exist (no-op otherwise)
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'worship_role'
  ) then
    insert into public.gs_user_settings (
      user_id, display_name, default_notation, default_key, theme, worship_role
    )
    select
      p.id,
      p.display_name,
      coalesce(p.default_notation, 'number'),
      p.default_key,
      case when p.theme in ('light', 'dark') then p.theme else 'light' end,
      coalesce(p.worship_role, 'musician')
    from public.profiles p
    on conflict (user_id) do update set
      display_name = coalesce(excluded.display_name, gs_user_settings.display_name),
      default_notation = excluded.default_notation,
      default_key = coalesce(excluded.default_key, gs_user_settings.default_key),
      theme = excluded.theme,
      worship_role = excluded.worship_role;
  end if;
end $$;

insert into public.gs_user_settings (user_id, display_name)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1))
from auth.users u
on conflict (user_id) do nothing;

create or replace function public.gs_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  default_org_id uuid;
begin
  insert into public.gs_user_settings (user_id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;

  select id into default_org_id from public.gs_organizations where slug = 'default' limit 1;

  if default_org_id is not null then
    insert into public.gs_organization_members (organization_id, user_id, role)
    values (default_org_id, new.id, 'musician')
    on conflict do nothing;
  end if;

  return new;
end;
$$;

create or replace function public.gs_is_org_admin(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.gs_organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.role in ('admin', 'leader')
  )
  or coalesce(
    (select worship_role from public.gs_user_settings s where s.user_id = auth.uid()),
    'musician'
  ) in ('admin', 'leader');
$$;