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
make test                        # unit & server tests (`bun test` in frontend/)
```

`make help` lists every target. Production setup: [docs/production.md](docs/production.md).

## IELTS owner CLIs

Run from `frontend/` with `bun run scripts/ielts/<name>.ts`: `list-exams`, `check-fidelity`, `publish-exam`, `scan-submissions`, `claim-submission`, `publish-review`, `reset-submission`. They need `SUPABASE_URL` (or `PUBLIC_SUPABASE_URL`) and `SUPABASE_SECRET_KEY` in `frontend/.env.local` (secret; never commit or deploy). Workflows live in the skills under `.agents/skills/`.

### Reviewing submitted IELTS attempts

Use the `ielts-submission-reviewer` skill (`.agents/skills/ielts-submission-reviewer/SKILL.md`) to grade pending `submitted` attempts and publish structured feedback.

1. **Prerequisites**: Ensure `SUPABASE_URL` (or `PUBLIC_SUPABASE_URL`) and `SUPABASE_SECRET_KEY` are set in `frontend/.env.local`.
2. **Run with your agent** (recommended): From this repo, ask the agent to process pending submissions, for example:
   - `"Review pending IELTS submissions"`
   - `"Grade pending IELTS Writing submissions"`
   The agent scans the queue (reclaiming any claims stuck in `reviewing` > 30 min), claims one submission at a time, loads the matching local rubric (`references/objective-grading.md` or `references/writing-rubric.md`), validates with `--dry-run`, and publishes to Supabase.
3. **Manual CLI commands** (from `frontend/`):
   ```bash
   mkdir -p scratch/ielts
   bun run scripts/ielts/scan-submissions.ts --stale-minutes 30 --reclaim-stale   # optional: --skill reading|writing|listening
   bun run scripts/ielts/claim-submission.ts <id> --out scratch/ielts/<id>.bundle.json
   # write scratch/ielts/<id>.review.json
   bun run scripts/ielts/publish-review.ts scratch/ielts/<id>.review.json --dry-run
   bun run scripts/ielts/publish-review.ts scratch/ielts/<id>.review.json
   ```
   If grading is aborted after claiming, release the row back to `submitted`:
   ```bash
   bun run scripts/ielts/reset-submission.ts <id>
   ```
