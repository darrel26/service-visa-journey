# Proposal

## Why

The IELTS hub (`ielts-prep-supabase`) lets users take exams and receive per-attempt bands, but users cannot see where they stand overall, and exams carry no indication of how hard they are. A per-user predicted band, built from reviewed attempts, tells each user how far they are from the band their visa or scholarship journey requires. A difficulty tag makes that prediction interpretable and lets users choose exams that match their level. Generated exams also need to follow the real IELTS format more closely, so the builder should learn the structure and style of public sample tests instead of relying on memory.

## What Changes

- Add a **difficulty tag** to every exam: a target band range (for example "5.5-6.5") assigned by the exam-builder agent at authoring time, stored on `ielts_exams`, and shown on exam cards and in the workspace header. Existing published exams are backfilled with a default tag.
- Add a **per-user band prediction** shown on `/ielts`:
  - One estimate per skill (Reading, Writing, Listening), each with a range and a state: `none`, `provisional` (one reviewed attempt), `established` (three or more).
  - Reading and Writing estimates are kept per track (Academic, General Training). Listening is shared across tracks. Switching track makes the user's Reading and Writing estimates for the new track start at `none`.
  - A new user has no predicted band until each available skill has at least one **reviewed** attempt, on any exam they choose. The page shows placement progress (for example "2 of 3 skills reviewed") and marks submitted-but-unreviewed skills as "pending review".
  - Speaking is shown as "Coming soon" and is excluded until it ships. The overall band is labelled **provisional** while Speaking is missing, and becomes complete only when all four skills have an estimate.
  - The estimate is the unadjusted reviewed band. The difficulty tag widens the range and adds a caveat when a result came from an exam far from the user's level. No numeric difficulty correction in this change.
  - The user can set a target overall band (journey templates only describe English requirements as free text today, so there is no structured value to read). The page shows the gap between the predicted band and the target.
- Add an **exam style-profile workflow** to the `ielts-exam-builder` skill: web search finds public sample tests and official guides, Firecrawl extracts the chosen pages, and the agent distils them into a reusable style profile per skill and track. The builder reads the profile before drafting and checks each draft against it before publishing. Profiles capture structure (timing, section and question-type counts, text length, instruction wording, distractor patterns, difficulty progression, topic register). They never reproduce source passages, scripts or questions.
- Update the builder skill and the publish script so every bundle must include a difficulty tag.

## Capabilities

### New Capabilities
- `ielts-exam-difficulty`: Difficulty tag on exams (target band range), validation at publish time, backfill of existing exams, and display on exam cards and the workspace.
- `ielts-band-prediction`: Per-user, per-skill and per-track band estimates with range and confidence state, placement progress, provisional versus complete overall band, Speaking exclusion, and gap-to-requirement display on the IELTS hub.
- `ielts-exam-style-profiles`: Agent workflow that builds reusable style profiles from public IELTS sample material using web search and Firecrawl, and enforces a fidelity check and a no-verbatim-copy rule when the builder drafts exams.

### Modified Capabilities
<!-- None. The existing ielts-practice-hub and ielts-agent-tooling requirements live in the unarchived `ielts-prep-supabase` change and are not yet in openspec/specs/. This change builds on them and does not alter their requirements. -->

## Impact

- **Dependency**: builds on `ielts-prep-supabase`, which is complete but not yet archived. Archive or sync it first so the base specs exist in `openspec/specs/`.
- **Database**: a new migration adds difficulty columns to `ielts_exams`, a read-only view of a user's reviewed attempts, and a per-user target-band table. Migrations live outside this repo in `../supabase-db/service-visa-journey`.
- **App code**: `src/lib/ielts/types.ts` and `validation.ts`, `src/routes/ielts/+page.server.ts` and `+page.svelte`, the exam workspace header, and a small per-user target-band setting.
- **Agent tooling**: `.agents/skills/ielts-exam-builder/SKILL.md`, a new `references/style-profiles/` folder, `scripts/ielts/publish-exam.ts`, `list-exams.ts`.
- **External tooling**: Firecrawl CLI (already installed; requires an API key and consumes credits). Scraped content is untrusted data.
- **Out of scope**: Speaking exams and scoring, numeric difficulty calibration from learner data, per-question difficulty, copying or republishing any source test content.
- **Open assumption**: track switching resets Reading and Writing estimates for the new track (per-track estimates). Confirm during review.
