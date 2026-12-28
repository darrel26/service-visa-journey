---
id: T-03
status: done
blocked_by: [T-01, T-02]
touches: [frontend/src/lib/server/flashcards.ts, frontend/src/lib/server/flashcards.test.ts, frontend/src/routes/ielts/flashcards/+page.server.ts, frontend/src/routes/ielts/flashcards/+page.svelte, frontend/src/routes/ielts/+page.svelte]
verify: make lint && cd frontend && bun test src/lib/server/flashcards.test.ts
---
## Goal
Server module plus the `/ielts/flashcards` deck list showing total and due counts (new cards count as due), reachable from `/ielts`.
## Acceptance
- Test (fake client): due count includes never-reviewed cards and cards with `due_at <= now`.
- Track filter: `both` decks always shown.
- `/ielts` links to flashcards; `make lint` passes.
## Context pointers
- `openspec/changes/ielts-flashcards/specs/ielts-flashcards/spec.md` (Deck list requirement)
- `frontend/src/lib/server/ielts.ts` and `ielts.test.ts` (server module and fake-client style)
- `frontend/src/routes/ielts/+page.server.ts`
## Out of scope
- Study session route, review writes (T-04).
