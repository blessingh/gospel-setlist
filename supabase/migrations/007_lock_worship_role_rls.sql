-- Prevent users from promoting themselves to admin via the client API.
-- Role changes must go through the admin-users Edge Function (service role).

create or replace function public.gs_prevent_self_role_escalation()
returns trigger
language plpgsql
as $$
begin
  if old.worship_role is distinct from new.worship_role then
    if current_setting('request.jwt.claim.role', true) = 'service_role' then
      return new;
    end if;
    raise exception 'worship_role can only be changed by an admin';
  end if;
  return new;
end;
$$;

drop trigger if exists gs_user_settings_role_guard on public.gs_user_settings;
create trigger gs_user_settings_role_guard
  before update on public.gs_user_settings
  for each row execute function public.gs_prevent_self_role_escalation();