---
id: T-01
status: done
blocked_by: []
touches: [../supabase-db/service-visa-journey/migrations/0005_ielts_flashcards.sql, ../supabase-db/service-visa-journey/down/0005_ielts_flashcards.down.sql]
verify: test -f ../supabase-db/service-visa-journey/migrations/0005_ielts_flashcards.sql && test -f ../supabase-db/service-visa-journey/down/0005_ielts_flashcards.down.sql && make -C ../supabase-db help
---
## Goal
Add decks, cards and per-user progress tables with RLS, grants, constraints and indexes, plus the down migration. Work happens in repo `../supabase-db`.
## Acceptance
- Three tables exist per design with RLS enabled, `(select auth.uid())` policies, anon revoked, column-level grants on progress.
- CHECK constraints on ease, interval_days, repetitions; indexes on `(user_id, due_at)`, `card_id`, unique `(deck_id, position)`.
- Down migration drops all three tables; migration applies and reverts on a local DB (use the supabase-db repo's own check, note result in commit).
## Context pointers
- `openspec/changes/ielts-flashcards/design.md#1-schema-repo-supabase-db`
- `../supabase-db/service-visa-journey/migrations/0004_security_and_dedup.sql` (grant/policy style)
- `.agents/skills/supabase-postgres-best-practices/references/security-rls-performance.md`
## Out of scope
- Any app code. Seeding card content.
