-- OPTIONAL: alias only — username cog-pudur uses the SAME password as that admin's email.
-- For a separate shared password, skip this migration. Use Admin → Users →
-- "Shared team login" instead (username + its own password).
-- Safe to re-run: skips if cog-pudur is already taken or no admin exists.

update public.gs_user_settings s
set
  login_username = 'cog-pudur',
  updated_at = now()
where s.login_username is null
  and s.worship_role in ('admin', 'leader')
  and not exists (
    select 1
    from public.gs_user_settings x
    where x.login_username = 'cog-pudur'
  )
  and s.user_id = (
    select user_id
    from public.gs_user_settings
    where worship_role in ('admin', 'leader')
      and login_username is null
    order by updated_at asc nulls last
    limit 1
  );