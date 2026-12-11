-- OPTIONAL ALIAS ONLY: sign in as cog-pudur with the SAME password as your email.
-- For an independent team password, do NOT run this. Use Admin → Users →
-- "Shared team login", or run clear-team-username-alias.sql first, then create team login.

update public.gs_user_settings s
set
  login_username = 'cog-pudur',
  updated_at = now()
from auth.users u
where s.user_id = u.id
  and u.email ilike 'blessingh84@gmail.com'
  and not exists (
    select 1
    from public.gs_user_settings x
    where x.login_username = 'cog-pudur'
      and x.user_id <> s.user_id
  );

-- Check:
select u.email, s.login_username, s.worship_role
from auth.users u
join public.gs_user_settings s on s.user_id = u.id
where s.login_username = 'cog-pudur';