#!/usr/bin/env bash
# Deploy Edge Functions via Supabase Management API (curl) — no Docker.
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

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FUNC_DIR="${ROOT}/supabase/functions/${FUNCTION_NAME}"
ENTRYPOINT="supabase/functions/${FUNCTION_NAME}/index.ts"

if [[ ! -f "${ROOT}/${ENTRYPOINT}" ]]; then
  echo "Missing ${ENTRYPOINT}" >&2
  exit 1
fi

verify_jwt="true"
if grep -A3 "\\[functions.${FUNCTION_NAME}\\]" "${ROOT}/supabase/config.toml" 2>/dev/null \
  | grep -q 'verify_jwt[[:space:]]*=[[:space:]]*false'; then
  verify_jwt="false"
fi

METADATA="$(
  VERIFY_JWT="${verify_jwt}" ENTRYPOINT="${ENTRYPOINT}" FUNCTION_NAME="${FUNCTION_NAME}" \
    python3 - <<'PY'
import json, os
print(json.dumps({
  "name": os.environ["FUNCTION_NAME"],
  "entrypoint_path": os.environ["ENTRYPOINT"],
  "verify_jwt": os.environ["VERIFY_JWT"] == "true",
}))
PY
)"

echo "Deploying ${FUNCTION_NAME} to project ${SUPABASE_PROJECT_REF} (Management API, no Docker)..."

CURL_ARGS=(
  -sS -w "\n%{http_code}"
  -X POST
  "https://api.supabase.com/v1/projects/${SUPABASE_PROJECT_REF}/functions/deploy?slug=${FUNCTION_NAME}"
  -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}"
  -F "metadata=${METADATA};type=application/json"
)

while IFS= read -r rel; do
  echo "  upload ${rel}"
  CURL_ARGS+=(-F "file=@${ROOT}/${rel};filename=${rel}")
done < <(cd "${FUNC_DIR}" && find . -name '*.ts' | sed 's|^\./||' | sort | while read -r f; do echo "supabase/functions/${FUNCTION_NAME}/${f}"; done)

RESP="$(curl "${CURL_ARGS[@]}")"
HTTP_CODE="$(echo "${RESP}" | tail -1)"
BODY="$(echo "${RESP}" | sed '$d')"

if [[ "${HTTP_CODE}" != "201" && "${HTTP_CODE}" != "200" ]]; then
  echo "Deploy failed (HTTP ${HTTP_CODE}):" >&2
  echo "${BODY}" >&2
  exit 1
fi

VERSION="$(echo "${BODY}" | python3 -c "import json,sys; print(json.load(sys.stdin).get('version','?'))" 2>/dev/null || echo "?")"
echo "Deployed ${FUNCTION_NAME} (version ${VERSION})."
echo "Dashboard: https://supabase.com/dashboard/project/${SUPABASE_PROJECT_REF}/functions"