-- Username `cog-pudur` was on the personal admin row; team login uses
-- cog-pudur@login.gospel-setlist.app. Run once in SQL Editor, then set the
-- team password again under Admin → Users if needed.

-- Personal admin: sign in with blessingh84@gmail.com only (no shared username).
update public.gs_user_settings
set login_username = null, updated_at = now()
where user_id = (
  select id from auth.users where lower(email) = lower('blessingh84@gmail.com')
);

-- Shared team login: username cog-pudur → this auth user.
update public.gs_user_settings
set
  login_username = 'cog-pudur',
  updated_at = now()
where user_id = (
  select id from auth.users
  where lower(email) = lower('cog-pudur@login.gospel-setlist.app')
);

-- Verify:
-- select s.login_username, s.worship_role, u.email
-- from gs_user_settings s join auth.users u on u.id = s.user_id
-- where lower(s.login_username) = 'cog-pudur' or u.email ilike '%cog-pudur%';