-- DEPRECATED: shared Supabase project with fin-dash (couples profiles table).
-- For new installs use 004_gospel_setlist_schema.sql on a dedicated Supabase project.
-- Gospel Setlist schema on a shared Supabase project (e.g. fin-dash).
-- Idempotent: safe to run in SQL Editor multiple times.
-- Does NOT recreate public.profiles (fin-dash already has it).

create extension if not exists pg_trgm;

-- Optional worship prefs on existing auth profile row
alter table public.profiles
  add column if not exists default_notation text not null default 'number'
    check (default_notation in ('number', 'letter')),
  add column if not exists default_key text,
  add column if not exists worship_role text not null default 'musician'
    check (worship_role in ('admin', 'leader', 'musician', 'viewer'));

comment on column public.profiles.worship_role is
  'Gospel Setlist app role; also honor auth.users raw_user_meta_data.role = admin';

do $$ begin
  create type public.gs_member_role as enum ('admin', 'leader', 'musician', 'viewer');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.gs_song_language as enum ('ta', 'en', 'both');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.gs_notation_style as enum ('number', 'letter');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.gs_sunday_service_slot as enum ('first', 'second');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.gs_setlist_kind as enum ('sunday', 'general');
exception when duplicate_object then null;
end $$;

create table if not exists public.gs_organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.gs_organization_members (
  organization_id uuid not null references public.gs_organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.gs_member_role not null default 'musician',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create index if not exists gs_org_members_user_idx
  on public.gs_organization_members (user_id);

create table if not exists public.gs_songs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.gs_organizations (id) on delete cascade,
  title_ta text,
  title_en text,
  title_translit text,
  language public.gs_song_language not null default 'ta',
  original_key text not null,
  time_signature text not null default '4/4',
  bpm smallint,
  tags text[] not null default '{}',
  chordpro_content text not null,
  search_blob text generated always as (
    lower(
      coalesce(title_en, '') || ' ' ||
      coalesce(title_ta, '') || ' ' ||
      coalesce(title_translit, '') || ' ' ||
      coalesce(chordpro_content, '')
    )
  ) stored,
  created_by uuid references public.profiles (id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists gs_songs_org_idx on public.gs_songs (organization_id);
create index if not exists gs_songs_title_en_trgm on public.gs_songs using gin (title_en gin_trgm_ops);
create index if not exists gs_songs_title_ta_trgm on public.gs_songs using gin (title_ta gin_trgm_ops);
create index if not exists gs_songs_title_translit_trgm on public.gs_songs using gin (title_translit gin_trgm_ops);
create index if not exists gs_songs_search_trgm on public.gs_songs using gin (search_blob gin_trgm_ops);

create table if not exists public.gs_setlists (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.gs_organizations (id) on delete cascade,
  title text not null,
  service_date date,
  notes text,
  is_shared boolean not null default true,
  owner_user_id uuid references public.profiles (id),
  kind public.gs_setlist_kind not null default 'general',
  sunday_slot public.gs_sunday_service_slot,
  share_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.gs_setlist_items (
  id uuid primary key default gen_random_uuid(),
  setlist_id uuid not null references public.gs_setlists (id) on delete cascade,
  song_id uuid not null references public.gs_songs (id) on delete restrict,
  position int not null,
  team_key text,
  notes text,
  unique (setlist_id, position)
);

create table if not exists public.gs_user_song_preferences (
  organization_id uuid not null references public.gs_organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  song_id uuid not null references public.gs_songs (id) on delete cascade,
  preferred_key text,
  notation public.gs_notation_style,
  primary key (organization_id, user_id, song_id)
);

create table if not exists public.gs_setlist_sessions (
  id uuid primary key default gen_random_uuid(),
  setlist_id uuid not null references public.gs_setlists (id) on delete cascade,
  leader_user_id uuid not null references public.profiles (id),
  current_position int not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.gs_setlist_favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  setlist_id uuid not null references public.gs_setlists (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, setlist_id)
);

create table if not exists public.gs_setlist_share_links (
  id uuid primary key default gen_random_uuid(),
  setlist_id uuid not null references public.gs_setlists (id) on delete cascade,
  slug text unique not null,
  created_by uuid references public.profiles (id),
  expires_at timestamptz,
  view_only boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists gs_setlist_favorites_user_idx on public.gs_setlist_favorites (user_id);
create index if not exists gs_setlist_share_slug_idx on public.gs_setlist_share_links (slug);

-- Default org for new worship users (one row; slug is stable)
insert into public.gs_organizations (name, slug)
values ('Default worship team', 'default')
on conflict (slug) do nothing;

-- Auto-enroll new auth users into default org as musicians
create or replace function public.gs_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  default_org_id uuid;
begin
  -- fin-dash may create profiles in another trigger; ensure row exists for FK
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  select id into default_org_id from public.gs_organizations where slug = 'default' limit 1;

  if default_org_id is not null then
    insert into public.gs_organization_members (organization_id, user_id, role)
    values (default_org_id, new.id, 'musician')
    on conflict do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists gs_on_auth_user_created on auth.users;
create trigger gs_on_auth_user_created
  after insert on auth.users
  for each row execute function public.gs_handle_new_user();

-- Backfill: fin-dash users already in auth.users → default org
insert into public.gs_organization_members (organization_id, user_id, role)
select o.id, u.id, 'musician'
from auth.users u
cross join public.gs_organizations o
where o.slug = 'default'
on conflict do nothing;

-- RLS helpers
create or replace function public.gs_is_org_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.gs_organization_members m
    where m.organization_id = org_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.gs_is_org_admin(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.gs_organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.role in ('admin', 'leader')
  )
  or coalesce(
    (select worship_role from public.profiles p where p.id = auth.uid()),
    'musician'
  ) = 'admin';
$$;

grant execute on function public.gs_is_org_member(uuid) to authenticated;
grant execute on function public.gs_is_org_admin(uuid) to authenticated;

alter table public.gs_organizations enable row level security;
alter table public.gs_organization_members enable row level security;
alter table public.gs_songs enable row level security;
alter table public.gs_setlists enable row level security;
alter table public.gs_setlist_items enable row level security;
alter table public.gs_user_song_preferences enable row level security;
alter table public.gs_setlist_sessions enable row level security;
alter table public.gs_setlist_favorites enable row level security;
alter table public.gs_setlist_share_links enable row level security;

drop policy if exists gs_orgs_select on public.gs_organizations;
create policy gs_orgs_select on public.gs_organizations
  for select to authenticated
  using (public.gs_is_org_member(id));

drop policy if exists gs_members_select on public.gs_organization_members;
create policy gs_members_select on public.gs_organization_members
  for select to authenticated
  using (user_id = auth.uid() or public.gs_is_org_member(organization_id));

drop policy if exists gs_songs_select on public.gs_songs;
create policy gs_songs_select on public.gs_songs
  for select to authenticated
  using (public.gs_is_org_member(organization_id));

drop policy if exists gs_songs_insert on public.gs_songs;
create policy gs_songs_insert on public.gs_songs
  for insert to authenticated
  with check (public.gs_is_org_admin(organization_id));

drop policy if exists gs_songs_update on public.gs_songs;
create policy gs_songs_update on public.gs_songs
  for update to authenticated
  using (public.gs_is_org_admin(organization_id))
  with check (public.gs_is_org_admin(organization_id));

drop policy if exists gs_songs_delete on public.gs_songs;
create policy gs_songs_delete on public.gs_songs
  for delete to authenticated
  using (public.gs_is_org_admin(organization_id));

drop policy if exists gs_setlists_select on public.gs_setlists;
create policy gs_setlists_select on public.gs_setlists
  for select to authenticated
  using (public.gs_is_org_member(organization_id));

drop policy if exists gs_setlists_write on public.gs_setlists;
create policy gs_setlists_write on public.gs_setlists
  for all to authenticated
  using (
    owner_user_id = auth.uid()
    or public.gs_is_org_admin(organization_id)
  )
  with check (
    owner_user_id = auth.uid()
    or public.gs_is_org_admin(organization_id)
  );

drop policy if exists gs_setlist_items_select on public.gs_setlist_items;
create policy gs_setlist_items_select on public.gs_setlist_items
  for select to authenticated
  using (
    exists (
      select 1 from public.gs_setlists s
      where s.id = setlist_id and public.gs_is_org_member(s.organization_id)
    )
  );

drop policy if exists gs_setlist_items_write on public.gs_setlist_items;
create policy gs_setlist_items_write on public.gs_setlist_items
  for all to authenticated
  using (
    exists (
      select 1 from public.gs_setlists s
      where s.id = setlist_id
        and (s.owner_user_id = auth.uid() or public.gs_is_org_admin(s.organization_id))
    )
  )
  with check (
    exists (
      select 1 from public.gs_setlists s
      where s.id = setlist_id
        and (s.owner_user_id = auth.uid() or public.gs_is_org_admin(s.organization_id))
    )
  );

drop policy if exists gs_prefs_all on public.gs_user_song_preferences;
create policy gs_prefs_all on public.gs_user_song_preferences
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists gs_favorites_all on public.gs_setlist_favorites;
create policy gs_favorites_all on public.gs_setlist_favorites
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists gs_share_links_select on public.gs_setlist_share_links;
create policy gs_share_links_select on public.gs_setlist_share_links
  for select to authenticated
  using (
    exists (
      select 1 from public.gs_setlists s
      where s.id = setlist_id and public.gs_is_org_member(s.organization_id)
    )
  );

drop policy if exists gs_share_links_write on public.gs_setlist_share_links;
create policy gs_share_links_write on public.gs_setlist_share_links
  for all to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());