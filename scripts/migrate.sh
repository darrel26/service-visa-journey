#!/usr/bin/env bash
# Single database-migration lifecycle for this repo. All sensitive values come
# from .env / .env.local (see .env.example) — never hard-code them here.
#
#   scripts/migrate.sh new <name>     create supabase/migrations/<ts>_<name>.sql
#   scripts/migrate.sh up             apply pending migrations
#   scripts/migrate.sh down           revert latest migration (CONFIRM=1 required)
#   scripts/migrate.sh status         list local vs applied versions
#   scripts/migrate.sh reset          local only: drop + re-apply all migrations
#
# Target is selected with MIGRATE_TARGET=local|remote (default: local).
#   local  -> local Supabase stack (`supabase migration up`)
#   remote -> linked project   (`supabase db push --remote`)
# Down has no native Supabase CLI form: local runs supabase/down/<file>.down.sql
# via psql; remote wraps that SQL in a new forward migration and pushes it.
# DRY_RUN=1 prints the commands (values redacted) instead of running them.
set -euo pipefail
cd "$(dirname "$0")/.."

# --- load .env, then .env.local; explicit environment always wins ------------
PRESET=" $(compgen -e | tr '\n' ' ') "
for f in .env .env.local; do
  [ -f "$f" ] || continue
  while IFS='=' read -r k v; do
    case "$k" in ''|'#'*) continue;; esac
    k="${k#"${k%%[![:space:]]*}"}"; k="${k%"${k##*[![:space:]]}"}"
    [ -n "$k" ] || continue
    case "$PRESET" in *" $k "*) continue;; esac
    export "$k=$v"
  done < "$f"
done

TARGET="${MIGRATE_TARGET:-local}"
case "$TARGET" in local|remote) ;; *) echo "MIGRATE_TARGET must be local|remote (got: $TARGET)" >&2; exit 1;; esac
CMD="${1:-}"; shift || true

run() { # run a command, or print it (redacted) under DRY_RUN=1
  if [ "${DRY_RUN:-0}" = "1" ]; then
    printf '[dry-run] %s\n' "$*"
  else
    "$@"
  fi
}

require_vars() { # require_vars VAR... — names only in errors, never values
  local missing=()
  for v in "$@"; do [ -n "${!v:-}" ] || missing+=("$v"); done
  if [ "${#missing[@]}" -gt 0 ]; then
    echo "Missing required .env variable(s): ${missing[*]} — see .env.example" >&2; exit 1
  fi
}

link_remote() { # authenticate + link using .env credentials only
  require_vars SUPABASE_PROJECT_REF SUPABASE_ACCESS_TOKEN SUPABASE_DB_PASSWORD
  run env SUPABASE_ACCESS_TOKEN=*** supabase link --project-ref "$SUPABASE_PROJECT_REF"
}

latest_migration() { ls supabase/migrations/*.sql 2>/dev/null | sort | tail -1; }

down_file_for() { # down_file_for <migration.sql> -> supabase/down/<base>.down.sql
  local base; base="$(basename "$1" .sql)"
  echo "supabase/down/${base}.down.sql"
}

if [ "$CMD" = down ] && [ "${CONFIRM:-}" != "1" ]; then
  echo "down is destructive: re-run with CONFIRM=1" >&2; exit 1
fi
if [ "${DRY_RUN:-0}" != "1" ]; then
  command -v supabase >/dev/null || { echo "supabase CLI not found: brew install supabase/tap/supabase" >&2; exit 1; }
fi

case "$CMD" in
  new)
    [ -n "${1:-}" ] || { echo "usage: $0 new <name>" >&2; exit 1; }
    run supabase migration new "$1" ;;
  up)
    if [ "$TARGET" = remote ]; then link_remote; run supabase db push --remote
    else run supabase migration up; fi ;;
  status)
    if [ "$TARGET" = remote ]; then link_remote; run supabase migration list --remote
    else run supabase migration list; fi ;;
  reset)
    [ "$TARGET" = local ] || { echo "reset is local-only (drop + re-apply); use 'down' for remote" >&2; exit 1; }
    run supabase db reset ;;
  down)
    [ "${CONFIRM:-}" = "1" ] || { echo "down is destructive: re-run with CONFIRM=1" >&2; exit 1; }
    latest="$(latest_migration)"; [ -n "$latest" ] || { echo "no migrations found" >&2; exit 1; }
    down_sql="$(down_file_for "$latest")"
    [ -f "$down_sql" ] || { echo "no down file for $latest (expected $down_sql)" >&2; exit 1; }
    if [ "$TARGET" = remote ]; then
      # Forward-migration pattern: wrap down SQL in a new versioned migration, then push.
      run supabase migration new "down_$(basename "$latest" .sql)"
      newest="$( [ "${DRY_RUN:-0}" = "1" ] && echo "supabase/migrations/<ts>_down_$(basename "$latest" .sql).sql" || "$(latest_migration)")"
      if [ "${DRY_RUN:-0}" != "1" ]; then cat "$down_sql" > "$newest"; fi
      link_remote; run supabase db push --remote
    else
      run supabase psql -f "$down_sql"
    fi ;;
  *)
    echo "usage: $0 {new <name>|up|down|status|reset}  (MIGRATE_TARGET=local|remote)" >&2; exit 1 ;;
esac
