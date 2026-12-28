---
id: T-02
status: done
blocked_by: []
touches: [frontend/src/lib/ielts/flashcards/**]
verify: make lint && cd frontend && bun test src/lib/ielts/flashcards
---
## Goal
Pure domain layer: types, validators for deck JSON, and the SM-2 `schedule(state, rating, now)` function.
## Acceptance
- Tests: new+Good gives repetitions 1, interval 1 day; Again resets and sets interval 0; Hard/Easy adjust ease; ease never below 1.3 nor above 3.0; interval growth on repeated Good.
- Validator rejects empty front/back, oversize text, duplicate positions, bad track.
## Context pointers
- `openspec/changes/ielts-flashcards/design.md#2-sm-2-as-a-pure-function`
- `openspec/changes/ielts-flashcards/specs/ielts-flashcards/spec.md`
- `frontend/src/lib/ielts/validation.ts` (validator style)
## Out of scope
- DB access, UI, publishing.
