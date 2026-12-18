-- Church admin: edit songs, manage setlists; cannot delete catalog songs or manage Users/Churches.
-- Replace email before running in Supabase SQL Editor.

insert into public.gs_user_settings (user_id, display_name, worship_role, login_username)
select
  u.id,
  coalesce(s.display_name, split_part(u.email, '@', 1)),
  'church_admin',
  s.login_username
from auth.users u
left join public.gs_user_settings s on s.user_id = u.id
where lower(u.email) = lower('TEAM_MEMBER@example.com')
on conflict (user_id) do update set
  worship_role = 'church_admin',
  updated_at = now();

insert into public.gs_organization_members (organization_id, user_id, role)
select o.id, u.id, 'leader'
from auth.users u
cross join public.gs_organizations o
where lower(u.email) = lower('TEAM_MEMBER@example.com')
  and o.slug = 'cog-pudur'
on conflict (organization_id, user_id) do update set
  role = 'leader';

-- Sign out and sign in again so the app loads worship_role church_admin.