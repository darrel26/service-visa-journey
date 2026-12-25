# Proposal

## Why

The IELTS Practice Hub currently displays already-submitted and in-review exams alongside unstarted exams with a `Start exam` action, and neither the server nor the database prevents duplicate active submissions for the same exam. A full-repository security, backend/functional, and `/impeccable adapt` UI/UX audit across all 35 frontend files, server routes, CLI scripts, deploy manifests, and `../supabase-db` migrations also uncovered critical functional bugs (including an SSR `<WelcomeFlow />` hydration flash, an unkeyed `ListeningAudioPlayer` that locks Parts 2–4 in Exam mode, a misplaced `0003` down-migration in `migrations/`, and offline answer loss on reload), medium-severity security boundary gaps, and systemic mobile/tablet/iOS Safari adaptation issues.

## What Changes

- **IELTS Submitted Exam Filtering & Deduplication**:
  - Default `/ielts` Available Exams to show untaken exams and active drafts (`Available`), with status filter pills (`Available` · `In review` · `Completed` · `All`), `Resume draft` on draft cards, and `Retake exam` only once an exam is `reviewed`.
  - Redirect `/ielts/exam/[examId]` to the active submission when a `submitted` or `reviewing` attempt already exists, reuse an existing `draft` when `submissionId` is empty, cancel/await in-flight autosave before final submit, and enforce one active `draft` and one active `submitted`/`reviewing` row per `(user_id, exam_id)` via an additive Supabase migration (`0004`).
- **Security & Full-Stack Hardening**:
  - Block cross-host/protocol-downgrade redirects and add per-user rate limiting on `POST /api/policy-check`, plus guard against malformed non-object `sources` items.
  - Harden `ielts_submissions` column-level `GRANT`s and RLS `WITH CHECK` in `../supabase-db` migration `0004`, bound `answersJsonRaw` size and valid question keys in `persistExamSubmission`, cap in-memory `rate-limit.ts` bucket growth, sanitize external URLs in workspace JSON import/inputs, scope workspace `localStorage` by authenticated `user.id`, add CSP and security response headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`), fix PostgREST `.or()` interpolation in `publish-exam.ts`, and expand `privateKeyPhrases` leak scanning to all student-visible review fields.
  - Move `../supabase-db/service-visa-journey/migrations/0003_ielts_platform_upgrade.down.sql` into `down/`, guard `migrate.sh` against `*.down.sql`, and set `"enable_signup": false` in `config.jsonc`.
  - Add `ORIGIN`, `ADDRESS_HEADER`, and `XFF_DEPTH` to `deploy/values.yaml`, check Supabase public config readiness in `/readyz`, add `deploy-check` + Dockerfile build verification to `.github/workflows/ci.yml`, add `npm` (`/frontend`) to `.github/dependabot.yml`, and sync `docs/production.md`.
- **IELTS & Workspace Functional Fixes**:
  - Key `<ListeningAudioPlayer>` by `currentPart.id`, queue Web Speech API `scriptSegments` sequentially with unmount cleanup, implement `render-audio.ts --upload`, and mint signed URLs for private `ielts-audio` objects in `loadExamSession`.
  - Restore offline `answers` from `localStorage` on mount, stabilize draft storage keys, render `questionGroups` / multi-select (`maxSelections > 1`) / `pie_chart` & `map` Writing visuals, add `5m/1m/0m` timer alerts with default auto-submit at `00:00` plus an `'Untimed / allow overtime'` toggle, scope `computeSkillTrends` & `recommendNextExam` by track, validate unique `questionId` in reviews, and eliminate silent error swallows in `createSupabaseIeltsStore` and `/auth/callback`.
  - Guard `addDaysIso` / `daysBetweenIso`, date/FX inputs, and `importWorkspaceJson` against invalid dates/numbers that crash or brick `localStorage`.
- **App-Wide `/impeccable adapt` & WCAG 2.1 AA Adaptation (All 35 Frontend Files, Zero New npm Dependencies)**:
  - Eliminate the SSR `<WelcomeFlow />` hydration flash, add `viewport-fit=cover` + `env(safe-area-inset-*)`, prevent iOS Safari `<16px` input auto-zoom across all forms, enforce `>=44x44px` coarse-pointer touch targets, surface **IELTS** in the mobile bottom bar (with a `More` drawer trigger), adapt `QuestionNavigator` for landscape phones and `ProductTour` for mobile/tablet, fix touch selection highlighting in `PassagePane`, complete WAI-ARIA `tablist`/modal/drawer focus management, fix `--input` (`>=3:1`) and `::placeholder` (`>=4.5:1`) contrast, align `--radius` tokens and `DESIGN.md` Single-Border / Action-Only Teal rules, debounce keystroke `localStorage` serialization, and add `@media print` styles.

## Capabilities

### New Capabilities
- `security-hardening`: Cross-boundary security invariants across server routes, Supabase RLS/column grants, client URL/storage handling, security headers, and owner CLI scripts.
- `cross-device-adaptation`: App-wide responsive, touch, cross-browser (iOS Safari, Android Chrome, Firefox, Desktop), print, and WCAG 2.1 AA accessibility behavior across all pages and components.

### Modified Capabilities
- `ielts-exam-workspace`: Add submitted/in-review exam filtering and duplicate-submission prevention, countdown expiry auto-submit with untimed practice toggle, per-part Listening audio + signed URL playback, offline answer recovery, `questionGroups`/multi-select/`pie_chart`/`map` rendering, and touch/ARIA workspace fixes.
- `ielts-submission-review`: Keep cross-attempt trends and next-exam recommendations track-scoped, validate unique `questionId` entries, preserve `?track=` links, and filter `ielts_user_attempts` strictly to `stage = 'reviewed'`.
- `ci-pipeline`: Verify `make deploy-check` and `Dockerfile` build on PRs, add `npm` (`/frontend`) Dependabot monitoring, and expose `"test": "bun test"` in `frontend/package.json`.
- `production-deployment`: Declare `ORIGIN`, `ADDRESS_HEADER`, and `XFF_DEPTH` in `deploy/values.yaml`, enforce readiness checks in `/readyz`, and align `docs/production.md` with the live GitOps deployment flow.

## Impact

- **Frontend (`frontend/src/`, `frontend/scripts/ielts/`, `frontend/vite.config.ts`, `frontend/package.json`)**: All 12 route pages, 21 components, `app.html`, `app.css`, `hooks.server.ts`, `lib/server/`, `lib/state/`, `lib/ielts/`, `lib/templates/format.ts`, and IELTS CLI scripts. Zero new npm dependencies.
- **Database (`../supabase-db/service-visa-journey/`, `../supabase-db/scripts/migrate.sh`)**: Move `0003_ielts_platform_upgrade.down.sql` to `down/`, add additive migration `0004_security_and_dedup.sql` (+ `down/0004_security_and_dedup.down.sql`), set `enable_signup: false` in `config.jsonc`, and harden `migrate.sh`.
- **Deploy & CI (`deploy/values.yaml`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, `docs/production.md`)**: Proxy/origin env vars, PR Dockerfile/deploy-check verification, npm Dependabot coverage, and updated ops documentation.
