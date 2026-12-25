# Proposal

## Why

The IELTS practice platform works end-to-end, but has material gaps across exam quality, review accuracy, and test-taking ergonomics: Academic Reading and Listening share one raw-to-band scale, reviews return only flat bullet strings with no inline essay anchoring or mistake grouping, crashed review claims stay stuck in `reviewing` (compounded by a `SUPABASE_URL` vs `PUBLIC_SUPABASE_URL` doc mismatch), exams rely on browser `speechSynthesis` with a single `en-GB` voice and plain-text Task 1 summaries, and the exam/result UIs lack autosave, question navigation, focus mode, and `DESIGN.md` Single-Border compliance. Upgrading all three layers in one resource-optimized, phased change keeps infrastructure cost at zero (no paid APIs, no heavy client libraries, one additive Supabase migration) while preserving full backward compatibility with existing exams and reviews.

## What Changes

- **Reviewer Accuracy, Safety & Reliability**:
  - Extract deterministic raw-to-band conversion into `src/lib/ielts/scoring.ts` with separate tables for Listening, Academic Reading, and General Training Reading; cross-check `overall_band` in `publish-review.ts`.
  - Fix the `SUPABASE_URL` / `PUBLIC_SUPABASE_URL` mismatch in `ielts-submission-reviewer/SKILL.md` and `supabase-admin.ts`.
  - Add stale-claim detection and recovery (`--stale-minutes` / `--reclaim-stale`) to `scan-submissions.ts` backed by a partial index on `ielts_submissions (stage, claimed_at) WHERE stage = 'reviewing'`.
  - Harden reviewer prompts and `publish-review.ts` against prompt injection inside student answers, private-key leakage, and raw HTML output.
- **Structured Feedback, Diagnostics & Trends**:
  - Add additive `suggestions jsonb not null default '[]'::jsonb` column to `ielts_reviews` (preserving `improvements[]`), carrying `target`, `priority`, `original`, `rewrite`, `reason`, `practiceTask`, and optional `taskId`.
  - Add optional `questionKind` and `errorCause` (`paraphrase`, `false_vs_ng`, `spelling`, `word_limit`, `distractor`, `blank`, `other`) to `ReviewItemFeedback` for automatic mistake grouping.
  - Surface cross-attempt band trends and recommend the next untaken exam matching the user's weakest skill and current band.
- **Compact Focus-Mode Exam & Action-First Result UI**:
  - Hide the `268px` Mobility Prep sidebar on `/ielts/exam/[examId]` (full-width focus mode with `Back to IELTS Hub` exit) and split the monolithic 609-line exam page into focused Svelte 5 components.
  - Add debounced background autosave + `localStorage` fallback, bottom question navigator strip, flag-for-review, passage highlighting, collapsible notes drawer, keyboard shortcuts, mobile single-scroll `Passage | Questions` toggle, and `>= 44px` touch targets.
  - Redesign `/ielts/submissions/[submissionId]` into an action-first layout (Band & criteria -> Top 3 suggestions -> tabbed Mistakes by Type / Essay with Inline Comments / All Items) with "still reviewing" status refresh, skeleton/empty states, and strict `DESIGN.md` Single-Border compliance (no nested bordered cards, no eyebrow pills above headings).
- **Exam Authoring Quality, Rich Question Types & Visuals**:
  - Add cross-exam lexical/shingle similarity and question-pattern diversity checks in `check-fidelity.ts` / `publish-exam.ts`.
  - Add a blind-solver verification script (`scripts/ielts/verify-exam.ts`) and require per-answer `evidence` (`ref`, `quote`) for new exams.
  - Add Band 7.0–9.0 cognitive-trait authoring checks and an empirical difficulty recalibration report from reviewed attempts.
  - Extend `src/lib/ielts/types.ts` additively with `questionGroups` (matching headings, summary/table/flow-chart completion, map/diagram labelling, multi-select MCQ) and structured Writing Task 1 `visual` specs rendered via lightweight pure-Svelte SVG/table components (zero charting dependencies).
- **Offline, Free, Secure Multi-Accent Listening Audio Pipeline**:
  - Add a local-only CLI (`scripts/ielts/render-audio.ts`) using **Kokoro-82M** (Apache 2.0, 100% offline local neural TTS, default) with **Piper** (OHF-Voice ONNX, ultra-low-resource CPU fallback) + `ffmpeg` segment stitching and upload to a Supabase Storage bucket (`ielts-audio`), avoiding cloud-telemetry wrappers like Edge-TTS and keeping the production container lean.

## Capabilities

### New Capabilities

- `ielts-submission-review`: Deterministic skill/track raw-to-band scoring, structured actionable `suggestions[]`, Reading/Listening mistake diagnostics, Writing inline comment anchoring, prompt-injection and key-privacy guardrails, stale `reviewing` recovery, and cross-attempt trends with next-exam recommendation.
- `ielts-exam-workspace`: Distraction-free focus-mode exam workspace (autosave, question navigator, flag, highlight, notes, keyboard shortcuts, mobile single-scroll toggle) and action-first result view adhering to `DESIGN.md` accessibility, contrast, and Single-Border rules.
- `ielts-exam-authoring`: Cross-exam uniqueness and pattern checks, blind-solver verification with required answer evidence, additive rich question types and pure-SVG Writing Task 1 visuals, and a 100% offline local multi-accent TTS audio pipeline (Kokoro-82M / Piper) with Supabase Storage upload.

### Modified Capabilities

- `ielts-exam-difficulty`: Adds Band 7.0–9.0 cognitive-trait authoring requirements and empirical difficulty recalibration reporting from reviewed attempts while preserving author-assigned tags.

## Impact

- **Database (`../supabase-db/service-visa-journey/migrations/`)**: One additive migration (`0003_ielts_platform_upgrade.sql` + down migration) adding `ielts_reviews.suggestions jsonb not null default '[]'::jsonb`, partial index `idx_ielts_submissions_reviewing_claimed_at`, and `ielts-audio` storage bucket/policy. Zero breaking changes to existing rows.
- **Shared Core (`frontend/src/lib/ielts/`)**: New `scoring.ts` and `trends.ts`; additive extensions to `types.ts`, `validation.ts`, `fidelity.ts`, plus unit tests (`bun test`).
- **Owner CLI & Skills (`frontend/scripts/ielts/`, `.agents/skills/ielts-*/`)**: Updated `supabase-admin.ts`, `scan-submissions.ts`, `publish-review.ts`, `check-fidelity.ts`, `publish-exam.ts`, plus new `verify-exam.ts`, `calibrate-difficulty.ts`, and `render-audio.ts`.
- **Frontend UI (`frontend/src/routes/+layout.svelte`, `frontend/src/routes/ielts/**`, `frontend/src/lib/components/ielts/`)**: Zero new npm dependencies; modular Svelte 5 components verified via `make verify`, `/impeccable audit`, and Playwright (`webapp-testing`).
