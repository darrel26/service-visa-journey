---
id: T-01
status: done
blocked_by: []
touches: [../supabase-db/service-visa-journey/migrations/0006_ielts_weakness_vocab.sql, ../supabase-db/service-visa-journey/migrations/down/0006_ielts_weakness_vocab.down.sql]
verify: cd ../supabase-db && make migrate-up PROJECT=service-visa-journey DRY_RUN=1
---
## Goal
Additive migration `0006` for personal decks and vocabulary card fields, with owner-aware RLS, plus a down migration.
## Acceptance
- Dry-run lists `0006` and applies cleanly after `0005`.
- New columns nullable; CHECKs on lengths and `skill`; partial unique indexes `(owner_user_id, skill)` and `(deck_id, lower(front)) where source_submission_id is not null`; FK indexes present.
- Select policies use `(select auth.uid())`: user B cannot read user A's personal deck or cards; shared decks still visible; no user write grants.
- Down migration deletes personal rows, drops new columns/indexes, restores 0005 policies.
## Context pointers
- `openspec/changes/ielts-weakness-vocab/design.md#2-schema`
- `../supabase-db/service-visa-journey/migrations/0005_ielts_flashcards.sql`, `0004_security_and_dedup.sql`
## Out of scope
- App code; backfill.
