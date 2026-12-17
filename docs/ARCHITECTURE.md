# Gospel Setlist — architecture

## Verdict on the proposed stack

Your **local-first PWA + Supabase + ChordSheetJS + Cloudflare Pages** plan is sound for 1,000+ songs and hundreds of users on a **$0 hobby tier**, with one important refinement: **store ChordPro as the canonical format**, but **accept the two-line “numbers over lyrics” editor** from your mockups via an import adapter (similar to [worship-team-app](https://github.com/FFFames/worship-team-app)).

| Requirement | Fit |
|-------------|-----|
| 1,000+ text songs (~2–8 KB each) | Well under Supabase 500 MB; offline cache via Dexie is optional redundancy |
| 100s of users + personal keys / setlists | Needs **multi-tenant RLS**, not just three tables |
| Tamil + English search | Dedicated columns + `pg_trgm` / full-text (see schema) |
| Numbers ↔ letters (your UI) | ChordSheetJS `{chord_style: number\|symbol}` + per-user display key |
| Live setlist follow | Supabase Realtime on `setlist_sessions`, or BroadcastChannel for same-room only |
| Open source + self-host | Supabase is OSS-friendly; ship `docker-compose` later for full portability |

### SvelteKit vs React + Vite

Both work. **React + Vite** is recommended here because:

- ChordSheetJS examples and several OSS worship apps (Selah, worship-team-app, Javya FE) already use it.
- Your team likely already knows React from other work.

SvelteKit wins slightly on bundle size; at 1k songs the bottleneck is **sync and search**, not framework choice.

### Alternatives (when to switch)

| Pattern | Use when |
|---------|----------|
| **Supabase (your plan)** | Fastest path: auth, RLS, Realtime, free tier |
| **Postgres + FastAPI (Javya-style)** | You want zero BaaS vendor; Docker self-host only |
| **Dexie-only (Open Setlist-style)** | Single user / no shared setlists; add sync later |
| **ElectricSQL / PowerSync** | Stronger offline-first sync; more engineering upfront |

For **shared + personal setlists**, a **hybrid** is ideal: Dexie mirror + Supabase as source of truth.

## Data model (multi-tenant)

```
organizations
  └── members (role: admin | leader | musician | viewer)
  └── songs (library — ChordPro + metadata)
  └── setlists (shared service plans)
        └── setlist_items (order, team default key)
  └── setlist_sessions (live: current_item_index, leader user)
profiles (per-user: default_notation, default_key)
user_song_preferences (org, user, song → preferred_key)
user_setlists (personal copies / “my Sunday list”)
user_setlist_items
```

**Personal vs shared**

- **Shared setlist**: leaders edit; musicians see the same order; optional team default transpose per song.
- **Your key**: `user_song_preferences.preferred_key` — UI only (matches “yours: D” in your screenshots); numbers stay Nashville; letters use ChordSheetJS transcoding to the user’s key.
- **Personal setlist**: user-owned; can reference the same `song_id`s without mutating the team list.

## Chord content

1. **Canonical**: ChordPro text with `{key: C}`, sections `{start_of_verse: INTRO}`, chords as `[1]` / `[D]` etc.
2. **Import**: two-line blocks → ChordPro (see `src/lib/chords/twoLineToChordPro.ts`).
3. **Render**: ChordSheetJS `HtmlDivFormatter` with notation toggle and optional semitone transpose for letter view.

## Search & filters

- `title_en`, `title_ta`, `title_translit` — indexed with `pg_trgm` for partial match (Tamil Unicode safe).
- `language` enum: `ta` | `en` | `both`
- Filters: key, time signature, tags, language, lyric snippet (`search_blob` maintained on save).

## Security

- Row Level Security on every table scoped by `organization_id`.
- Roles: only `admin`/`leader` mutate songs and shared setlists; `musician` can edit own preferences and personal setlists.
- Public **view-only link** (optional v2): tokenized read on one `setlist_id`.

## Deployment

- **Frontend**: Cloudflare Pages (or GitLab Pages / Netlify — your reference used Netlify).
- **Backend**: Supabase cloud free tier; document self-hosted Supabase for churches that outgrow or want air-gapped backup.
- **Keep-alive**: see [SUPABASE_KEEPALIVE.md](./SUPABASE_KEEPALIVE.md) (GitHub cron every ~3 days or external ping).

## OSS references worth studying

- [FFFames/worship-team-app](https://github.com/FFFames/worship-team-app) — two-line parsers, JSONB sections, presenter sync.
- [ParriauxMaxime/open-setlist](https://github.com/ParriauxMaxime/open-setlist) — pure local-first PWA patterns.
- [ajhermosilla/javya](https://github.com/ajhermosilla/javya) — self-hosted Postgres + roles if you leave BaaS later.

## Roadmap

1. **MVP** (this repo): library, song view, notation/key toggle, stage mode, local sample data.
2. **Auth + Supabase**: run migration, sync Dexie, CRUD songs.
3. **Setlists + live session**: Realtime `setlist_sessions`.
4. **Import/export JSON**, admin backup button.
5. **Self-host bundle**: `docker-compose.yml` + env docs.