---
id: T-03
status: done
blocked_by: [T-01, T-02]
touches: [frontend/scripts/ielts/publish-review.ts, frontend/scripts/ielts/publish-review.test.ts, frontend/src/lib/server/ielts-vocab-publish.ts, frontend/src/lib/server/ielts-vocab-publish.test.ts]
verify: make lint && cd frontend && bun test scripts/ielts src/lib/server/ielts-vocab-publish.test.ts
---
## Goal
`publish-review.ts` validates optional `vocab_cards` (also in `--dry-run`) and upserts them into the owner's personal deck for the skill, idempotently.
## Acceptance
- Fake-store tests: deck created if missing; cards inserted with `source_submission_id`, `source_ref`, next `position`.
- Re-publish creates no duplicates and never touches progress.
- Invalid card fails dry-run with all errors; reviews without `vocab_cards` behave as before.
- Leak scanner covers card text fields.
## Context pointers
- `openspec/changes/ielts-weakness-vocab/design.md#1-generation-in-the-reviewer-not-the-web-app`
- `frontend/scripts/ielts/publish-review.ts`, `frontend/scripts/ielts/publish-flashcards.ts` (upsert pattern)
## Out of scope
- Backfilling old reviews. Do not run against live Supabase.
