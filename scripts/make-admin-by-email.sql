-- Run in Supabase SQL Editor (Dashboard → SQL).
-- Grants Gospel Setlist catalog admin (add/edit songs) for COG Pudur.
-- Replace the email below, then Run.

insert into public.gs_user_settings (user_id, display_name, worship_role, login_username)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1)),
  'admin',
  'cog-pudur'
from auth.users u
where u.email ilike 'blessingh84@gmail.com'
on conflict (user_id) do update set
  worship_role = 'admin',
  login_username = coalesce(gs_user_settings.login_username, excluded.login_username),
  updated_at = now();

insert into public.gs_organization_members (organization_id, user_id, role)
select o.id, u.id, 'admin'
from public.gs_organizations o
cross join auth.users u
where o.slug = 'cog-pudur'
  and u.email ilike 'blessingh84@gmail.com'
on conflict (organization_id, user_id) do update set
  role = 'admin';

-- Sign out and sign in again in the app so the session picks up worship_role.