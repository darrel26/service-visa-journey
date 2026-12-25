# Tasks

## 1. Phase 1 — Reviewer Accuracy, Safety & Reliability (P0)

- [x] 1.1 Create additive Supabase migration `../supabase-db/service-visa-journey/migrations/0003_ielts_platform_upgrade.sql` and down migration (`ielts_reviews.suggestions jsonb not null default '[]'::jsonb`, partial index `idx_ielts_submissions_reviewing_claimed_at`, and `ielts-audio` storage bucket/policies) after owner approval; verify SQL syntax and idempotency.
- [x] 1.2 Add `frontend/src/lib/ielts/scoring.ts` with separate deterministic raw-to-band tables for Listening, Academic Reading, and General Training Reading plus unit tests in `scoring.test.ts`; verify with `cd frontend && bun test src/lib/ielts/scoring.test.ts`.
- [x] 1.3 Fix env naming consistency (`SUPABASE_URL` + optional `PUBLIC_SUPABASE_URL` fallback in `frontend/scripts/ielts/supabase-admin.ts` and update `.agents/skills/ielts-submission-reviewer/SKILL.md`); add `--stale-minutes` and `--reclaim-stale` flags to `frontend/scripts/ielts/scan-submissions.ts` and verify `--help` and dry checks run cleanly.
- [x] 1.4 Harden `validatePublishReviewInput` (`frontend/src/lib/ielts/validation.ts`), `frontend/scripts/ielts/publish-review.ts`, `claim-submission.ts`, and `.agents/skills/ielts-submission-reviewer/SKILL.md` for objective band cross-checking, prompt-injection delimiters/rules, key-leak checks, and raw HTML rejection; verify with `cd frontend && bun test src/lib/ielts/validation.test.ts`.

## 2. Phase 2 — Structured Feedback, Diagnostics & Trends (P1)

- [x] 2.1 Extend `frontend/src/lib/ielts/types.ts` and `validation.ts` additively with `ReviewSuggestion` (`suggestions[]`) and optional `questionKind` / `errorCause` on `ReviewItemFeedback`, updating `frontend/scripts/ielts/publish-review.ts` and `frontend/src/lib/server/ielts.ts` while preserving legacy reviews without `suggestions`; verify with `cd frontend && bun test` and `make lint`.
- [x] 2.2 Add `frontend/src/lib/ielts/trends.ts` (per-skill band trajectory, mistake aggregation by `questionKind` and `errorCause`, and untaken next-exam recommendation by weakest skill + target difficulty) with unit tests in `trends.test.ts`; verify with `cd frontend && bun test src/lib/ielts/trends.test.ts`.
- [x] 2.3 Update `.agents/skills/ielts-submission-reviewer/SKILL.md` to document the new `suggestions[]`, `questionKind`, and `errorCause` output contract and verify `make verify` passes.

## 3. Phase 3 — Focus-Mode Exam UI & Action-First Result UI (P1)

- [x] 3.1 Enable full-width focus mode in `frontend/src/routes/+layout.svelte` for `/ielts/exam/*` routes (hiding the `268px` sidebar and mobile bottom nav) and fix `DESIGN.md` Single-Border / eyebrow-pill violations on `/ielts/+page.svelte` and `BandPredictionPanel.svelte`; verify with `make lint`.
- [x] 3.2 Refactor `frontend/src/routes/ielts/exam/[examId]/+page.svelte` into modular `<200`-line Svelte 5 components under `frontend/src/lib/components/ielts/` (`ExamHeader.svelte`, `QuestionNavigator.svelte`, `PassagePane.svelte`, `QuestionRenderer.svelte`, `NotesDrawer.svelte`) implementing debounced background autosave + `localStorage` fallback, bottom question navigator strip, flag-for-review, reactive text highlighting, keyboard shortcuts (`Alt+N`, `Alt+P`, `Alt+F`, `Esc`), `>= 44px` touch targets, and mobile `Passage | Questions` single-scroll toggle; verify with `make lint`.
- [x] 3.3 Upgrade `frontend/src/routes/ielts/submissions/[submissionId]/+page.svelte` using `ResultSuggestions.svelte`, `MistakeDiagnostics.svelte`, and `AnnotatedEssay.svelte` (Band & criteria -> Top 3 suggestions -> tabbed Mistakes by Type / Essay with Inline Comments / All Items, plus trend, next-exam card, and live `Check status` refresh for `submitted`/`reviewing` states) strictly following `DESIGN.md` Single-Border rules; verify with `make verify`.
- [x] 3.4 Run Playwright UI verification (`webapp-testing` at `390x844` and `1280x800` covering focus mode, autosave without reload, flagging, mobile toggle, result tabs, keyboard navigation, and zero console errors) and re-run `/impeccable audit` on `frontend/src/routes/ielts` to confirm audit score improvement.

## 4. Phase 4 — Exam Quality, Uniqueness, Difficulty & Rich Formats (P2)

- [x] 4.1 Extend `frontend/src/lib/ielts/fidelity.ts`, `frontend/scripts/ielts/check-fidelity.ts`, and `publish-exam.ts` with cross-exam shingle/topic similarity checks, question-kind diversity warnings, required per-answer `evidence` (`ref`, `quote`) for new Reading/Listening bundles, and Band `7.0-9.0` cognitive-trait checks; verify with `cd frontend && bun test src/lib/ielts/fidelity.test.ts src/lib/ielts/validation.test.ts`.
- [x] 4.2 Add `frontend/scripts/ielts/verify-exam.ts` (blind-solver bundle export + answer diff report) and `frontend/scripts/ielts/calibrate-difficulty.ts` (read-only empirical median/p25–p75/item-accuracy report for exams with `>= 15` reviewed attempts) and update `.agents/skills/ielts-exam-builder/SKILL.md`; verify both scripts via `--help` and sample dry-run tests.
- [x] 4.3 Add additive `questionGroups` (`matching_headings`, `summary_completion`, `table_completion`, `flowchart_completion`, `diagram_labelling`, multi-select `multiple_choice`) and Writing Task 1 `WritingVisualSpec` to `frontend/src/lib/ielts/types.ts`, `QuestionRenderer.svelte`, and zero-dependency pure-SVG `WritingVisual.svelte` (keeping legacy flat exams and `visualDataSummary` working); verify with `make verify` and Playwright visual check.

## 5. Phase 5 — Offline Multi-Accent Listening Audio Pipeline (P3)

- [x] 5.1 Add local-only `frontend/scripts/ielts/render-audio.ts` supporting **Kokoro-82M** (Apache 2.0, default) and **Piper** (OHF-Voice ONNX fallback for low-RAM or AU/NZ accents) + `ffmpeg` turn stitching into 64kbps mono MP3s and upload to Supabase Storage `ielts-audio`, populating `ListeningPart.audioUrl`; verify `--help` and `--dry-run` manifest output.
- [x] 5.2 Upgrade the Listening audio player in `frontend/src/lib/components/ielts/` to support exam-mode play-once vs. practice replay controls when `audioUrl` is present (retaining `speechSynthesis` fallback for older exams), update `.agents/skills/ielts-exam-builder/SKILL.md`, and run final `make verify`.
