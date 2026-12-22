# Spec Delta

## Purpose

Provides repo-local agent skills and Bun CLI scripts so the repository owner can generate unique 2026–2027 IELTS exams into Supabase and batch-review user submissions strictly in the `submitted` stage from their local workstation without running LLM APIs in production.

## ADDED Requirements

### Requirement: Exam Builder skill generates unique exams per generation
The system SHALL provide an `ielts-exam-builder` skill and accompanying CLI publish script that generates a unique IELTS exam package for a requested skill (`writing`, `reading`, or `listening`) and track (`academic` or `general`), validates its schema and uniqueness against existing exams in Supabase, and publishes the public exam payload to `ielts_exams` and the private answer key/rubric to `ielts_exam_keys`.

#### Scenario: Generating a unique Academic Reading exam
- **WHEN** the owner invokes the exam builder workflow for `reading` + `academic`
- **THEN** the tooling checks existing exam slugs/topics in `ielts_exams`, rejects duplicate topics or slugs, validates the 2026–2027 exam JSON schema, inserts the student-facing exam into `ielts_exams`, and stores the answer key and explanations in `ielts_exam_keys`

#### Scenario: Generating a Listening exam with audio script
- **WHEN** the owner invokes the exam builder workflow for `listening`
- **THEN** the generated package includes 4-part structured audio transcripts, optional uploaded audio URLs in Supabase Storage, 40 questions in `ielts_exams`, and exact accepted answers in `ielts_exam_keys`

### Requirement: Submission Reviewer skill scans only submitted attempts
The system SHALL provide an `ielts-submission-reviewer` skill and accompanying CLI script that queries `ielts_submissions` exclusively for rows with stage `submitted`, atomically claims each row by updating its stage to `reviewing`, fetches the matching exam and private `ielts_exam_keys` record, and exposes the bundle for agent evaluation.

#### Scenario: Scanning for pending submissions ignores draft, reviewing, and reviewed rows
- **WHEN** the owner runs the reviewer scan command against Supabase
- **THEN** the script returns only submissions whose stage is `submitted` and leaves `draft`, `reviewing`, and `reviewed` rows untouched

#### Scenario: Claiming a submission prevents duplicate reviews
- **WHEN** the reviewer script claims a `submitted` submission for evaluation
- **THEN** it transitions that row's stage from `submitted` to `reviewing` using a conditional update (`WHERE stage = 'submitted'`) so concurrent runs cannot double-process it

### Requirement: Reviewer publishes structured band scores and marks submission reviewed
The system SHALL provide a CLI publish command used by the `ielts-submission-reviewer` skill that validates the structured review output (overall band 0.0–9.0 in 0.5 increments, skill-specific criterion scores or item-by-item accuracy, strengths, and concrete improvement steps), writes it to `ielts_reviews`, and updates the parent `ielts_submissions` stage to `reviewed`.

#### Scenario: Publishing a completed Writing review
- **WHEN** the owner/agent submits a validated Writing review JSON containing Task Achievement/Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy, overall band, and revision suggestions
- **THEN** the script inserts or upserts the record into `ielts_reviews` and transitions the submission stage from `reviewing` to `reviewed`

#### Scenario: Recovering from an interrupted review
- **WHEN** a local review run fails or is aborted before publishing
- **THEN** the CLI provides a safe reset action to move a stuck `reviewing` submission back to `submitted` without losing the user's answers
