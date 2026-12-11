-- Gospel Setlist — initial schema (dedicated Supabase project only)
-- If you share the fin-dash Supabase project, run 004_fin_dash_shared_project.sql instead.

create extension if not exists pg_trgm;

create type public.member_role as enum ('admin', 'leader', 'musician', 'viewer');
create type public.song_language as enum ('ta', 'en', 'both');
create type public.notation_style as enum ('number', 'letter');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  default_notation public.notation_style not null default 'number',
  default_key text,
  created_at timestamptz not null default now()
);

create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'musician',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table public.songs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title_ta text,
  title_en text,
  title_translit text,
  language public.song_language not null default 'ta',
  original_key text not null,
  time_signature text default '4/4',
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

create index songs_org_idx on public.songs (organization_id);
create index songs_title_en_trgm on public.songs using gin (title_en gin_trgm_ops);
create index songs_title_ta_trgm on public.songs using gin (title_ta gin_trgm_ops);
create index songs_title_translit_trgm on public.songs using gin (title_translit gin_trgm_ops);
create index songs_search_trgm on public.songs using gin (search_blob gin_trgm_ops);

create table public.setlists (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  title text not null,
  service_date date,
  notes text,
  is_shared boolean not null default true,
  owner_user_id uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.setlist_items (
  id uuid primary key default gen_random_uuid(),
  setlist_id uuid not null references public.setlists (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete restrict,
  position int not null,
  team_key text,
  notes text,
  unique (setlist_id, position)
);

create table public.user_song_preferences (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete cascade,
  preferred_key text,
  notation public.notation_style,
  primary key (organization_id, user_id, song_id)
);

-- Live “follow leader” during service
create table public.setlist_sessions (
  id uuid primary key default gen_random_uuid(),
  setlist_id uuid not null references public.setlists (id) on delete cascade,
  leader_user_id uuid not null references public.profiles (id),
  current_position int not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- RLS (enable + policies — adjust for your auth claims)
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.songs enable row level security;
alter table public.setlists enable row level security;
alter table public.setlist_items enable row level security;
alter table public.user_song_preferences enable row level security;
alter table public.setlist_sessions enable row level security;

-- Example: members can read songs in their org (implement is_org_member helper in Supabase)
-- create policy songs_select on public.songs for select using (
--   exists (
--     select 1 from public.organization_members m
--     where m.organization_id = songs.organization_id and m.user_id = auth.uid()
--   )
-- );