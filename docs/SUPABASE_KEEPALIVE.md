# Supabase keep-alive (Free plan)

Free projects **pause after ~7 days of low database activity**. A few **real SQL reads** per week usually prevents that ([Supabase docs](https://supabase.com/docs/guides/platform/free-project-pausing)).

Pinging only `/auth/v1/health` or your **Cloudflare-hosted static app** does **not** count—you need a **Data API** request that hits Postgres (e.g. `GET /rest/v1/...`).

## Option A — GitHub Actions (this repo)

1. Apply migration **`015_keepalive_heartbeat.sql`** to production (**not** full `db push` — see [SUPABASE_MIGRATIONS.md](./SUPABASE_MIGRATIONS.md)):

   ```bash
   npx supabase db query --remote=YOUR_PROJECT_REF -f supabase/migrations/015_keepalive_heartbeat.sql
   ```

   Or paste that file in Dashboard → SQL Editor.
2. Push this repo to GitHub (Actions must be enabled).
3. **Settings → Secrets and variables → Actions → New repository secret**
   - `SUPABASE_URL` — e.g. `https://gkjwgoxxkcuqbxfegrgq.supabase.co`
   - `SUPABASE_ANON_KEY` — same value as `VITE_SUPABASE_ANON_KEY` (already public in the browser bundle).
4. **Actions → Supabase keep-alive → Run workflow** once to verify green.
5. Scheduled runs: **06:00 UTC every 3rd calendar day** (days 1, 4, 7, …).

To run **daily** instead, edit `.github/workflows/supabase-keepalive.yml` and use `cron: '0 6 * * *'`.

## Option B — External cron (no GitHub)

Use [cron-job.org](https://cron-job.org) or similar every **2–3 days**:

```http
GET https://YOUR_REF.supabase.co/rest/v1/gs_keepalive_heartbeat?select=id&limit=1
apikey: YOUR_ANON_KEY
Authorization: Bearer YOUR_ANON_KEY
```

Expect body `[{"id":1}]`.

## Option C — Paid plan

**Pro** projects are **never** auto-paused for inactivity.

## If you still get a pause warning

- Open the project in the **Supabase Dashboard** (counts as activity).
- Confirm Postgres logs show `SELECT` on `gs_keepalive_heartbeat` or normal app traffic.
- Real Sunday usage from the team also counts.