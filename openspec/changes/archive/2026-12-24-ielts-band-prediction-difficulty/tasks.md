# Tasks

## 1. Difficulty data model

- [x] 1.1 Write the migration in `../supabase-db/service-visa-journey` adding `difficulty_min` and `difficulty_max` to `ielts_exams` with 4.0-9.0, 0.5-step and `min <= max` CHECKs, backfilling 5.5 and 6.5; verify by applying it to a scratch database and confirming an invalid range such as 7.0 and 5.5 is rejected
- [x] 1.2 Add `difficulty` to `PublishExamBundle` and the exam row types in `src/lib/ielts/types.ts`, and validate it in `validation.ts`; verify with `bun test` cases for valid, missing, reversed and off-step ranges
- [x] 1.3 Update `publish-exam.ts` to insert the difficulty columns and `list-exams.ts` to print them; verify with `--dry-run` on a bundle with a tag (ok) and one without (error naming the field)
- [x] 1.4 Add `difficulty` and `rubric_notes.difficulty_rationale` to the five drafted bundles in `scratch/ielts/gen/` and regenerate them; verify all five pass `--dry-run`

## 2. Difficulty in the app

- [x] 2.1 Select the difficulty columns in `/ielts` loaders and show the range on exam cards and in the exam workspace header; verify by loading `/ielts` and an exam page with a tagged exam
- [x] 2.2 Document the difficulty tag in the `ielts-exam-builder` skill (how to choose a range, what to write in the rationale); verify the skill's bundle example matches the validator

## 3. Band prediction data and logic

- [x] 3.1 Write the migration for the `ielts_user_attempts` view (`security_invoker = true`) and the `ielts_user_targets` table with owner-only RLS; verify with two test users that each sees only their own rows and cannot write another user's target
- [x] 3.2 Implement `src/lib/ielts/prediction.ts` (per-skill estimate, range, state, difficulty widening, per-track grouping, overall band, gap) as a pure function; verify with `bun test` cases covering: no attempts, one attempt, three attempts, out-of-range result, track switch, three skills with Speaking missing, missing skill hides overall, gap with and without a target
- [x] 3.3 Load attempts and target in `src/routes/ielts/+page.server.ts` and pass the computed prediction to the page; verify with a seeded user that the loader returns the expected states

## 4. Band prediction UI

- [x] 4.1 Add a prediction panel to `/ielts` showing per-skill estimates with range and state, placement progress, pending-review markers, Speaking "Coming soon", the provisional overall band, and the estimate disclaimer; verify by viewing it for a new user, a partly placed user and a placed user
- [x] 4.2 Add the target-band control and gap display, saving to `ielts_user_targets`; verify setting, changing and clearing a target updates the gap
- [ ] 4.3 Check the panel on the existing responsive layouts and keyboard navigation; verify no layout overflow at 360px width and that controls are reachable by keyboard

## 5. Style profiles and builder workflow

- [x] 5.1 Implement `scripts/ielts/check-fidelity.ts <bundle> <profile.json>` that compares question counts, passage or part counts, word ranges and question-type mix, and fails on 8-word shingle overlap with `scratch/ielts/research/`; verify with `bun test` using a conforming bundle, a deviating bundle and a bundle containing a copied sentence
- [x] 5.2 Define the profile format (Markdown plus JSON) and add a README under `references/style-profiles/` with the age rule (reuse under 90 days) and source-recording rules; verify the README example parses with the script
- [x] 5.3 Add a "build style profile" section to the `ielts-exam-builder` skill: web search to find sources, Firecrawl for selected URLs only, structure-only extraction, untrusted-content and key-handling rules; verify by running it for one skill and track and checking the profile lists queries, URLs and date and contains no copied passage
- [x] 5.4 Produce initial profiles for Reading Academic, Reading General Training, Writing Academic, Writing General Training and Listening; verify each passes `check-fidelity.ts` against the matching drafted exam or the deviations are noted
- [x] 5.5 Add the profile read and fidelity check steps to the builder's main steps, before the dry-run; verify the skill's step list runs end to end on one new exam

## 6. Integration

- [x] 6.1 Run `bun test`, the type check and the build in `frontend/`; verify all pass
- [ ] 6.2 Walk the full flow with a new user: take one exam per skill, have each reviewed, and watch the prediction go from none to provisional with a provisional overall band; verify against the specs' scenarios
