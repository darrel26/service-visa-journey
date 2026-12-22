# Database migrations — one lifecycle

Single entry point: `scripts/migrate.sh` (via `Makefile`). **All sensitive
values live in `.env` / `.env.local`** (gitignored; template: `.env.example`) —
never hard-coded in code, Makefile, or docs:

| Variable | Where from | Used for |
|---|---|---|
| `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` | Dashboard → Settings → API | app runtime |
| `SUPABASE_SERVICE_ROLE_KEY` | Dashboard → Settings → API | local reviewer/CLI scripts only |
| `SUPABASE_PROJECT_REF` | subdomain of `PUBLIC_SUPABASE_URL` | `supabase link` (remote) |
| `SUPABASE_ACCESS_TOKEN` | Dashboard → Account → Access Tokens | CLI auth (remote) |
| `SUPABASE_DB_PASSWORD` | set at project creation; Settings → Database | `supabase link` (remote) |
| `MIGRATE_TARGET` | `local` \| `remote` (default `local`) | selects target DB |

Refs: <https://supabase.com/docs/guides/deployment/database-migrations>

## Lifecycle

```bash
cp .env.example .env.local   # fill in; once only
brew install supabase/tap/supabase && supabase init   # once (creates supabase/config.toml)

make migrate-new NAME=add_foo        # -> supabase/migrations/<ts>_add_foo.sql; edit it
make migrate-up                      # local:  supabase migration up
make migrate-up TARGET=remote        # remote: supabase link (from .env) + db push --remote
make migrate-status                  # / TARGET=remote to list remote applied versions
make migrate-down CONFIRM=1          # revert latest migration (destructive)
make migrate-down TARGET=remote CONFIRM=1
make db-reset                        # local only: drop + re-apply all migrations + seed
```

Add `DRY_RUN=1` to print commands (secret values redacted) instead of running.

## Semantics

- **Up:** applies pending migrations in filename order. Remote pushes only
  unapplied versions (tracked in `supabase_migrations.schema_migrations`).
  Never edit remote schema in the Dashboard SQL editor — it desyncs history.
- **Down:** Supabase CLI has no `migration down`. Each migration pairs with
  `supabase/down/<same-name>.down.sql` (e.g. `0001_ielts_core.down.sql` drops
  IELTS tables/trigger in reverse order). Locally it runs via `supabase psql`;
  remotely it's wrapped in a new forward migration and pushed — history stays
  identical locally and remotely. `CONFIRM=1` is required either way.
- **New migration:** always via `migrate-new` (timestamp-prefixed), never
  hand-named. Exception: existing `0001_ielts_core.sql` — leave as-is if
  already applied remotely, else rename before first remote push.
- **Reset:** local only (`supabase db reset`); remote has no reset.

## Users

Migrations reference `auth.users` but don't create users. Create them via
Dashboard → Authentication → Users or `auth.signUp()`.

## Sync errors

```bash
make migrate-status TARGET=remote
# history wrong but schema right (or vice versa) — tracking table only, no SQL run:
supabase migration repair --status applied|reverted <version> --remote
supabase db pull --remote   # capture remote-only changes into a migration file
```
