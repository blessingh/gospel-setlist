-- Favorites and share links for setlists

create table public.setlist_favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  setlist_id uuid not null references public.setlists (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, setlist_id)
);

create table public.setlist_share_links (
  id uuid primary key default gen_random_uuid(),
  setlist_id uuid not null references public.setlists (id) on delete cascade,
  slug text unique not null,
  created_by uuid references public.profiles (id),
  expires_at timestamptz,
  view_only boolean not null default true,
  created_at timestamptz not null default now()
);

create index setlist_favorites_user_idx on public.setlist_favorites (user_id);
create index setlist_share_slug_idx on public.setlist_share_links (slug);

alter table public.setlist_favorites enable row level security;
alter table public.setlist_share_links enable row level security;