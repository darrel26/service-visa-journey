verdict: pass

Base: 2e07c61..HEAD (frontend). Two independent reviews (spec fidelity, standards/safety).

## Blocking (file:line, why)
- none

## Non-blocking
1. [FIXED] Double-click / two tabs on a never-reviewed card: second insert hits PK violation (23505) -> 500. `server/flashcards.ts` saveProgress/reviewCard. Fix: retry as update on 23505; disable rating buttons while submitting (`[deckId]/+page.svelte`).
2. [FIXED] Non-UUID `deckId`/`card_id` raises Postgres 22P02 -> 500 instead of 404/400. Add a UUID check in loadStudySession/reviewCard.
3. Session cap (20 / 10 new) applies per page load, not per whole session; deck-list due count includes all new cards while a session serves at most 10. Accept for MVP or add a daily new-card counter.
4. Study page `error(401)` vs list page silent empty when logged out: align with neighbouring routes (hooks already redirect unauthenticated users).
5. [PARTLY FIXED: buttons disabled while submitting, aria-live added] A11y/mobile: Flashcards link on /ielts is text-xs with no touch target; "Study now" link ~32px tall; move focus to new card after review; aria-live on "N left".
6. `src/lib/ielts/flashcards/*` use relative imports; prefer `#lib/` there.
7. Untested: DB CHECKs and RLS cross-user (need real Postgres; run migrate-up/down locally), the page action itself, Again at ease floor.
8. Not in diff: AGENTS.md script line lives in meta-harness (symlink); commit it there. Starter decks were not requested by a spec requirement but by T-05; fine.

## Repeated finding?
- Ticket gate listed untracked new dirs as one path (needed `git add` first). Propose: make `ticket-gate.sh` use `git status --porcelain -uall` (fix in meta-harness).
- Gate cannot diff cross-repo `touches` (T-01). Propose: gate accepts `touches` outside the repo and skips the diff for them.
