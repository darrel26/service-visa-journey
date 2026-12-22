-- Down for 0001_ielts_core.sql — DESTRUCTIVE: drops all IELTS tables/data.
-- Not picked up by `supabase db push` (no valid timestamp prefix use it manually,
-- see docs/supabase-migrations.md). Reverse order of creation; policies/trigger
-- function/indexes are dropped with their tables/function.

drop trigger if exists trg_ielts_submissions_updated_at on public.ielts_submissions;
drop function if exists public.set_ielts_submission_updated_at();
drop table if exists public.ielts_reviews;
drop table if exists public.ielts_submissions;
drop table if exists public.ielts_exam_keys;
drop table if exists public.ielts_exams;
-- pgcrypto extension intentionally left in place (shared, harmless).
