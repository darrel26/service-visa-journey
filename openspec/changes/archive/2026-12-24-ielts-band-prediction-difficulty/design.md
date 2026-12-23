# Design

## Context

See [proposal.md](./proposal.md) for motivation and capability boundaries.

Observed state:
- `ielts_reviews` already holds `overall_band` per reviewed submission. `ielts_submissions` carries `skill`, `track` and `stage`; `ielts_exams` carries `skill` and `track` (`shared` for Listening). Users can read only their own submissions and reviews (RLS).
- `/ielts` loads exams, the user's last 30 submissions, and their review bands in `+page.server.ts`.
- Journey state lives in browser `localStorage`. Journey templates describe English requirements as free text, so there is no structured required band to read.
- The builder skill writes bundles to `scratch/ielts/` and publishes with `scripts/ielts/publish-exam.ts`, which validates through `src/lib/ielts/validation.ts`.
- Database migrations live outside this repo in `../supabase-db/service-visa-journey`.
- Firecrawl CLI is installed locally. It needs an API key and consumes credits.

## Goals / Non-Goals

**Goals:**
- Compute estimates with a pure, unit-testable function, separate from data access.
- Keep the web container free of secrets and of any scraping or LLM work.
- Make style profiles checkable by a script, not only by agent judgement.

**Non-Goals:**
- Numeric difficulty correction or learner-data calibration.
- Speaking exams, scoring, or recording.
- Per-question difficulty.
- Storing or republishing scraped source text.

## Decisions

### 1. Difficulty stored as two numeric columns
- **Choice**: Add `difficulty_min` and `difficulty_max` (`NUMERIC(2,1)`) to `ielts_exams`, with CHECKs for 4.0-9.0, 0.5 steps and `min <= max`. Backfill existing rows with 5.5 and 6.5. The publish bundle gains `difficulty: { min, max }`, validated in `validation.ts`; justification goes in `rubric_notes.difficulty_rationale`.
- **Rationale**: Numeric bounds are directly comparable with a user's band, which the prediction needs. The database enforces validity even if a script is bypassed.
- **Alternatives**: A text label such as "Standard" (not comparable to bands, needs a mapping); a JSONB field (no constraints, harder to index).

### 2. Estimation is a pure function over a read-only view
- **Choice**: A view `ielts_user_attempts` (`security_invoker = true`) joins reviews, submissions and exams, returning `user_id, skill, track, overall_band, reviewed_at, difficulty_min, difficulty_max`. A function in `src/lib/ielts/prediction.ts` turns those rows into estimates.
- **Algorithm**: Per skill (and per track for Reading and Writing), use the 5 most recent reviewed attempts. The point estimate is a recency-weighted mean (weights 1.0, 0.8, 0.6, 0.4, 0.2 from newest) rounded to the nearest 0.5. Half-width is 1.0 for one attempt, 0.75 for two, and 0.5 for three or more. Add 0.5 to the half-width for any attempt whose band falls outside its exam's difficulty range, and note which. The range is the estimate minus and plus the half-width, rounded outward to 0.5 and clamped to 0-9. State is `none` (0 attempts), `provisional` (1-2), `established` (3+).
- **Overall**: mean of skill estimates rounded to 0.5, shown only when every available skill has an estimate, and labelled provisional while Speaking is absent.
- **Rationale**: The math is testable without a database. The view cannot drift from the source rows, unlike a stored profile. The constants are heuristics and are easy to change in one place.
- **Alternatives**: Stored profile table updated by `publish-review.ts` (faster reads, can go stale, couples the reviewer script to this feature); computing everything in SQL (hard to test, hard to tune).

### 3. Track handling
- **Choice**: Reading and Writing attempts are grouped by the submission's `track`. Listening ignores track. The page shows estimates for the user's currently selected track. Switching track needs no data change: the other track's estimate is simply empty.
- **Rationale**: General Training Reading uses a different raw-to-band scale and Writing tasks differ, so mixing tracks would mislead.
- **Alternative**: One estimate across tracks. Rejected for accuracy.

### 4. Target band in its own table
- **Choice**: `ielts_user_targets (user_id PK -> auth.users, target_band NUMERIC(2,1), updated_at)`, RLS limited to the owner. The page offers a small control to set or clear it.
- **Rationale**: Keeps IELTS data together in Supabase and works across devices, unlike `localStorage`, and needs no change to journey state.
- **Alternative**: A field in journey `localStorage`. Rejected because it is per-browser and would couple this feature to the journey schema.

### 5. Style profiles as paired Markdown and JSON, checked by a script
- **Choice**: Under `.agents/skills/ielts-exam-builder/references/style-profiles/`, each profile is `<skill>-<track>.md` (prose and source list) plus `<skill>-<track>.json` (machine-readable ranges: question count, passage or part count, word-count range per text, question-type counts, instruction phrases, built-on date). A new script `scripts/ielts/check-fidelity.ts <bundle> <profile.json>` compares counts, lengths and type mix.
- **Rationale**: A script gives repeatable pass or fail results and runs before the publish dry-run.
- **Alternative**: Agent judgement only. Rejected because drift would go unnoticed.

### 6. Copy guard using a local source cache
- **Choice**: When building a profile, scraped pages are cached under `scratch/ielts/research/` (not committed). `check-fidelity.ts` also compares a bundle against that cache with 8-word shingles and fails on any overlap above a small threshold.
- **Rationale**: "Style, not content" is enforced mechanically rather than by promise.
- **Limit**: It catches near-verbatim copying, not paraphrase of a source's specific ideas. The skill instructs the agent to choose original topics.

### 7. Source discovery and scraping
- **Choice**: The agent uses web search to find candidate sample tests and official guides, then Firecrawl to extract only the selected URLs. Queries, URLs and date are recorded in the profile. Profiles under 90 days old are reused. `FIRECRAWL_API_KEY` is read from the local environment only and is never printed, logged or committed.
- **Rationale**: Web search is free and broad, and Firecrawl is spent only where full-page extraction is needed. Page content is treated as untrusted.

## Risks / Trade-offs

- [Estimates misread as official scores] → Label as estimates on screen; show ranges, not a single number.
- [Uncalibrated exams skew predictions] → Widen range outside the difficulty band; calibrate from data in a later change.
- [Agent assigns inconsistent difficulty] → Require a written rationale and review the tag distribution after the first batch of exams.
- [Review delay leaves skills at `none`] → Show "pending review" so users know a result is coming.
- [Copyright exposure from scraping] → Store structure only, keep scrapes out of version control, run the overlap check.
- [Prompt injection via scraped pages] → Treat as data; report suspected injection.
- [Firecrawl cost] → Reuse profiles for 90 days and scrape only selected URLs.
- [Migration is outside this repo] → Task list includes writing it in `../supabase-db/service-visa-journey` and applying it before deploy.

## Migration Plan

1. Add the migration (difficulty columns with backfill, view, targets table with RLS) in `../supabase-db/service-visa-journey`, apply to remote.
2. Ship the app with the new loaders and UI. Until the migration is applied, `/ielts` shows the existing error banner.
3. Update the builder skill and publish script. Existing exams already have the default tag, so nothing needs republishing.
4. Rollback: drop the new columns, view and table; the app change is additive and can be reverted independently.

## Open Questions

- Which default tag suits the 5 exams drafted earlier (reading, writing, listening)? They can be re-tagged by hand after the backfill.
- Should the half-width constants be adjusted after the first real user data?
