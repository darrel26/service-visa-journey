# Tasks

## 1. Database (repo `supabase-db`, blocks everything else)

- [ ] 1.1 Add `service-visa-journey/migrations/0005_ielts_flashcards.sql` and `down/0005_ielts_flashcards.down.sql` for the three tables, indexes and RLS per design (explicit grants, `(select auth.uid())` policies, CHECK constraints, FK indexes); verify with the repo's migration check and an RLS cross-user test

## 2. Domain logic

- [ ] 2.1 Add `src/lib/ielts/flashcards/types.ts`, `validation.ts` and tests; verify with `bun test`
- [ ] 2.2 Add `src/lib/ielts/flashcards/srs.ts` (`schedule`) with tests covering new/Good/Hard/Easy/Again, ease floor, interval growth; verify with `bun test`

## 3. Server and UI

- [ ] 3.1 Add `src/lib/server/flashcards.ts` (list decks with due counts, build session queue with limits, record review) with tests using a fake client
- [ ] 3.2 Add `/ielts/flashcards` deck list route and a link from `/ielts`; verify `make lint`
- [ ] 3.3 Add `/ielts/flashcards/[deckId]` study session (flip, 4 rating buttons, completion state, mobile-friendly); verify `make lint` and `make build`

## 4. Content tooling

- [ ] 4.1 Add `scripts/ielts/publish-flashcards.ts` (`--dry-run`, idempotent upsert) and three starter deck JSON files under `scripts/ielts/flashcard-decks/`; verify dry-run output and double publish

## 5. Wrap-up

- [ ] 5.1 Update `AGENTS.md` scripts list and `PRD.md` section 4.1; run `make verify`
