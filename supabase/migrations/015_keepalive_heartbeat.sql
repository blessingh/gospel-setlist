-- Tiny table for scheduled keep-alive pings (Free plan inactivity).
-- Exposes only a constant row; used by CI/cron GET via anon key + RLS.
create table if not exists public.gs_keepalive_heartbeat (
  id smallint primary key default 1 check (id = 1),
  note text not null default 'gospel-setlist'
);

insert into public.gs_keepalive_heartbeat (id)
values (1)
on conflict (id) do nothing;

alter table public.gs_keepalive_heartbeat enable row level security;

drop policy if exists gs_keepalive_select on public.gs_keepalive_heartbeat;
create policy gs_keepalive_select on public.gs_keepalive_heartbeat
  for select to anon, authenticated
  using (true);

grant select on table public.gs_keepalive_heartbeat to anon, authenticated;