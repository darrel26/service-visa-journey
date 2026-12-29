# Tasks

## 1. Database (repo `supabase-db`, blocks app tickets)

- [ ] 1.1 Add `0006_ielts_weakness_vocab.sql` + down: new nullable columns, partial unique indexes, FK indexes, CHECKs, owner-aware select policies (`(select auth.uid())`); verify with migrate dry-run and a cross-user RLS test

## 2. Domain logic

- [ ] 2.1 Extend `types.ts`/`validation.ts` with optional card fields and a `validateVocabCards` (term in example, IPA format, HTML/leak rules) + tests

## 3. Publisher

- [ ] 3.1 Extend `scripts/ielts/publish-review.ts` to validate `vocab_cards` (dry-run) and upsert personal deck/cards idempotently, skipping existing terms; tests with fake store

## 4. Server and UI

- [ ] 4.1 Update `server/flashcards.ts` (own decks first, new columns) + tests
- [ ] 4.2 Redesign study card as vocabulary card with speaker button, highlighted example, source chip, focus move; deck list weakness section; verify `make lint` and `make build`

## 5. Harness skill (repo `meta-harness`)

- [ ] 5.1 Add `references/vocab-cards.md` and routing line + contract section in `ielts-submission-reviewer/SKILL.md`; run `make harness`
