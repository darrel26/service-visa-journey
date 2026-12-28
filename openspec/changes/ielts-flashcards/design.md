# Design

## Context

Auth, Supabase SSR client, RLS patterns and IELTS routes already exist (see `../ielts-prep-supabase/design.md`). Flashcards reuse them. Decisions below were confirmed with the user: IELTS content, SM-2 with Supabase progress, propose-only first.

## Goals / Non-Goals

- Goals: daily due-queue study loop; deterministic, testable scheduling; per-user isolation.
- Non-goals: see proposal "Out of scope".

## Decisions

### 1. Schema (repo `supabase-db`)
- `ielts_flashcard_decks(id, slug unique, title, track text check in academic|general|both, description, created_at)`.
- `ielts_flashcards(id, deck_id fk, front, back, example text null, position int)`.
- `ielts_flashcard_progress(user_id fk auth.users, card_id fk, ease numeric default 2.5, interval_days int default 0, repetitions int default 0, due_at timestamptz default now(), last_reviewed_at, primary key(user_id, card_id))`.
- RLS enabled on all three tables. Policies wrap the call as `(select auth.uid())` (cached per query, see `supabase-postgres-best-practices/references/security-rls-performance.md`).
- Decks/cards: `grant select` to `authenticated` only, `revoke all` from `anon`; no write policies (service role publishes).
- Progress: policies select/insert/update where `user_id = (select auth.uid())`; no delete. Column-level grants like `0004_security_and_dedup.sql`: insert `(user_id, card_id, ease, interval_days, repetitions, due_at, last_reviewed_at)`, update the same minus keys.
- Constraints: `ease between 1.3 and 3.0`, `interval_days between 0 and 3650`, `repetitions >= 0`.
- Indexes: `(user_id, due_at)` for the due queue; `ielts_flashcards(deck_id, position)` unique; FK index on `progress(card_id)`.
- Next migration number is `0005` (0001-0004 exist).

### 2. SM-2 as a pure function
`schedule(state, rating, now) -> state` with ratings Again(0) / Hard(3) / Good(4) / Easy(5). Again resets repetitions and sets interval 0 (due again same session), ease floor 1.3. No I/O, so it is unit-tested exhaustively and shared by server action.

### 3. Study session
Server load returns up to 20 due cards (new cards count as due, capped at 10 new per session) ordered by `due_at`. Rating posts a form action that upserts progress using `schedule()` computed server-side (the form only sends card id and rating). Writes go through the user's own session (the web container never holds the service key), so a user could in theory alter their own schedule via the Data API; this is accepted because it only affects their own progress, and the CHECK constraints bound the values. Works without JS via form actions; flip is progressive enhancement.

### 4. Content publishing
Same pattern as exams: JSON file + `publish-flashcards.ts` with `--dry-run`, validated by `validation.ts`, uses `SUPABASE_SECRET_KEY` locally only. Upsert by deck `slug` and card `(deck_id, position)` so re-publishing is idempotent.

## Risks / Trade-offs

- Card content quality is hand-authored; mitigated by validator (non-empty, length limits) not by fact checking.
- SM-2 is simple but not optimal; isolated behind one function so FSRS can replace it later.

## Migration Plan

Apply `0005` in `supabase-db` first, then deploy app. Down migration drops the three tables.
