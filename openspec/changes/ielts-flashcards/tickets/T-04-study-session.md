---
id: T-04
status: done
blocked_by: [T-03]
touches: [frontend/src/lib/server/flashcards.ts, frontend/src/lib/server/flashcards.test.ts, frontend/src/routes/ielts/flashcards/[deckId]/**]
verify: make lint && cd frontend && bun test src/lib/server/flashcards.test.ts && make build
---
## Goal
Study session at `/ielts/flashcards/[deckId]`: flip, rate Again/Hard/Good/Easy, server-side SM-2 upsert, completion state.
## Acceptance
- Queue test: max 20 cards, max 10 new, ordered by `due_at`.
- Action test: only card id and rating are used; extra ease/interval fields are ignored; progress upserted via `schedule()`.
- "All caught up" with next due date when nothing is due; Again card reappears in the session.
- Usable on mobile; works with JS disabled (form actions).
## Context pointers
- `openspec/changes/ielts-flashcards/design.md#3-study-session`
- `openspec/changes/ielts-flashcards/specs/ielts-flashcards/spec.md` (Study session, Session limits)
- `frontend/src/routes/ielts/exam/[examId]/+page.server.ts` (form action and auth pattern)
- `frontend/src/lib/ielts/flashcards/srs.ts`
## Out of scope
- New UI patterns beyond existing design tokens (see DESIGN.md).
