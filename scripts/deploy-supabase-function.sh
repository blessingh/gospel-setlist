#!/usr/bin/env bash
set -euo pipefail

FUNCTION_NAME="${1:-}"
if [[ -z "${FUNCTION_NAME}" ]]; then
  echo "Usage: $0 <edge-function-name>" >&2
  echo "Example: $0 import-chord-url" >&2
  exit 1
fi

# shellcheck disable=SC1091
source "$(dirname "$0")/supabase-cli-env.sh"
load_supabase_cli_env

echo "Deploying ${FUNCTION_NAME} to project ${SUPABASE_PROJECT_REF}..."
npx supabase functions deploy "${FUNCTION_NAME}" \
  --project-ref "${SUPABASE_PROJECT_REF}" \
  --yes
echo "Done. Confirm JWT/settings in Dashboard if needed."