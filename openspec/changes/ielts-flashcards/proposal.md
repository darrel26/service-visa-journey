# Proposal

## Why

The IELTS hub (`/ielts`) covers timed exams and reviews but has no way to build the vocabulary and writing/reading patterns that move band scores between attempts. Flashcards with spaced repetition give applicants a short daily practice loop that fits between exams.

## What Changes

- Add `ielts_flashcard_decks`, `ielts_flashcards` (shared content, read-only to users) and `ielts_flashcard_progress` (per-user SM-2 state, RLS-owned) in `supabase-db/service-visa-journey` migration `0005_ielts_flashcards.sql` (+ down).
- Add pure SM-2 scheduling module `src/lib/ielts/flashcards/srs.ts` and validators/types, fully unit-tested.
- Add server module `src/lib/server/flashcards.ts` (fetch due cards, record a review).
- Add `/ielts/flashcards` (deck list with due counts) and `/ielts/flashcards/[deckId]` (study session: flip, rate Again/Hard/Good/Easy).
- Add a Flashcards entry on the `/ielts` dashboard.
- Add Bun script `scripts/ielts/publish-flashcards.ts` to publish decks from a JSON file (service key, local only), with a starter deck set (Academic word list, Writing Task 2 linkers, Listening spelling traps).

## Capabilities

### New Capabilities
- `ielts-flashcards`: decks, SM-2 scheduling, study session UI, per-user progress, publish tooling.

### Modified Capabilities
<!-- None: /ielts only gains a nav link. -->

## Out of scope

- User-created cards or decks.
- AI/LLM generated cards (MVP has no AI).
- Audio/pronunciation cards and Speaking.
- Flashcards for visa/scholarship facts.
- Reminders or notifications for due cards.
- Offline mode.

## Impact

- **Cross-repo**: DB ticket in `supabase-db` blocks all app tickets.
- **App**: `src/lib/ielts/flashcards/`, `src/lib/server/flashcards.ts`, `src/routes/ielts/flashcards/**`, `src/routes/ielts/+page.svelte`, `scripts/ielts/`.
- No new dependencies. No change to container budget or `/healthz`.
