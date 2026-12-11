-- Multi-church: COG Pudur as primary org, active org on user, admin-managed memberships

alter table public.gs_user_settings
  add column if not exists active_organization_id uuid
    references public.gs_organizations (id) on delete set null;

insert into public.gs_organizations (name, slug)
values ('Church of God — Pudur', 'cog-pudur')
on conflict (slug) do update
  set name = excluded.name;

-- Move existing default-tenant data to cog-pudur
do $$
declare
  default_org_id uuid;
  cog_org_id uuid;
begin
  select id into default_org_id from public.gs_organizations where slug = 'default' limit 1;
  select id into cog_org_id from public.gs_organizations where slug = 'cog-pudur' limit 1;

  if default_org_id is not null and cog_org_id is not null then
    insert into public.gs_organization_members (organization_id, user_id, role)
    select cog_org_id, m.user_id, m.role
    from public.gs_organization_members m
    where m.organization_id = default_org_id
    on conflict do nothing;

    update public.gs_songs
    set organization_id = cog_org_id
    where organization_id = default_org_id;

    update public.gs_setlists
    set organization_id = cog_org_id
    where organization_id = default_org_id;

    update public.gs_user_song_preferences
    set organization_id = cog_org_id
    where organization_id = default_org_id;
  end if;
end $$;

update public.gs_user_settings u
set active_organization_id = o.id
from public.gs_organizations o
where o.slug = 'cog-pudur'
  and u.active_organization_id is null;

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
  ) in ('admin', 'leader');
$$;

grant execute on function public.gs_is_app_admin() to authenticated;

drop policy if exists gs_orgs_insert on public.gs_organizations;
create policy gs_orgs_insert on public.gs_organizations
  for insert to authenticated
  with check (public.gs_is_app_admin());

drop policy if exists gs_orgs_update on public.gs_organizations;
create policy gs_orgs_update on public.gs_organizations
  for update to authenticated
  using (public.gs_is_app_admin())
  with check (public.gs_is_app_admin());

drop policy if exists gs_members_admin on public.gs_organization_members;
create policy gs_members_admin on public.gs_organization_members
  for all to authenticated
  using (public.gs_is_app_admin())
  with check (public.gs_is_app_admin());

-- New signups join primary church (not generic default)
create or replace function public.gs_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  primary_org_id uuid;
begin
  insert into public.gs_user_settings (user_id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;

  select id into primary_org_id
  from public.gs_organizations
  where slug = 'cog-pudur'
  limit 1;

  if primary_org_id is null then
    select id into primary_org_id
    from public.gs_organizations
    where slug = 'default'
    limit 1;
  end if;

  if primary_org_id is not null then
    insert into public.gs_organization_members (organization_id, user_id, role)
    values (primary_org_id, new.id, 'musician')
    on conflict do nothing;

    update public.gs_user_settings
    set active_organization_id = primary_org_id
    where user_id = new.id
      and active_organization_id is null;
  end if;

  return new;
end;
$$;