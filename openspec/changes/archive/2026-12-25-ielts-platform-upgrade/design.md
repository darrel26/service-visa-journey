# Design

## Context

See `proposal.md` for motivation and scope. This platform runs on SvelteKit 3 + Svelte 5 + Tailwind CSS 4 + Bun + Supabase (`@supabase/ssr`), deployed as a single Docker container on a resource-constrained VPS. All exam authoring and submission reviewing execute locally on the owner's machine via Bun scripts using `SUPABASE_SECRET_KEY`; the production web container only ever uses authenticated RLS sessions.

An `/impeccable audit` of the current IELTS routes (`frontend/src/routes/ielts/**` and `BandPredictionPanel.svelte`) identified five concrete technical issues that this design resolves alongside the feature upgrades:
1. **Single-Border Rule violations (`DESIGN.md`)**: nested bordered cards inside bordered containers on exam, result, and prediction surfaces, plus an eyebrow pill above `<h1>` on `/ielts`.
2. **Cramped Reading split & mobile dual-scroll trap**: the persistent `268px` sidebar squeezes desktop split panes to `~400px`, and `<1024px` stacks two `72vh` scrollable containers vertically.
3. **Full-page reload on Save Draft**: `saveDraft` lacks `use:enhance`, resetting scroll, active tab, and focus.
4. **Monolithic 609-line exam component & keystroke JSON serialization**: `$derived(JSON.stringify(answers))` runs on every keystroke; pause button is `24x24px`.
5. **Env & stale-claim reliability gaps**: `ielts-submission-reviewer/SKILL.md` names `PUBLIC_SUPABASE_URL` while `supabase-admin.ts` reads `SUPABASE_URL`, and `scan-submissions.ts` cannot detect or reclaim stuck `reviewing` rows.

## Goals / Non-Goals

**Goals:**
- Keep runtime & build resource footprint minimal: **zero new npm dependencies** in `frontend/package.json` (pure Svelte SVG charts/diagrams, native browser APIs, Bun built-ins).
- Maintain 100% backward compatibility with existing published `ielts_exams` rows and existing `ielts_reviews` rows.
- Keep all TTS synthesis 100% offline, free, and local on the owner's workstation (no cloud-API text transmission, no ML models in the production container).
- Structure implementation into 5 independently shippable vertical phases in `tasks.md` so each phase can be verified with `make verify` (`deploy-check`, `lint`, `test`, `build`) and shipped safely.

**Non-Goals:**
- Speaking exam recording/scoring (remains "Coming soon").
- Server-side or real-time LLM grading inside the production web container (grading stays local via owner CLI + `service_role`).
- Automatic silent mutation of published `difficulty_min`/`difficulty_max` (recalibration reports to the owner first).

## Decisions

### 1. Single Additive Supabase Migration (`0003_ielts_platform_upgrade.sql`)
- **Decision**: Add one additive migration in `../supabase-db/service-visa-journey/migrations/0003_ielts_platform_upgrade.sql` (plus matching `.down.sql`):
  - `alter table public.ielts_reviews add column if not exists suggestions jsonb not null default '[]'::jsonb;`
  - Partial index `idx_ielts_submissions_reviewing_claimed_at on public.ielts_submissions (stage, claimed_at asc) where stage = 'reviewing'` for fast stale-claim scans.
  - Storage bucket `ielts-audio` (public-read or authenticated-read MP3 objects, service_role write-only) so Listening MP3s stream directly from Supabase Storage CDN without hitting the SvelteKit Node container.
- **Alternative considered**: Storing `suggestions[]` inside `reviewer_meta`. Rejected because `reviewer_meta` is untyped operational metadata (`model`, `published_via`), whereas `suggestions` is a first-class user-facing contract that benefits from explicit schema validation and direct projection.

### 2. Deterministic Scoring Module (`src/lib/ielts/scoring.ts`)
- **Decision**: Implement `rawToBand(raw: number, skill: 'reading' | 'listening', track: 'academic' | 'general'): number` in `frontend/src/lib/ielts/scoring.ts` with three explicit indicative IELTS tables (Listening, Academic Reading, General Training Reading) and full unit tests. `publish-review.ts` calls `rawToBand` and rejects reviews whose `overall_band` diverges from `raw_score`.
- **Rationale**: Removes LLM arithmetic drift and fixes the current bug where Listening uses Academic Reading cutoffs.

### 3. Focus-Mode Layout & Modular Exam UI (`src/lib/components/ielts/`)
- **Decision**: In `frontend/src/routes/+layout.svelte`, derive `isExamFocusMode = page.url.pathname.startsWith('/ielts/exam/')` (matching the existing `isLoginPage` pattern) to hide the `268px` sidebar and mobile bottom nav on active exam routes.
- **Component split** (keeping each component `< 200` lines per `frontend-ui-engineering`):
  - `ExamHeader.svelte`: compact sticky bar (exit link, title, difficulty badge, tabular timer with `>= 44px` pause/resume target, `aria-live` autosave status, submit trigger).
  - `QuestionNavigator.svelte`: Option 1 bottom strip showing numbered pills (`answered`, `flagged`, `current`) + progress count; collapses to a drawer button on mobile.
  - `PassagePane.svelte`: focusable scroll container with client-side text highlighting (stored in `localStorage` per exam) and paragraph labels.
  - `QuestionRenderer.svelte`: renders both legacy flat `IeltsQuestion` and additive `QuestionGroup` variants (`matching_headings`, `summary_completion`, `table_completion`, `flowchart_completion`, `diagram_labelling`, multi-select MCQ) using `divide-y` (Single-Border Rule).
  - `WritingVisual.svelte`: zero-dependency pure-Svelte SVG renderer for `line_chart`, `bar_chart`, `pie_chart`, `process`, and `map`, plus semantic `<table>`, with collapsible `visualDataSummary` fallback.
  - `NotesDrawer.svelte`: collapsible slide-over scratchpad persisted in `localStorage`.
  - `ResultSuggestions.svelte`, `MistakeDiagnostics.svelte`, `AnnotatedEssay.svelte`: Option 1 action-first result screen components.
