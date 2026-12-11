-- Team login usernames (shared credentials); sign-in accepts email or username.

alter table public.gs_user_settings
  add column if not exists login_username text;

create unique index if not exists gs_user_settings_login_username_idx
  on public.gs_user_settings (lower(login_username))
  where login_username is not null and trim(login_username) <> '';

alter table public.gs_user_settings
  drop constraint if exists gs_user_settings_login_username_format;

alter table public.gs_user_settings
  add constraint gs_user_settings_login_username_format check (
    login_username is null
    or login_username ~ '^[a-z0-9][a-z0-9_-]{2,31}$'
  );

-- Resolve sign-in identifier to auth email (anon allowed for login form).
create or replace function public.gs_resolve_login_email(p_identifier text)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  ident text := lower(trim(p_identifier));
  resolved text;
begin
  if ident = '' then
    return null;
  end if;

  if position('@' in ident) > 0 then
    return ident;
  end if;

  select u.email::text into resolved
  from public.gs_user_settings s
  join auth.users u on u.id = s.user_id
  where lower(s.login_username) = ident
  limit 1;

  return resolved;
end;
$$;

revoke all on function public.gs_resolve_login_email(text) from public;
grant execute on function public.gs_resolve_login_email(text) to anon, authenticated;

-- Admins can set team usernames when creating users from the admin UI.
drop policy if exists gs_user_settings_admin on public.gs_user_settings;
create policy gs_user_settings_admin on public.gs_user_settings
  for update to authenticated
  using (public.gs_is_app_admin())
  with check (public.gs_is_app_admin());