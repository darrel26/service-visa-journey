# Spec Delta

## Purpose

Provides an authenticated `/ielts` preparation hub supporting Academic and General Training tracks across Reading, Writing, and Listening (with Speaking marked Coming soon), 2026–2027 official exam guidance, Supabase-persisted exam submissions with explicit review lifecycle stages, and a score and improvement feedback viewer.

## ADDED Requirements

### Requirement: IELTS dashboard supports Academic and General Training tracks
The system SHALL expose an `/ielts` dashboard reachable from the primary navigation shell that allows switching between `Academic` and `General Training` tracks, defaulting to a track recommendation aligned with the user's active visa or scholarship journey.

#### Scenario: User switches between Academic and General Training
- **WHEN** an authenticated user toggles the track selector between `Academic` and `General Training` on `/ielts`
- **THEN** the system filters Reading and Writing exams and official resources to the selected track while keeping shared Listening exams available for both tracks

### Requirement: Four-skill hub activates Reading, Writing, and Listening and marks Speaking Coming soon
The system SHALL display skill cards for Reading, Writing, Listening, and Speaking on `/ielts`, allowing users to launch available exams for Reading, Writing, and Listening while rendering Speaking as explicitly disabled with a `Coming soon` badge.

#### Scenario: User views skill cards on /ielts
- **WHEN** an authenticated user opens `/ielts`
- **THEN** Reading, Writing, and Listening cards show available exam counts and entry actions, and the Speaking card displays a `Coming soon` status with no active exam launcher

### Requirement: 2026–2027 IELTS updates and official resource directory
The system SHALL display concise, verified 2026–2027 IELTS test delivery guidance (computer-delivered standard, Writing on Paper hybrid option, One Skill Retake mode-matching rule, UKVI SELT digital-only rule) alongside categorized links to official `ielts.org`, Inspera computer familiarisation simulators, British Council mock tests, Band Descriptors PDFs, and Magoosh practice tests.

#### Scenario: User browses 2026–2027 study resources
- **WHEN** a user opens the resources section on `/ielts`
- **THEN** the system displays verified external resource links filtered by skill and track alongside the 2026–2027 delivery update notes

### Requirement: Timed exam workspaces for Reading, Writing, and Listening
The system SHALL provide dedicated exam-taking views for Reading, Writing, and Listening that display a countdown timer, render the structured exam content for the chosen exam ID, allow saving work in progress as a `draft`, and allow explicit final submission.

#### Scenario: User saves a draft during a Writing exam
- **WHEN** a user edits Task 1 or Task 2 responses in a Writing exam and clicks Save Draft
- **THEN** the system persists the answers to `ielts_submissions` with stage `draft` and live word counts so the user can resume later

#### Scenario: User takes a Listening exam with audio playback
- **WHEN** a user opens a Listening exam
- **THEN** the workspace provides audio playback controls for each recording part (using stored audio media or a browser speech fallback when an audio asset URL is absent) alongside the 40-question response form

#### Scenario: User submits a completed exam
- **WHEN** a user clicks Submit Solution and confirms submission
- **THEN** the system persists the final answers to `ielts_submissions`, records `submitted_at`, transitions the submission stage to `submitted`, and locks the attempt against further edits

### Requirement: Explicit submission lifecycle stages and review feedback viewer
The system SHALL track every exam attempt with an explicit lifecycle stage (`draft`, `submitted`, `reviewing`, `reviewed`) and render the stage badge in the user's attempt history, unlocking the detailed score and improvement view once the stage reaches `reviewed`.

#### Scenario: Submitted attempt awaits local agent evaluation
- **WHEN** a user views an attempt whose stage is `submitted` or `reviewing`
- **THEN** the system shows the user's submitted answers as read-only and displays a clear pending-review status indicator

#### Scenario: Reviewed attempt displays band score and improvement guidance
- **WHEN** a submission's stage is `reviewed` and an associated `ielts_reviews` record exists
- **THEN** the system displays the overall band score, per-criterion or per-question breakdown, strengths, prioritized improvement actions, and (for Reading/Listening) item-by-item answer comparison
