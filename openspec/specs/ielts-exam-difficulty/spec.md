# ielts-exam-difficulty Specification

## Purpose

Defines the difficulty tag that every IELTS exam carries, so that authors assign it consistently and users can see how demanding an exam is before and after taking it.

## Requirements

### Requirement: Every exam carries a difficulty tag
The system SHALL store a difficulty tag on every published exam, expressed as a target band range in 0.5 steps (for example `5.5-6.5`), with the lower bound not above the upper bound and both between 4.0 and 9.0.

#### Scenario: Publishing an exam with a valid tag
- **WHEN** the owner publishes an exam bundle whose difficulty is `6.0-7.0`
- **THEN** the exam is stored with that range and appears in the exam list with it

#### Scenario: Publishing an exam without a tag
- **WHEN** the owner publishes a bundle that has no difficulty or a malformed one such as `7.0-5.5` or `6.2-7.0`
- **THEN** validation fails with an error naming the difficulty field and nothing is inserted

### Requirement: Existing exams are backfilled
The system SHALL assign a default difficulty tag to exams published before this change, without altering their payloads or answer keys.

#### Scenario: Migrating existing exams
- **WHEN** the difficulty migration is applied to a database containing exams without a tag
- **THEN** each of those exams has the default tag and remains published and answerable

### Requirement: Difficulty is visible to users
The system SHALL show an exam's difficulty tag on its card in the exam list and in the exam workspace header.

#### Scenario: Viewing the exam list
- **WHEN** a signed-in user opens `/ielts`
- **THEN** each exam card shows its difficulty range next to its skill and track

### Requirement: Builder assigns difficulty at authoring time
The `ielts-exam-builder` skill SHALL require the agent to choose a difficulty range for each exam it drafts and to state in the bundle's `rubric_notes` the features that justify it.

#### Scenario: Drafting an exam
- **WHEN** the agent drafts an exam bundle
- **THEN** the bundle includes a difficulty range and a short justification, and the dry-run publish succeeds only if both are present

### Requirement: Band 7.0-9.0 cognitive-trait authoring criteria
When an exam bundle declares `difficulty.min >= 7.0`, `rubric_notes` SHALL tag item-level cognitive difficulty traits (such as `cross_paragraph_inference`, `heavy_paraphrase`, `close_distractor`, `writer_attitude`, or `negation_trap`), and `check-fidelity` SHALL enforce minimum trait coverage before publishing.

#### Scenario: Drafting a Band 7.5-8.5 Reading exam without high-band traits
- **WHEN** `check-fidelity` checks a Reading bundle tagged `7.5-8.5` whose `rubric_notes` omit cognitive difficulty traits or fail the minimum high-band item threshold
- **THEN** `check-fidelity` fails with an error explaining the missing Band 7-9 trait requirements

### Requirement: Empirical difficulty recalibration report from reviewed attempts
The authoring CLI SHALL provide a read-only recalibration report (`calibrate-difficulty`) that computes per-exam median achieved band, interquartile band spread (p25–p75), and per-item pass rates once an exam reaches a configurable minimum sample size (default 15 reviewed attempts), flagging exams whose empirical median diverges from their authored difficulty range by `>= 1.0` band without mutating `difficulty_min`/`difficulty_max` automatically.

#### Scenario: Exam empirical median diverges from authored tag
- **WHEN** `calibrate-difficulty` runs on an exam tagged `6.0-7.0` with 18 reviewed attempts whose median achieved band is `5.0`
- **THEN** the report flags the exam as under-tagged (`empirical_median: 5.0`, `authored: 6.0-7.0`) and outputs the hardest item IDs for owner review without automatically altering the database
