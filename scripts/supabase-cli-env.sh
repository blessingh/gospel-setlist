# shellcheck shell=bash
# Supabase CLI auth via personal access token only — no `supabase login` / Keychain.

_repo_root() {
  cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd
}

_read_env_var_from_file() {
  local file="$1"
  local name="$2"
  local line val
  [[ -f "$file" ]] || return 1
  line="$(grep -E "^${name}=" "$file" 2>/dev/null | tail -1)" || return 1
  val="${line#${name}=}"
  val="${val%$'\r'}"
  val="${val#\"}"
  val="${val%\"}"
  val="${val#\'}"
  val="${val%\'}"
  if [[ -n "$val" ]]; then
    printf '%s' "$val"
    return 0
  fi
  return 1
}

_supabase_token_help() {
  cat >&2 <<'EOF'

Deploy needs a personal access token — not the app anon/publishable key.

  .env already has VITE_SUPABASE_ANON_KEY  →  for the React app (browser)
  CLI needs SUPABASE_ACCESS_TOKEN (sbp_…)  →  Account → Access Tokens

  1. Open https://supabase.com/dashboard/account/tokens
  2. Generate new token (name e.g. gospel-setlist-deploy)
  3. Add one line to .env OR .env.supabase:

       SUPABASE_ACCESS_TOKEN=sbp_paste_here

  4. Run: npm run deploy:import-chord-url

Do not put the anon key in SUPABASE_ACCESS_TOKEN.

EOF
}

_validate_supabase_access_token() {
  local token="$1"
  if [[ "$token" == sb_publishable_* ]]; then
    cat >&2 <<'EOF'

SUPABASE_ACCESS_TOKEN looks like a publishable/anon key (sb_publishable_…).

Use a personal access token from Account → Access Tokens (starts with sbp_).

EOF
    return 1
  fi
  if [[ "$token" == eyJ* ]]; then
    cat >&2 <<'EOF'

SUPABASE_ACCESS_TOKEN looks like a JWT anon/service key (eyJ…).

Use a personal access token from Account → Access Tokens (starts with sbp_).

EOF
    return 1
  fi
  if [[ "$token" == sbp_* ]]; then
    return 0
  fi
  cat >&2 <<'EOF'

SUPABASE_ACCESS_TOKEN should be a personal access token (usually starts with sbp_).

EOF
  return 1
}

load_supabase_cli_env() {
  local root token_from_env
  root="$(_repo_root)"

  if [[ -f "${root}/.env.supabase" ]]; then
    set -a
    # shellcheck disable=SC1091
    source "${root}/.env.supabase"
    set +a
  fi

  if [[ -z "${SUPABASE_ACCESS_TOKEN:-}" ]]; then
    token_from_env="$(_read_env_var_from_file "${root}/.env" SUPABASE_ACCESS_TOKEN)" || true
    if [[ -n "$token_from_env" ]]; then
      export SUPABASE_ACCESS_TOKEN="$token_from_env"
    fi
  fi

  export SUPABASE_PROJECT_REF="${SUPABASE_PROJECT_REF:-gkjwgoxxkcuqbxfegrgq}"

  if [[ -z "${SUPABASE_PROJECT_REF:-}" ]]; then
    token_from_env="$(_read_env_var_from_file "${root}/.env" SUPABASE_PROJECT_REF)" || true
    if [[ -n "$token_from_env" ]]; then
      export SUPABASE_PROJECT_REF="$token_from_env"
    fi
  fi

  if [[ -z "${SUPABASE_ACCESS_TOKEN:-}" ]]; then
    _supabase_token_help
    return 1
  fi

  if ! _validate_supabase_access_token "${SUPABASE_ACCESS_TOKEN}"; then
    return 1
  fi

  export SUPABASE_ACCESS_TOKEN
  return 0
}