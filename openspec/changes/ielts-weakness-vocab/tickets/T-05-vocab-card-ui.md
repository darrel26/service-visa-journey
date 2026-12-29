---
id: T-05
status: done
blocked_by: [T-04]
touches: [frontend/src/routes/ielts/flashcards/[deckId]/**, frontend/src/lib/components/ielts/VocabCard.svelte, frontend/src/lib/ielts/flashcards/speech.ts, frontend/src/lib/ielts/flashcards/speech.test.ts]
verify: make lint && (cd frontend && bun test src/lib/ielts/flashcards/speech.test.ts) && make build
---
## Goal
Study card redesigned as a vocabulary card: term, IPA, part-of-speech pill, speaker button (browser TTS, en-GB); back with meaning, highlighted example, usage note, source chip; focus moves to next card.
## Acceptance
- `speech.ts` test: `isSpeechSupported` false without `speechSynthesis`; `speak` uses en-GB and cancels prior utterance.
- Legacy card without new fields renders with no empty placeholders; speaker hidden when unsupported; accessible label.
- Rating buttons >=44px; works with JS disabled; no `{@html}`.
## Context pointers
- `openspec/changes/ielts-weakness-vocab/design.md#4-app`
- `frontend/src/routes/ielts/flashcards/[deckId]/+page.svelte`, `DESIGN.md`
## Out of scope
- Audio files, pronunciation scoring.
