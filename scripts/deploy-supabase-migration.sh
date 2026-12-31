#!/usr/bin/env bash
# Run one SQL migration file on the linked remote project (Management API).
# Uses curl — the Supabase CLI `db query` sometimes fails with "Transport error".
set -euo pipefail

SQL_FILE="${1:-}"
if [[ -z "${SQL_FILE}" ]]; then
  echo "Usage: $0 <path-to.sql>" >&2
  echo "Example: $0 supabase/migrations/021_setlist_section_update_rpc.sql" >&2
  exit 1
fi

# shellcheck disable=SC1091
source "$(dirname "$0")/supabase-cli-env.sh"
load_supabase_cli_env

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ABS="${ROOT}/${SQL_FILE}"
if [[ ! -f "${ABS}" ]]; then
  echo "File not found: ${SQL_FILE}" >&2
  exit 1
fi

echo "Applying ${SQL_FILE} to project ${SUPABASE_PROJECT_REF}…"

QUERY="$(cat "${ABS}")"
PAYLOAD="$(python3 -c 'import json,sys; print(json.dumps({"query": sys.stdin.read()}))' <<< "${QUERY}")"

RESP="$(curl -sS -w "\n%{http_code}" -X POST \
  "https://api.supabase.com/v1/projects/${SUPABASE_PROJECT_REF}/database/query" \
  -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" \
  -H "Content-Type: application/json" \
  -d "${PAYLOAD}")"

HTTP_CODE="$(echo "${RESP}" | tail -1)"
BODY="$(echo "${RESP}" | sed '$d')"

if [[ "${HTTP_CODE}" != "201" && "${HTTP_CODE}" != "200" ]]; then
  echo "Migration failed (HTTP ${HTTP_CODE}):" >&2
  echo "${BODY}" >&2
  exit 1
fi

echo "Done (HTTP ${HTTP_CODE})."
if [[ -n "${BODY}" && "${BODY}" != "[]" ]]; then
  echo "${BODY}"
fi