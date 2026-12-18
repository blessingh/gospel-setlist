-- App admin (worship_role admin): churches, users, delete catalog songs.
-- Church admin (church_admin): songs/setlists edits; no catalog delete; no app admin APIs.

alter table public.gs_user_settings
  drop constraint if exists gs_user_settings_worship_role_check;

alter table public.gs_user_settings
  add constraint gs_user_settings_worship_role_check
  check (worship_role in ('admin', 'church_admin', 'leader', 'musician', 'viewer'));

update public.gs_user_settings
set worship_role = 'church_admin'
where worship_role = 'leader';

create or replace function public.gs_is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select worship_role from public.gs_user_settings s where s.user_id = auth.uid()),
    'musician'
  ) = 'admin';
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
  ) in ('admin', 'church_admin');
$$;

create or replace function public.gs_can_delete_catalog_song(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select worship_role from public.gs_user_settings s where s.user_id = auth.uid()),
    'musician'
  ) = 'admin';
$$;

grant execute on function public.gs_can_delete_catalog_song(uuid) to authenticated;

drop policy if exists gs_songs_delete on public.gs_songs;
create policy gs_songs_delete on public.gs_songs
  for delete to authenticated
  using (public.gs_can_delete_catalog_song(organization_id));