# Design

## Context

See [proposal.md](./proposal.md) for motivation and capability boundaries.

Currently, `service-visa-journey` is a SvelteKit 2 / Svelte 5 application compiled with `@sveltejs/adapter-node` and deployed as a hardened, read-only, 128 MB distroless Bun container ([Dockerfile](../../../Dockerfile), [compose.prod.yaml](../../../deploy/compose.prod.yaml)). All existing visa/scholarship journey data lives in browser `localStorage` (`journeys_workspace_v2`), there is no authentication layer, and `/healthz` is polled by both Docker `HEALTHCHECK` and the CI/CD live HTTPS smoke check.

Adding whole-app Supabase Auth and a Supabase-backed IELTS exam + local-agent review loop introduces server-side session handling, a relational schema with strict RLS, and a local CLI/skill boundary using `SUPABASE_SERVICE_ROLE_KEY`.

## Goals / Non-Goals

**Goals:**
- Enforce whole-app authentication via `@supabase/ssr` while keeping `/healthz`, `/login`, and `/auth/callback` publicly reachable.
- Persist IELTS exams, private answer keys, user submissions with explicit lifecycle stage flags (`draft` -> `submitted` -> `reviewing` -> `reviewed`), and structured reviews in Supabase PostgreSQL with strict RLS.
- Keep `SUPABASE_SERVICE_ROLE_KEY` strictly on the local workstation for agent scripts—never bundled or injected into the production web container.
- Support both Academic and General Training tracks across Reading, Writing, and Listening (with Speaking rendered as `Coming soon`), grounded in 2026–2027 IELTS delivery rules.
- Make Listening exams usable immediately after generation (with optional audio URLs in Supabase Storage and a built-in browser Web Speech fallback).

**Non-Goals:**
- Migrating existing `journeys_workspace_v2` visa/scholarship `localStorage` state into Supabase tables (deferred to a separate change).
- Running any LLM/AI grading API inside the production SvelteKit server.
- Implementing live Speaking recording/scoring (explicitly marked `Coming soon` on `/ielts`).
- Public self-service user registration (invite-only via Supabase Auth dashboard).

## Decisions

### 1. Server-Side Auth Guard with `@supabase/ssr`
- **Choice**: Add `src/hooks.server.ts` using `createServerClient` from `@supabase/ssr` and a `safeGetSession()` helper that validates JWT authenticity via `supabase.auth.getUser()` before trusting session data. Gate all routes except `/healthz`, `/login`, `/auth/callback`, and static assets; redirect unauthenticated page requests to `/login?redirectTo=<safePath>` and return HTTP `401` on `/api/*`.
- **Rationale**: `getSession()` alone reads cookies without verifying them with Supabase Auth; `getUser()` guarantees server-verified identity. Exempting `/healthz` preserves the `production-deployment` spec requirement.
- **Alternative considered**: Client-side route guards only. Rejected because SSR page loads and `/api/*` endpoints would remain exposed to unauthenticated callers.

### 2. Normalized Supabase Schema with Explicit Stage Machine & Private Key Table
- **Choice**: Four tables in `supabase/migrations/0001_ielts_core.sql`:
  - `ielts_exams` (`id`, `slug` UNIQUE, `topic_fingerprint` UNIQUE, `title`, `skill` CHECK `('reading','writing','listening')`, `track` CHECK `('academic','general','shared')`, `exam_year_tag` DEFAULT `'2026-2027'`, `duration_minutes`, `payload` JSONB, `is_published`, `created_at`). RLS: `authenticated` users can `SELECT` where `is_published = true`.
  - `ielts_exam_keys` (`exam_id` PK FK -> `ielts_exams`, `answer_key` JSONB, `rubric_notes` JSONB, `created_at`). RLS enabled with **zero** policies for `anon`/`authenticated`—accessible exclusively by `service_role` from local scripts.
  - `ielts_submissions` (`id`, `user_id` FK -> `auth.users`, `exam_id` FK -> `ielts_exams`, `skill`, `track`, `stage` CHECK `('draft','submitted','reviewing','reviewed')`, `answers` JSONB, `word_counts` JSONB, `elapsed_seconds`, `started_at`, `submitted_at`, `reviewed_at`, `updated_at`). RLS: users can `SELECT` own rows, `INSERT` own rows with `stage IN ('draft','submitted')`, and `UPDATE` own rows **only when existing `stage = 'draft'`** (with `WITH CHECK (stage IN ('draft','submitted'))`).
  - `ielts_reviews` (`id`, `submission_id` UNIQUE FK -> `ielts_submissions`, `user_id`, `overall_band` NUMERIC(2,1), `raw_score`, `max_score`, `criteria_scores` JSONB, `item_feedback` JSONB, `strengths` JSONB, `improvements` JSONB, `summary`, `reviewer_meta` JSONB, `created_at`). RLS: users can `SELECT` own reviews only; inserts/updates restricted to `service_role`.
