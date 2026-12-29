verdict: pass

## Blocking
- FIXED: `frontend/src/lib/server/ielts-vocab-publish.ts:118-121` — replaced `LooseSupabase` (`any`) with `SupabaseClient` from `@supabase/supabase-js`.

## Non-blocking
- FIXED: `frontend/src/routes/ielts/flashcards/+page.svelte` — conditionally bound `aria-labelledby="shared-heading"` and fixed `{#snippet deckGrid}` indentation.
- FIXED: `frontend/src/lib/ielts/flashcards/vocab.ts` — trimmed strings in `field()` so stored `front` matches the trimmed dedup key and DB index `lower(front)`.
- FIXED: `frontend/src/lib/ielts/flashcards/vocab.ts` & `scripts/ielts/publish-review.ts` — switched cross-folder relative imports to `#lib/<path>.ts`.
- `frontend/src/lib/server/ielts-vocab-publish.ts:86-114`: `listDeckTerms` + plain `insert` is non-atomic under concurrent CLI runs (safe sequentially).
- `0006_ielts_weakness_vocab.sql:25,49-51`: `source_submission_id on delete set null` removes deleted-submission cards from the partial unique index (app-level dedup still covers them).
- Untested runtime surfaces: live `0006` migration & cross-user RLS check (blocked by sandbox), `publish-review.ts` CLI `--dry-run` test, and Svelte component tests.

## Repeated finding?
- Relative imports instead of `#lib/<path>.ts` appeared in both `ielts-flashcards` and `ielts-weakness-vocab`. Propose a grep gate in `make lint` rejecting `../` across `src/lib/` subdirectories and `../../src/lib/` from `scripts/`, plus a no-`any` check (`: any`, `as any`, `no-explicit-any`) in `frontend/src/`.
