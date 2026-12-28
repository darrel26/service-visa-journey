---
id: T-05
status: done
blocked_by: [T-01, T-02]
touches: [frontend/scripts/ielts/publish-flashcards.ts, frontend/scripts/ielts/publish-flashcards.test.ts, frontend/scripts/ielts/flashcard-decks/**, AGENTS.md]
verify: make lint && cd frontend && bun test scripts/ielts/publish-flashcards.test.ts && bun run scripts/ielts/publish-flashcards.ts scripts/ielts/flashcard-decks/academic-word-list.json --dry-run
---
## Goal
Idempotent publisher with `--dry-run` and three starter decks (Academic word list, Writing Task 2 linkers, Listening spelling traps).
## Acceptance
- Dry-run validates and prints counts, writes nothing.
- Upsert keys: deck `slug`, card `(deck_id, position)`; second publish creates no duplicates and keeps progress (tested with fake client).
- Uses `SUPABASE_SECRET_KEY` from local env only; AGENTS.md script list updated.
## Context pointers
- `openspec/changes/ielts-flashcards/design.md#4-content-publishing`
- `frontend/scripts/ielts/publish-exam.ts` (CLI style)
## Out of scope
- Running a real publish against production.
