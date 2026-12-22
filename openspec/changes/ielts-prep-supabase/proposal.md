# Proposal

## Why

Every visa and scholarship journey in `service-visa-journey` (Australia WHV 462, LPDP, Australia Student 500, Chevening UK) depends on meeting an IELTS band score requirement, yet applicants currently have to jump to external paid platforms to practice and track readiness. Adding a dedicated IELTS learning and practice hub—backed by Supabase Auth and PostgreSQL—lets authenticated users take timed Academic or General Training exams (Writing, Reading, Listening) directly in the app while enabling an asynchronous, zero-API-cost local agent workflow to generate unique 2026–2027-aligned exams and evaluate submitted attempts.

## What Changes

- **BREAKING**: Gate all application routes behind Supabase Auth (`@supabase/ssr`) with a `/login` page and sign-out control, keeping `/healthz` and auth callback routes unauthenticated so Docker healthchecks and live smoke checks continue to pass.
- Add Supabase PostgreSQL schema and Row Level Security (RLS) policies for `ielts_exams`, private `ielts_exam_keys` (service-role only), `ielts_submissions` (with explicit lifecycle stage flags: `draft`, `submitted`, `reviewing`, `reviewed`), and `ielts_reviews`.
- Add dedicated `/ielts` pages accessible from the main navigation shell:
  - Track selector (**Academic** vs. **General Training**), auto-suggested from the active visa/scholarship journey.
  - 4-skill dashboard (**Reading**, **Writing**, **Listening** active; **Speaking** explicitly marked **Coming soon**).
  - Curated **2026–2027 IELTS Exam Updates & Official Resource Hub** (computer-delivered standard, Writing on Paper hybrid option, One Skill Retake mode rules, official `ielts.org` / British Council / Inspera / Magoosh links).
  - Timed exam-taking workspaces for Reading, Writing, and Listening that save drafts and submit solutions to Supabase with stage `submitted`.
  - Attempt history & review detail view displaying submission stage badges (`draft`, `submitted`, `reviewing`, `reviewed`), band scores, 4-criteria / question-by-question breakdowns, and actionable improvement feedback once reviewed.
- Add two repo-local agent skills + accompanying Bun CLI scripts for the local PC workflow:
  1. `ielts-exam-builder`: Generates unique, non-repeating Academic or General Training exams (Writing, Reading, or Listening) aligned with 2026–2027 IELTS formats and publishes the exam payload to `ielts_exams` and private answer keys/rubrics to `ielts_exam_keys`.
  2. `ielts-submission-reviewer`: Scans Supabase strictly for submissions in stage `submitted`, claims them (`reviewing`), evaluates them with agent assistance against the private answer key and official IELTS Band Descriptors, writes structured scores + improvement guidance to `ielts_reviews`, and transitions the submission stage to `reviewed`.
- Wire Supabase public environment variables into `.env.example` and production deployment config (`deploy/compose.prod.yaml`).

## Capabilities

### New Capabilities
- `supabase-auth`: Whole-app Supabase authentication (`@supabase/ssr`), server-side session verification, `/login` and `/auth/callback` flows, sign-out control, and public route exemptions (`/healthz`).
- `ielts-practice-hub`: Authenticated `/ielts` dashboard and skill workspaces (Academic & General Training; Reading, Writing, Listening active; Speaking marked Coming soon), 2026–2027 official resource hub, Supabase-backed submission lifecycle (`draft`, `submitted`, `reviewing`, `reviewed`), and review/score viewer.
- `ielts-agent-tooling`: Repo-local agent skills and Bun CLI scripts for generating unique IELTS exams into Supabase (`ielts_exams` / `ielts_exam_keys`) and scanning/evaluating `submitted` user attempts into `ielts_reviews` with stage transitions.

### Modified Capabilities
<!-- No existing spec requirements change; existing production-deployment /healthz readiness is preserved by exempting /healthz from auth redirects. -->

## Impact

- **Dependencies**: Adds `@supabase/supabase-js` and `@supabase/ssr` to `package.json`.
- **App Code**: Adds `src/hooks.server.ts`, `src/app.d.ts`, `src/lib/supabase/`, `src/routes/login/`, `src/routes/auth/`, `src/routes/ielts/**`, and updates `src/routes/+layout.svelte` and `src/routes/+layout.server.ts` for auth state and IELTS navigation.
- **Database & Infra**: Adds Supabase SQL migrations (`supabase/migrations/`), `.env.example`, and env var passthrough in `deploy/compose.prod.yaml` (keeping existing 128m/read-only container hardening and `/healthz` intact).
- **Local Agent Tooling**: Adds `.agents/skills/ielts-exam-builder/SKILL.md`, `.agents/skills/ielts-submission-reviewer/SKILL.md`, and `scripts/ielts/` Bun CLI utilities (using `SUPABASE_SERVICE_ROLE_KEY` locally only—never shipped to the web container).
