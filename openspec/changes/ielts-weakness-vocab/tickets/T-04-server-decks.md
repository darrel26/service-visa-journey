---
id: T-04
status: done
blocked_by: [T-01, T-02]
touches: [frontend/src/lib/server/flashcards.ts, frontend/src/lib/server/flashcards.test.ts, frontend/src/routes/ielts/flashcards/+page.server.ts, frontend/src/routes/ielts/flashcards/+page.svelte]
verify: make lint && cd frontend && bun test src/lib/server/flashcards.test.ts
---
## Goal
Server returns new card fields and own personal decks first; deck list shows a "From your {skill} attempts" section.
## Acceptance
- Test: personal decks sorted before shared; card mapping includes `ipa`, `partOfSpeech`, `usageNote`, `sourceRef` (null for legacy).
- Deck list renders weakness section only when present; due counts correct.
## Context pointers
- `openspec/changes/ielts-weakness-vocab/specs/ielts-weakness-vocab/spec.md` (Deck list surfaces weakness decks)
- `frontend/src/lib/server/flashcards.ts`
## Out of scope
- Study card visuals.
