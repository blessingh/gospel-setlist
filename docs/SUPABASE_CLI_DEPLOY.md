# Supabase CLI deploy (no Keychain)

All deploy scripts in this repo use a **personal access token** only. They **do not** run `supabase login` or touch macOS Keychain.

## One-time setup

Your existing **`.env`** with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` is only for the **browser app**. Deploy uses a **different** secret:

| Variable | Where it comes from | Used for |
|----------|---------------------|----------|
| `VITE_SUPABASE_ANON_KEY` | Project Settings → API (publishable / anon) | React app |
| `SUPABASE_ACCESS_TOKEN` | **Account → Access Tokens** (`sbp_…`) | `npm run deploy:*` |

1. Open [Account → Access Tokens](https://supabase.com/dashboard/account/tokens) and generate a token (`sbp_…`).
2. Add **one line** to your existing `.env` (or use `.env.supabase`):

```bash
SUPABASE_ACCESS_TOKEN=sbp_paste_your_token_here
```

Both `.env` and `.env.supabase` are gitignored.

## Deploy commands

Edge Functions deploy via the **Management API** (`curl`) — **no Docker** required.

| Command | What it deploys |
|---------|-----------------|
| `npm run deploy:import-chord-url` | `import-chord-url` (chord URL import) |
| `npm run deploy:import-youtube` | `import-youtube` (YouTube captions + description chord link) |
| `npm run deploy:supabase-fn -- admin-users` | Any edge function by name |
| `npm run deploy:setlist-section-rpc` | SQL migration 021 (Opening song / section RPC) |
| `npm run deploy:supabase-migration -- path/to/file.sql` | Any single migration file |

Examples:

```bash
npm run deploy:import-chord-url
npm run deploy:supabase-fn -- admin-users
```

## SQL / migrations on remote (no Docker)

Use the Supabase CLI against the linked project only — not local `supabase start`:

```bash
npm run deploy:setlist-section-rpc
# or: npm run deploy:supabase-migration -- supabase/migrations/019_setlist_item_medley.sql
```

`deploy:supabase-migration` uses the Management API via **curl** (same token as edge deploys). The Supabase CLI `db query` command may fail with `Transport error` on some machines even when the token is valid.

See [SUPABASE_MIGRATIONS.md](./SUPABASE_MIGRATIONS.md). Prefer `db query -f` for one-off SQL; avoid `db push` unless you intend to sync migration history.

## Without `.env.supabase` (CI / one-off)

```bash
SUPABASE_ACCESS_TOKEN='sbp_…' npm run deploy:import-chord-url
```

Optional project override:

```bash
SUPABASE_PROJECT_REF=gkjwgoxxkcuqbxfegrgq SUPABASE_ACCESS_TOKEN='sbp_…' npm run deploy:import-chord-url
```

## Do not use

- `npx supabase login` — triggers Keychain on macOS; not required when `SUPABASE_ACCESS_TOKEN` is set.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Script prints token instructions | Create `.env.supabase` from the example file. |
| `Invalid access token` | Generate a new token; no quotes/spaces in the file. |
| Wrong project | Set `SUPABASE_PROJECT_REF` in `.env.supabase`. |
| `FunctionsApiTransportError` from `supabase functions deploy` | Ignore — deploy scripts use **curl** to the Management API instead of the Go CLI upload. Re-run `npm run deploy:import-chord-url`. |
| `db query` transport errors | Retry; confirm `SUPABASE_ACCESS_TOKEN` and `--remote=YOUR_PROJECT_REF`. |

Dashboard fallback for edge functions: [SUPABASE_DASHBOARD_IMPORT_CHORD_URL.md](./SUPABASE_DASHBOARD_IMPORT_CHORD_URL.md).