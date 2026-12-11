# Gospel Setlist (`test-setlist`)

Open-source chord charts and setlists for worship teams — **Tamil and English**, Nashville numbers or letter chords, offline-friendly PWA, and Supabase-ready multi-tenant sync.

## Status

| Milestone | State |
|-----------|--------|
| Colorful home + song library | ✅ |
| Setlists (upcoming, past, favorites, mine, shared) | ✅ Sample data |
| Share setlist link (clipboard) | ✅ |
| Login / account (Supabase + demo mode) | ✅ UI wired |
| Numbers / Letters + your key | ✅ |
| Stage / Perform mode | ✅ |
| Supabase sync for songs/setlists | ✅ Dedicated project + `gs_*` tables |
| Live setlist follow | 🔜 Schema ready |

## Quick start

```bash
cd test-setlist
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Supabase (isolated from other apps)

Use a **separate Supabase project** so Gospel Setlist never shares auth, schema, or env with fin-dash or anything else.

1. Copy `.env.example` → `.env` with **this project’s** URL and anon key.
2. Run migrations in SQL Editor (see `./scripts/apply-supabase-schema.sh`):
   - `004_gospel_setlist_schema.sql` — all `gs_*` tables + `gs_user_settings`
   - `005_sync_app_columns.sql`
3. Enable **Email** auth in the dashboard. Sign up / sign in with worship-team accounts only.

**Empty tables in SQL Editor?** Migrations only create schema. Demo data is **not** inserted by SQL — either open the app once as an **admin** (auto-seed), or run:

```bash
SEED_EMAIL=you@example.com SEED_PASSWORD='your-password' npm run seed:db
```

(Make the user admin first: `update gs_user_settings set worship_role = 'admin' where user_id = '<uuid from Authentication > Users>';`)

### Admin user management

Deploy the Edge Function once (uses service role on the server; never expose it in the app):

```bash
npx supabase login
npx supabase functions deploy admin-users --project-ref gkjwgoxxkcuqbxfegrgq
```

Admins then get **Users** in the nav (`/admin/users`): create accounts with a temporary password, change roles, remove users.

| Storage | Purpose |
|---------|---------|
| `gs_*` | Songs, setlists, org membership, share links |
| `gs_user_settings` | Theme, notation, transpose key, worship role |
| Dexie | Short-lived read cache only |
| `sessionStorage` | Theme flash + offline demo session |

**Previously linked to fin-dash’s project?** Run `006_decouple_from_other_apps.sql`, then create a new Supabase project and point `.env` at it so the two apps don’t share users or data.

## Architecture

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for stack comparison, scaling notes (1k+ songs / 100s of users), and OSS references.

**Recommended stack (unchanged from your proposal, with schema upgrades):**

- React + Vite + TypeScript + Tailwind
- ChordSheetJS (ChordPro canonical storage)
- Supabase (Postgres + Auth + Realtime)
- Dexie (offline mirror)
- Cloudflare Pages (hosting)
- vite-plugin-pwa

## Host for free (public URL)

Static build + free Supabase backend. Step-by-step:

**[docs/DEPLOY.md](./docs/DEPLOY.md)** — Cloudflare Pages (recommended), Vercel, Netlify, custom domain, Auth URL setup.

Quick:

```bash
npm run build   # needs VITE_SUPABASE_* in .env or CI env
```

Upload `dist/` to Cloudflare Pages or connect Git with build command `npm run build`, output `dist`.

## Scripts

- `npm run dev` — local dev server
- `npm run build` — production build
- `npm run preview` — preview PWA build

## License

MIT — see [LICENSE](./LICENSE).