-- Use before creating an independent team login named cog-pudur.
-- Removes the username alias from your personal account (migration 011 / attach script).

update public.gs_user_settings s
set login_username = null, updated_at = now()
from auth.users u
where s.user_id = u.id
  and u.email ilike 'blessingh84@gmail.com'
  and s.login_username = 'cog-pudur';

-- Optional: delete a broken team-only auth user so you can recreate it in Admin → Users
-- (uncomment and set email if you created username-only account before)
-- select id, email from auth.users where email = 'cog-pudur@login.gospel-setlist.app';