- **Stage Machine**:
  ```
  [draft] --(user submits)--> [submitted] --(agent claims)--> [reviewing] --(agent publishes)--> [reviewed]
                                  ^                                |
                                  +-------(CLI reset on error)-----+
  ```
- **Rationale**: Separating `ielts_exam_keys` prevents DevTools answer-key leakage. Locking user `UPDATE`s to `stage = 'draft'` prevents post-submission tampering. The `submitted` -> `reviewing` conditional claim (`WHERE stage = 'submitted'`) guarantees the local agent scans only submitted work and never double-reviews a row.
- **Alternative considered**: Storing answer keys in a hidden column on `ielts_exams` and filtering in SvelteKit. Rejected because any Supabase client query or accidental `select('*')` could leak answers.

### 3. Listening Audio Delivery (Hybrid Audio URL + Browser TTS Fallback)
- **Choice**: Each Listening exam `payload` contains 4 structured parts with `audioUrl?: string` (pointing to a Supabase Storage object or public audio URL) plus `scriptSegments` (speaker + text). When `audioUrl` is present, the UI renders an HTML5 `<audio>` player with exam-style controls; when absent, the UI offers a built-in Web Speech API (`window.speechSynthesis`) multi-speaker playback mode so newly generated Listening exams are immediately playable without requiring external TTS paid APIs.
- **Rationale**: Keeps the exam-generation loop fast and zero-cost while leaving a clean upgrade path to pre-generated MP3s uploaded to Supabase Storage.

### 4. Repo-Local Agent Skills + Deterministic Bun CLI Scripts
- **Choice**: Split responsibilities cleanly between **agent reasoning** (SKILL.md) and **deterministic DB I/O + validation** (Bun scripts in `scripts/ielts/`):
  - `.agents/skills/ielts-exam-builder/SKILL.md` guides the agent to inspect existing exam fingerprints via `bun run scripts/ielts/list-exams.ts`, author a fresh, unique 2026–2027-aligned exam JSON (no recycled passages/prompts), and publish it via `bun run scripts/ielts/publish-exam.ts <file.json>` (which validates schema + uniqueness and inserts into `ielts_exams` and `ielts_exam_keys`).
  - `.agents/skills/ielts-submission-reviewer/SKILL.md` guides the agent to run `bun run scripts/ielts/scan-submissions.ts` (strictly filtering `stage = 'submitted'`), claim an attempt via `bun run scripts/ielts/claim-submission.ts <submissionId>` (atomically setting `stage = 'reviewing'` and dumping the submission + exam + private key bundle), evaluate using official IELTS Band Descriptors & answer key, and publish the validated review JSON via `bun run scripts/ielts/publish-review.ts <review.json>` (inserting into `ielts_reviews` and updating `stage = 'reviewed'`). A `reset-submission.ts` helper reverts stuck `reviewing` rows back to `submitted`.
- **Rationale**: Separating deterministic Bun scripts from the agent skills guarantees strict schema validation, atomic stage transitions, and repeatable workflows regardless of which coding agent runs locally.

### 5. Production Deployment & Container Budget
- **Choice**: Pass `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` via environment variables in `deploy/compose.prod.yaml` (using SvelteKit's `$env/dynamic/public` so the Docker image remains environment-agnostic and builds without needing secret build args). Never pass `SUPABASE_SERVICE_ROLE_KEY` to the container.
- **Rationale**: Preserves immutable SHA-tagged GHCR images and stays well within the `128m` RAM / `0.25` CPU container limits.

## Risks / Trade-offs

- **Auth breaks unauthenticated previews** -> Mitigation: Clearly document invite-only user creation in Supabase Dashboard and provide a clean `/login` experience with helpful setup hints when Supabase env vars are missing in local dev.
- **Stuck `reviewing` state if local agent crashes mid-review** -> Mitigation: Include `scripts/ielts/reset-submission.ts` to safely transition a `reviewing` row back to `submitted` and record `claimed_at` metadata.
- **Web Speech API voice quality varies across browsers for Listening** -> Mitigation: Support optional `audioUrl` per part so higher-quality pre-recorded or locally generated MP3s can be uploaded to Supabase Storage whenever desired.
- **Memory footprint with `@supabase/supabase-js` in 128 MB container** -> Mitigation: Keep Supabase clients lightweight and stateless per request in `hooks.server.ts`, with no in-memory caching of large payloads.

## Migration Plan

1. Create a Supabase project (or use an existing one), disable public signups in Auth settings, and invite the initial user accounts.
2. Run `supabase/migrations/0001_ielts_core.sql` in the Supabase SQL Editor (or via `supabase db push`).
3. Configure `.env` locally (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`) and `.env.local` (`SUPABASE_SERVICE_ROLE_KEY`) for local CLI scripts.
4. Seed initial unique exams (1 Academic + 1 General Training per active skill) using `scripts/ielts/publish-exam.ts`.
5. Add `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` to the VPS `/opt/service-visa-journey/.env` file before deploying the updated image.
6. **Rollback**: Redeploy previous GHCR SHA tag; database tables remain non-destructive and isolated from existing `localStorage` journeys.
