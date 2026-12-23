# service-visa-journey

Visa journey planner and IELTS practice. Frontend-only service: SvelteKit (Svelte 5, Tailwind 4) on Bun, with Supabase (Postgres, Auth) accessed directly from the frontend.

```text
service-visa-journey/
├── frontend/     # SvelteKit app + Dockerfile (+ scripts/ielts local admin CLIs)
├── deploy/       # compose.prod.yaml (managed)
├── docs/         # production.md
├── openspec/     # specs/ (current behaviour) and changes/ (proposals in flight)
├── .github/      # ci.yml, deploy.yml (managed), dependabot.yml (managed)
├── .githooks/    # pre-commit
├── Makefile      # managed contract targets; per-repo settings in service.mk
└── service.mk
```

Product docs: [PRODUCT.md](PRODUCT.md) (users, purpose), [PRD.md](PRD.md) (requirements, architecture, IELTS module in 4.1), [DESIGN.md](DESIGN.md) (design system), [INSTRUCTIONS.md](INSTRUCTIONS.md) (462 rules the app encodes). Agent rules: [AGENTS.md](AGENTS.md).

The repo follows [`../service-template`](../service-template). Database migrations live in [`../supabase-db/service-visa-journey`](../supabase-db), not in this repo.

## Quick start

```bash
make setup                       # git hooks, frontend/.env.local from .env.example, bun install
$EDITOR frontend/.env.local      # PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, ...
make migrate-up                  # apply migrations to a local Supabase (supabase start), TARGET=remote for the cloud project
make dev                         # http://localhost:3000
make verify                      # deploy-check + lint + test + build
(cd frontend && bun test)        # unit tests for src/lib/ielts (not part of make test or CI yet)
```

`make help` lists every target. Production setup: [docs/production.md](docs/production.md).

## IELTS owner CLIs

Run from `frontend/` with `bun run scripts/ielts/<name>.ts`: `list-exams`, `check-fidelity`, `publish-exam`, `scan-submissions`, `claim-submission`, `publish-review`, `reset-submission`. They need `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `frontend/.env.local` (secret; never commit or deploy). Workflows live in the skills under `.agents/skills/`.
