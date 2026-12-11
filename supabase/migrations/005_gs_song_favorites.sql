-- Per-user song favorites (mirrors gs_setlist_favorites)

create table if not exists public.gs_song_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  song_id uuid not null references public.gs_songs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);

create index if not exists gs_song_favorites_user_idx on public.gs_song_favorites (user_id);

alter table public.gs_song_favorites enable row level security;

drop policy if exists gs_song_favorites_all on public.gs_song_favorites;
create policy gs_song_favorites_all on public.gs_song_favorites
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());