-- Columns needed for app ↔ Postgres mapping

alter table public.gs_songs
  add column if not exists slug text;

create unique index if not exists gs_songs_org_slug_idx
  on public.gs_songs (organization_id, slug)
  where slug is not null;

alter table public.gs_setlists
  add column if not exists scope text not null default 'shared'
    check (scope in ('shared', 'personal')),
  add column if not exists legacy_id text,
  add column if not exists share_slug text;

create unique index if not exists gs_setlists_legacy_id_idx
  on public.gs_setlists (legacy_id)
  where legacy_id is not null;