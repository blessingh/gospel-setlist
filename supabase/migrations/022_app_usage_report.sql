-- App usage telemetry (session pings) + admin usage report RPCs.

create table if not exists public.gs_app_usage_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  last_ping_at timestamptz not null default now(),
  active_seconds integer not null default 0 check (active_seconds >= 0)
);

create table if not exists public.gs_app_usage_daily (
  usage_date date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  active_seconds integer not null default 0 check (active_seconds >= 0),
  session_starts integer not null default 0 check (session_starts >= 0),
  primary key (usage_date, user_id)
);

create index if not exists gs_app_usage_sessions_user_started_idx
  on public.gs_app_usage_sessions (user_id, started_at desc);

create index if not exists gs_app_usage_daily_date_idx
  on public.gs_app_usage_daily (usage_date desc);

alter table public.gs_app_usage_sessions enable row level security;
alter table public.gs_app_usage_daily enable row level security;

-- Rows written only via security definer RPCs.

create or replace function public.gs_usage_ping(
  p_session_id uuid default null,
  p_elapsed_seconds integer default 60
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_session_id uuid;
  v_elapsed integer := greatest(0, least(coalesce(p_elapsed_seconds, 0), 300));
  v_today date := (timezone('utc', now()))::date;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if v_elapsed = 0 then
    v_elapsed := 60;
  end if;

  if p_session_id is not null then
    select s.id
    into v_session_id
    from public.gs_app_usage_sessions s
    where s.id = p_session_id
      and s.user_id = v_uid
      and s.last_ping_at > now() - interval '45 minutes';
  end if;

  if v_session_id is null then
    insert into public.gs_app_usage_sessions (user_id, active_seconds)
    values (v_uid, v_elapsed)
    returning id into v_session_id;

    insert into public.gs_app_usage_daily (usage_date, user_id, active_seconds, session_starts)
    values (v_today, v_uid, v_elapsed, 1)
    on conflict (usage_date, user_id) do update
      set active_seconds = public.gs_app_usage_daily.active_seconds + excluded.active_seconds,
          session_starts = public.gs_app_usage_daily.session_starts + 1;
  else
    update public.gs_app_usage_sessions
    set
      last_ping_at = now(),
      active_seconds = active_seconds + v_elapsed
    where id = v_session_id;

    insert into public.gs_app_usage_daily (usage_date, user_id, active_seconds, session_starts)
    values (v_today, v_uid, v_elapsed, 0)
    on conflict (usage_date, user_id) do update
      set active_seconds = public.gs_app_usage_daily.active_seconds + excluded.active_seconds;
  end if;

  return v_session_id;
end;
$$;

create or replace function public.gs_admin_usage_report(
  p_from date default ((timezone('utc', now()))::date - 30),
  p_to date default (timezone('utc', now()))::date
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from date := coalesce(p_from, ((timezone('utc', now()))::date - 30));
  v_to date := coalesce(p_to, (timezone('utc', now()))::date);
begin
  if not public.gs_is_app_admin() then
    raise exception 'Administrator access required';
  end if;

  if v_from > v_to then
    raise exception 'Invalid date range';
  end if;

  return jsonb_build_object(
    'from', v_from,
    'to', v_to,
    'daily',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'date', d.usage_date,
            'users', d.users,
            'active_seconds', d.active_seconds,
            'sessions', d.sessions
          )
          order by d.usage_date
        )
        from (
          select
            usage_date,
            count(distinct user_id)::int as users,
            coalesce(sum(active_seconds), 0)::int as active_seconds,
            coalesce(sum(session_starts), 0)::int as sessions
          from public.gs_app_usage_daily
          where usage_date between v_from and v_to
          group by usage_date
        ) d
      ),
      '[]'::jsonb
    ),
    'summary',
    (
      select jsonb_build_object(
        'distinct_users',
        coalesce(count(distinct user_id), 0)::int,
        'active_seconds',
        coalesce(sum(active_seconds), 0)::int,
        'session_starts',
        coalesce(sum(session_starts), 0)::int
      )
      from public.gs_app_usage_daily
      where usage_date between v_from and v_to
    ),
    'by_user',
    coalesce(
      (
        select jsonb_agg(row order by (row ->> 'active_seconds')::int desc)
        from (
          select jsonb_build_object(
            'user_id', u.id,
            'email', u.email,
            'display_name', coalesce(s.display_name, split_part(u.email, '@', 1)),
            'active_seconds', coalesce(sum(d.active_seconds), 0)::int,
            'days_active', count(distinct d.usage_date)::int,
            'session_starts', coalesce(sum(d.session_starts), 0)::int
          ) as row
          from public.gs_app_usage_daily d
          join auth.users u on u.id = d.user_id
          left join public.gs_user_settings s on s.user_id = d.user_id
          where d.usage_date between v_from and v_to
          group by u.id, u.email, s.display_name
        ) t
      ),
      '[]'::jsonb
    )
  );
end;
$$;

grant execute on function public.gs_usage_ping(uuid, integer) to authenticated;
grant execute on function public.gs_admin_usage_report(date, date) to authenticated;

notify pgrst, 'reload schema';