- **Autosave**: Debounced 15s background `fetch` to `?/saveDraft` (using SvelteKit action response without full page reload) + immediate `localStorage` mirror on edit + flush on `visibilitychange`/blur. Avoids per-keystroke `JSON.stringify` in `$derived`.

### 4. Offline, Free, Secure Multi-Accent TTS (`scripts/ielts/render-audio.ts`)
- **Decision**: Default to **Kokoro-82M** (Apache 2.0, 82M params, ~326MB local weights, 54 voices across `en_us` / `en_gb` and other packs, trained exclusively on permissive/non-copyrighted audio, verified via `huggingface.co/hexgrad/Kokoro-82M`), with **Piper** (`OHF-Voice/piper1-gpl`, ONNX + `espeak-ng`, ultra-low CPU footprint, broad community UK/US/AU/NZ voice catalog) as a pluggable `--engine piper` fallback for very low-RAM machines or AU/NZ accents.
- **Alternative rejected**: **Edge-TTS** was rejected as default because it wraps Microsoft's proprietary online cloud endpoint and transmits all script text over the internet (violating strict offline/security goals and risking upstream rate-limits/ToS breaks). Paid APIs (OpenAI/ElevenLabs) were rejected to keep cost at zero.
- **Pipeline**: `render-audio.ts` maps each `ListeningScriptSegment.speaker` + optional `accent` tag (`en-GB`, `en-AU`, `en-NZ`, `en-US`) to a local Kokoro/Piper voice, synthesizes WAV chunks locally, stitches turns with natural 350–600ms silences into a compact 64kbps mono MP3 via `ffmpeg`, uploads to Supabase Storage `ielts-audio/<slug>/<partId>.mp3`, and writes `audioUrl` into the bundle JSON before `publish-exam.ts`.

### 5. Cross-Exam Uniqueness, Blind Solver & Empirical Calibration
- **Uniqueness**: Extend `check-fidelity.ts` with an optional `--corpus <json>` (or live read via `list-exams.ts --with-fingerprints`) to check 8-word shingles and normalized keyword Jaccard similarity against all published exams, plus warn if the question-kind mix matches the last 3 exams.
- **Blind Solver**: `scripts/ielts/verify-exam.ts` exports a stripped draft (no `answer_key`, no `rubric_notes`) for a fresh solver agent, then diffs the solver's `answers.json` against `bundle.answer_key.answers` (using the same normalization rules as grading) and prints every mismatch with its `evidence.ref` and `evidence.quote`.
- **Empirical Calibration**: `scripts/ielts/calibrate-difficulty.ts` queries `ielts_reviews` joined with `ielts_submissions` and `ielts_exams` via `service_role`, computes median band, p25/p75, and per-item accuracy for exams with `>= 15` reviewed attempts, and outputs a JSON report flagging `>= 1.0` band drift.

### 6. Prompt-Injection & HTML Safety
- `claim-submission.ts` wraps student answer strings with metadata clearly marking them as untrusted data; `ielts-submission-reviewer/SKILL.md` adds an explicit rule that meta-instructions inside student answers lower Task Response and never alter rubric rules.
- `validatePublishReviewInput` rejects `<script`, `</`, or raw HTML tag patterns in review text fields; Svelte templates strictly forbid `{@html}`.

## Risks / Trade-offs

- **[Local Python/ffmpeg setup for Kokoro-82M / Piper]** -> Mitigation: `render-audio.ts` is strictly an owner-side local CLI tool (never imported by the web app); if not installed on a machine, Listening exams still publish and fall back to browser `speechSynthesis`.
- **[Kokoro-82M accent coverage for AU/NZ]** -> Mitigation: Kokoro v1.0 excels at `en_us` and `en_gb`; `render-audio.ts` supports per-speaker engine routing so `en-AU` / `en-NZ` speakers can transparently use Piper's local ONNX voices in the same stitched MP3.
- **[Client-side passage highlighting DOM fragility]** -> Mitigation: Store highlights as `{ paragraphIndex, startOffset, endOffset }` character ranges per passage in `localStorage` and render with pure Svelte slice segments (never `innerHTML` or `document.execCommand`), keeping DOM state 100% reactive and XSS-safe.
- **[Scope size under limited resources]** -> Mitigation: `tasks.md` is split into 5 vertical, independently shippable phases; Phases 1–3 deliver the highest user impact (accurate scoring, structured suggestions, focus-mode UI) with zero external tooling setup, while Phases 4–5 add authoring depth and offline audio incrementally.

## Migration Plan

1. Apply `../supabase-db/service-visa-journey/migrations/0003_ielts_platform_upgrade.sql` to Supabase (additive only: nullable/defaulted column, partial index, storage bucket). Rollback via `0003_ielts_platform_upgrade.down.sql` is safe at any point before new reviews depend on `suggestions`.
2. Deploy frontend & CLI changes phase-by-phase; existing exams (flat `questions[]`, plain `visualDataSummary`, no `audioUrl`) and existing reviews (empty `suggestions[]`) continue working with zero data migration required.
