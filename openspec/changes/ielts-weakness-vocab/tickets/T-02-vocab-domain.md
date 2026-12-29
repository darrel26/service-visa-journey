---
id: T-02
status: done
blocked_by: []
touches: [frontend/src/lib/ielts/flashcards/types.ts, frontend/src/lib/ielts/flashcards/validation.ts, frontend/src/lib/ielts/flashcards/validation.test.ts, frontend/src/lib/ielts/flashcards/vocab.ts, frontend/src/lib/ielts/flashcards/vocab.test.ts]
verify: make lint && cd frontend && bun test src/lib/ielts/flashcards
---
## Goal
Optional card fields (`ipa`, `partOfSpeech`, `usageNote`, `sourceRef`) in types, and a pure `validateVocabCards` plus a `highlightTerm(example, term)` helper.
## Acceptance
- Tests: rejects empty term/meaning/example, example without term (inflected stem allowed), bad IPA, HTML/angle placeholders, more than 8 cards, >=16-char private-key copy.
- `highlightTerm` returns safe text segments (no HTML strings) with the match flagged.
- Existing flashcard tests still pass.
## Context pointers
- `openspec/changes/ielts-weakness-vocab/design.md#3-review-json-contract-vocab_cards`
- `frontend/src/lib/ielts/validation.ts` (HTML regex, leak scan)
## Out of scope
- Publishing, UI.
