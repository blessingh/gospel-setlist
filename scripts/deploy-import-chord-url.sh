#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Optional: SUPABASE_ACCESS_TOKEN=... (Dashboard → Account → Access Tokens)
if [[ -f .env.supabase ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.supabase
  set +a
fi

PROJECT_REF="${SUPABASE_PROJECT_REF:-gkjwgoxxkcuqbxfegrgq}"
echo "Deploying import-chord-url to project ${PROJECT_REF}..."

if [[ -z "${SUPABASE_ACCESS_TOKEN:-}" ]]; then
  if ! npx supabase projects list --project-ref "${PROJECT_REF}" &>/dev/null; then
    echo ""
    echo "Supabase CLI is not logged in from this shell."
    echo "  • Run: npx supabase login   (macOS Keychain — use your Mac login password)"
    echo "  • Or create .env.supabase with: SUPABASE_ACCESS_TOKEN=your_token"
    echo "    https://supabase.com/dashboard/account/tokens"
    echo ""
    exit 1
  fi
fi

npx supabase functions deploy import-chord-url --project-ref "${PROJECT_REF}"
echo "Done. JWT verify is off via supabase/config.toml — confirm in Dashboard if needed."
echo "Test: Songs → Add song → Import URL (thegodsmusic.com or tamilchristiansongs.in)."