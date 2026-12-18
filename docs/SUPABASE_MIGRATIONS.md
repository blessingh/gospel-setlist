# Supabase migrations & `db push`

## Why `db push` failed with `version)=(004) already exists`

The CLI records each migration by the **numeric prefix** in the filename (e.g. `004_…` → version `004`). This repo historically had **duplicate prefixes**:

| Version | Files |
|---------|--------|
| 004 | `004_fin_dash_shared_project.sql`, `004_gospel_setlist_schema.sql` |
| 005 | `005_gs_song_favorites.sql`, `005_sync_app_columns.sql` |
| 006 | `006_shared_setlist_rpc.sql`, `006_decouple_from_other_apps.sql` |

Production was built with SQL applied in the Dashboard / ad‑hoc runs, but **`supabase_migrations.schema_migrations` only lists `001`–`004`** (`fin_dash_shared_project`). A full `db push` therefore re-runs old files and stops at the second `004`.

**Do not retry `db push --yes` on production until history is repaired** (see below).

## Apply a single new migration safely

For **one-off** changes (e.g. keep-alive):

```bash
npx supabase db query --remote=gkjwgoxxkcuqbxfegrgq -f supabase/migrations/015_keepalive_heartbeat.sql
```

Or paste the file in **Dashboard → SQL Editor**.

## Repair migration history (optional, before using `db push` again)

1. **Renumber** local files so every prefix is unique (e.g. chain `005`…`016` with no duplicates).
2. On production, **`migration repair`** each version that is **already reflected in the live schema** (do not repair versions whose SQL was never run):

   ```bash
   npx supabase migration repair --remote=gkjwgoxxkcuqbxfegrgq --status applied VERSION
   ```

3. Run `npx supabase db push --remote=gkjwgoxxkcuqbxfegrgq` to apply only migrations not yet marked applied.

If unsure, prefer **SQL Editor / `db query -f`** for new changes instead of repairing history.

## Recent one-off migrations

| File | Purpose |
|------|---------|
| `015_keepalive_heartbeat.sql` | Free-plan keep-alive table |
| `016_church_admin_role.sql` | `church_admin` worship role; catalog delete = app `admin` only |