-- IELTS Prep Hub core schema & Row Level Security (RLS)
-- Tables:
--   1. ielts_exams       - student-facing exam payloads (NO answer keys)
--   2. ielts_exam_keys   - private answer keys & grading rubrics (service_role ONLY)
--   3. ielts_submissions - user exam attempts with explicit stage lifecycle
--   4. ielts_reviews     - structured band scores & improvement feedback

create extension if not exists pgcrypto;

-- 1. Public (authenticated-readable) IELTS Exams
create table if not exists public.ielts_exams (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  topic_fingerprint text not null unique,
  title text not null,
  summary text not null default '',
  skill text not null check (skill in ('reading', 'writing', 'listening')),
  track text not null check (track in ('academic', 'general', 'shared')),
  exam_year_tag text not null default '2026-2027',
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 180),
  question_count integer not null default 0 check (question_count >= 0),
  payload jsonb not null,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_ielts_exams_skill_track_published
  on public.ielts_exams (skill, track, is_published, created_at desc);

-- 2. Private Exam Answer Keys & Rubrics (service_role ONLY; zero client policies)
create table if not exists public.ielts_exam_keys (
  exam_id uuid primary key references public.ielts_exams(id) on delete cascade,
  answer_key jsonb not null,
  rubric_notes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 3. User Exam Submissions with Explicit Review Stage Machine
-- Lifecycle: draft -> submitted -> reviewing -> reviewed
-- (Local CLI may reset reviewing -> submitted on crash recovery)
create table if not exists public.ielts_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_id uuid not null references public.ielts_exams(id) on delete restrict,
  skill text not null check (skill in ('reading', 'writing', 'listening')),
  track text not null check (track in ('academic', 'general')),
  stage text not null default 'draft' check (stage in ('draft', 'submitted', 'reviewing', 'reviewed')),
  answers jsonb not null default '{}'::jsonb,
  word_counts jsonb not null default '{}'::jsonb,
  elapsed_seconds integer not null default 0 check (elapsed_seconds >= 0),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  claimed_at timestamptz,
  reviewed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_ielts_submissions_user_updated
  on public.ielts_submissions (user_id, updated_at desc);

create index if not exists idx_ielts_submissions_stage_submitted_at
  on public.ielts_submissions (stage, submitted_at asc)
  where stage = 'submitted';

create or replace function public.set_ielts_submission_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_ielts_submissions_updated_at on public.ielts_submissions;
create trigger trg_ielts_submissions_updated_at
  before update on public.ielts_submissions
  for each row execute function public.set_ielts_submission_updated_at();

-- 4. Structured Review Results (written by local reviewer script via service_role)
create table if not exists public.ielts_reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.ielts_submissions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  overall_band numeric(2, 1) not null check (overall_band >= 0.0 and overall_band <= 9.0),
  raw_score integer check (raw_score is null or raw_score >= 0),
  max_score integer check (max_score is null or max_score > 0),
  criteria_scores jsonb not null default '{}'::jsonb,
  item_feedback jsonb not null default '[]'::jsonb,
  strengths jsonb not null default '[]'::jsonb,
  improvements jsonb not null default '[]'::jsonb,
  summary text not null,
  reviewer_meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ielts_reviews_user_created
  on public.ielts_reviews (user_id, created_at desc);

-- Data API exposure: new tables are no longer auto-exposed (Supabase changelog
-- 2026-04-28), so grant exactly what the RLS policies below allow. RLS still
-- restricts rows. ielts_exam_keys gets NO grant (service_role only).
grant select on public.ielts_exams to authenticated;
grant select, insert, update on public.ielts_submissions to authenticated;
grant select on public.ielts_reviews to authenticated;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.ielts_exams enable row level security;
alter table public.ielts_exam_keys enable row level security;
alter table public.ielts_submissions enable row level security;
alter table public.ielts_reviews enable row level security;

-- ielts_exams: authenticated users can read published exams only
drop policy if exists "Authenticated users can read published IELTS exams" on public.ielts_exams;
create policy "Authenticated users can read published IELTS exams"
  on public.ielts_exams
  for select
  to authenticated
  using (is_published = true);

-- ielts_exam_keys: intentionally NO policies for anon or authenticated.
-- Only service_role (which bypasses RLS) can read/write private answer keys.

-- ielts_submissions: strict per-user ownership and draft-only editability
drop policy if exists "Users can read own IELTS submissions" on public.ielts_submissions;
create policy "Users can read own IELTS submissions"
  on public.ielts_submissions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own draft or submitted IELTS submissions" on public.ielts_submissions;
create policy "Users can create own draft or submitted IELTS submissions"
  on public.ielts_submissions
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and stage in ('draft', 'submitted')
  );

drop policy if exists "Users can update own draft IELTS submissions only" on public.ielts_submissions;
create policy "Users can update own draft IELTS submissions only"
  on public.ielts_submissions
  for update
  to authenticated
  using (
    auth.uid() = user_id
    and stage = 'draft'
  )
  with check (
    auth.uid() = user_id
    and stage in ('draft', 'submitted')
  );

-- ielts_reviews: users can read reviews belonging to their own submissions only
drop policy if exists "Users can read own IELTS reviews" on public.ielts_reviews;
create policy "Users can read own IELTS reviews"
  on public.ielts_reviews
  for select
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.ielts_submissions s
      where s.id = ielts_reviews.submission_id
        and s.user_id = auth.uid()
    )
  );
