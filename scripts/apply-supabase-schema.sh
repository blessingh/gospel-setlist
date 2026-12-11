#!/usr/bin/env bash
# Gospel Setlist — apply Supabase schema (standalone project).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo ""
echo "Use a dedicated Supabase project for Gospel Setlist (not shared with other apps)."
echo ""
echo "1. Create a project at https://supabase.com/dashboard"
echo "2. Copy .env.example → .env and set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY"
echo "3. SQL Editor — run in order:"
echo "   $ROOT/supabase/migrations/004_gospel_setlist_schema.sql"
echo "   $ROOT/supabase/migrations/005_sync_app_columns.sql"
echo ""
echo "If you previously used the deprecated fin-dash-shared migration, also run:"
echo "   $ROOT/supabase/migrations/006_decouple_from_other_apps.sql"
echo "   …then move .env to the new dedicated project URL when ready."
echo ""
echo "Restart: npm run dev"