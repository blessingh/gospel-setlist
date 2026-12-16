#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
PROJECT_REF="${SUPABASE_PROJECT_REF:-gkjwgoxxkcuqbxfegrgq}"
echo "Deploying import-chord-url to project ${PROJECT_REF}..."
npx supabase functions deploy import-chord-url --project-ref "${PROJECT_REF}"
echo "Done. Test Import URL in the song editor."