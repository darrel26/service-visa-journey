# Tasks

## 1. Supabase Setup, Schema & Deployment Config

- [x] 1.1 Install `@supabase/supabase-js` and `@supabase/ssr` via `bun add` and verify `package.json`, `bun.lock`, and `bun run check` succeed cleanly
- [x] 1.2 Create `supabase/migrations/0001_ielts_core.sql` defining `ielts_exams`, private `ielts_exam_keys` (RLS enabled, zero anon/authenticated policies), `ielts_submissions` (stage CHECK `draft`/`submitted`/`reviewing`/`reviewed`, RLS locking user edits to `draft`), and `ielts_reviews` (user SELECT own, service-role writes), and verify SQL syntax and policy definitions match `specs/supabase-auth/spec.md`
- [x] 1.3 Add `.env.example` (documenting `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and local-only `SUPABASE_SECRET_KEY`) and wire `PUBLIC_SUPABASE_URL` / `PUBLIC_SUPABASE_PUBLISHABLE_KEY` env passthrough into `deploy/compose.prod.yaml`, verifying no service-role key is referenced in Docker or compose files

## 2. Whole-App Supabase Authentication (`@supabase/ssr`)

- [x] 2.1 Add `src/app.d.ts` locals typings and `src/hooks.server.ts` creating the per-request Supabase SSR client with `safeGetSession()` (`getUser()` verification), gating all routes except `/healthz`, `/login`, `/auth/callback`, and static assets (redirecting pages to `/login?redirectTo=...` and returning `401` for unauthenticated `/api/*`), and verify `bun run check` passes
- [x] 2.2 Add `src/routes/login/+page.svelte`, `src/routes/login/+page.server.ts` (email/password sign-in form action with safe relative `redirectTo` validation), and `src/routes/auth/callback/+server.ts` + `src/routes/auth/logout/+server.ts`, verifying `/login` renders cleanly and rejects invalid credentials with a generic error
- [x] 2.3 Update `src/routes/+layout.server.ts` and `src/routes/+layout.svelte` to expose authenticated user metadata, add a Sign Out control in the navigation shell, and add the `/ielts` navigation entry; verify `bun run check` and `bun run build` succeed and `GET /healthz` returns `200 {"status":"ok"}` without auth cookies

## 3. Shared IELTS Domain Types, 2026–2027 Resource Data & Validators

- [x] 3.1 Create `src/lib/ielts/types.ts` and `src/lib/ielts/validation.ts` defining TypeScript types and runtime validators for `IeltsSkill`, `IeltsTrack`, `SubmissionStage` (`draft` | `submitted` | `reviewing` | `reviewed`), exam payloads (Reading, Writing, Listening), private answer keys, submission payloads, and structured review outputs, and verify validators reject malformed payloads via a Bun test script
- [x] 3.2 Create `src/lib/ielts/resources-2026.ts` containing verified 2026–2027 IELTS test delivery guidance (computer-delivered standard, Writing on Paper hybrid option, One Skill Retake mode-matching rule, UKVI SELT digital-only rule) and curated official links (`ielts.org`, Inspera simulators, British Council mock tests, Band Descriptors PDFs, Magoosh practice tests) filterable by track and skill, verifying all URLs and TypeScript checks pass

## 4. IELTS Practice Hub UI & Submission Lifecycle (`/ielts`)

- [x] 4.1 Create `src/routes/ielts/+page.server.ts` and `src/routes/ielts/+page.svelte` implementing the `/ielts` dashboard: Academic vs. General Training track toggle (auto-suggested from the active journey), 4 skill cards (**Reading**, **Writing**, **Listening** active with available exam counts; **Speaking** disabled with a **Coming soon** badge), 2026–2027 updates & resource hub, and recent attempts list with stage badges (`draft`, `submitted`, `reviewing`, `reviewed`); verify `bun run check` passes
- [x] 4.2 Create `src/routes/ielts/exam/[examId]/+page.server.ts` and `src/routes/ielts/exam/[examId]/+page.svelte` supporting timed exam workspaces for Reading (split-pane passages + questions), Writing (Task 1 & Task 2 editors with live word counters and 2026–2027 anti-template tips), and Listening (audio player for `audioUrl` with Web Speech API transcript fallback + question inputs), with Save Draft (`draft`) and confirmed Submit Solution (`submitted`) actions persisted to `ielts_submissions`; verify draft resume and post-submit read-only lock behavior
- [x] 4.3 Create `src/routes/ielts/submissions/[submissionId]/+page.server.ts` and `src/routes/ielts/submissions/[submissionId]/+page.svelte` showing submitted answers read-only with a pending-review banner for `submitted`/`reviewing` stages and rendering the full band score, criteria breakdown, strengths, prioritized improvements, and item-by-item comparison once stage is `reviewed`; verify `bun run check` and `bun run build` succeed

## 5. Local Agent Skills & Bun CLI Tooling

- [x] 5.1 Create `scripts/ielts/supabase-admin.ts` (loading `PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` from local env only) plus `scripts/ielts/list-exams.ts` and `scripts/ielts/publish-exam.ts` (checking `slug` and `topic_fingerprint` uniqueness, validating exam + key JSON, and inserting into `ielts_exams` and `ielts_exam_keys`), and verify CLI dry-run validation rejects duplicate or malformed exam files
- [x] 5.2 Create `scripts/ielts/scan-submissions.ts` (strictly querying `stage = 'submitted'`), `scripts/ielts/claim-submission.ts` (atomic conditional update `WHERE stage = 'submitted'` -> `'reviewing'`, exporting submission + exam + private key bundle), `scripts/ielts/publish-review.ts` (validating band scores in 0.5 increments, upserting `ielts_reviews`, updating `stage = 'reviewed'` and `reviewed_at`), and `scripts/ielts/reset-submission.ts` (reverting stuck `reviewing` -> `submitted`), and verify `--help` / validation behavior via `bun run`
- [x] 5.3 Author `.agents/skills/ielts-exam-builder/SKILL.md` (workflow for generating unique 2026–2027 Academic/General Reading, Writing, and Listening exams with uniqueness checks against `list-exams.ts` and publishing via `publish-exam.ts`) and `.agents/skills/ielts-submission-reviewer/SKILL.md` (workflow for scanning `submitted` rows, claiming, grading against official IELTS Band Descriptors + private answer key, and publishing via `publish-review.ts`), and verify both skill files follow repo skill conventions and reference valid script paths

## 6. End-to-End Verification

- [x] 6.1 Run `bun run check` and `bun run build`, and verify the compiled server starts cleanly, `GET /healthz` returns HTTP `200 {"status":"ok"}` unauthenticated, `GET /` and `GET /ielts` redirect unauthenticated requests to `/login`, and `GET /api/policy-check` returns HTTP `401` unauthenticated
