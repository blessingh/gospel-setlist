#!/usr/bin/env bash
set -euo pipefail
exec "$(dirname "$0")/deploy-supabase-function.sh" import-chord-url