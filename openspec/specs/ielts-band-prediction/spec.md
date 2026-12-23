# ielts-band-prediction Specification

## Purpose

Gives each user a predicted IELTS band built from their own reviewed attempts, so they can see their level per skill, how complete that picture is, and how far they are from a target band.

## Requirements

### Requirement: Per-skill estimates from reviewed attempts
The system SHALL compute for each user one estimate per available skill (Reading, Writing, Listening) from that user's reviewed attempts only, presented as a band range in 0.5 steps and a state of `none`, `provisional`, or `established`.

#### Scenario: One reviewed attempt
- **WHEN** a user has exactly one reviewed Reading attempt on their active track
- **THEN** the Reading estimate is `provisional` and shows a range around that attempt's band

#### Scenario: Three or more reviewed attempts
- **WHEN** a user has three or more reviewed attempts for a skill
- **THEN** that estimate is `established` and its range is no wider than the provisional range

#### Scenario: Unreviewed attempts do not count
- **WHEN** a user's only Listening attempt is in stage `submitted` or `reviewing`
- **THEN** the Listening estimate is `none` and the page shows the skill as pending review

### Requirement: Placement progress for new users
The system SHALL treat a user as placed only when each available skill has at least one reviewed attempt, on any exam the user chose, and SHALL show placement progress until then.

#### Scenario: New user with no attempts
- **WHEN** a new user opens `/ielts`
- **THEN** no predicted band is shown and the page states how many skills still need one reviewed exam

#### Scenario: Any exam counts
- **WHEN** a user's first reviewed Writing attempt is on an exam they picked freely
- **THEN** it counts toward placement without requiring a designated placement exam

### Requirement: Track-specific Reading and Writing estimates
The system SHALL keep Reading and Writing estimates separately for Academic and General Training, and SHALL share Listening estimates across tracks.

#### Scenario: Switching track
- **WHEN** a user with Academic Reading and Writing estimates switches to General Training
- **THEN** the General Training Reading and Writing estimates start at `none` and the Listening estimate is unchanged

### Requirement: Overall band is provisional until Speaking exists
The system SHALL show an overall band as the mean of the available skill estimates rounded to the nearest 0.5, labelled provisional while Speaking has no estimate, and SHALL show Speaking as "Coming soon".

#### Scenario: Three skills estimated
- **WHEN** a user has estimates for Reading, Writing and Listening and Speaking is not yet available
- **THEN** the overall band is shown with a provisional label and Speaking shows "Coming soon"

#### Scenario: Skill still missing
- **WHEN** one available skill has no estimate
- **THEN** no overall band is shown

### Requirement: Difficulty widens the range, not the number
The system SHALL use the unadjusted reviewed band as the estimate and SHALL widen the range and show a caveat when an attempt came from an exam whose difficulty range does not include that band.

#### Scenario: Result far above the exam's difficulty
- **WHEN** a user scores 7.5 on an exam tagged `5.0-6.0`
- **THEN** the estimate range is wider than for an in-range result and the page notes that the exam may overstate the user's level, because an easier exam can lift a score

### Requirement: Prediction is labelled as an estimate
The system SHALL label the prediction as an indicative estimate and SHALL NOT present it as an official IELTS result.

#### Scenario: Viewing the prediction
- **WHEN** the prediction is displayed
- **THEN** the page includes text stating it is an estimate based on practice exams

### Requirement: Target band and gap
The system SHALL let a user set an optional target overall band and SHALL show the gap between the predicted overall band and that target.

#### Scenario: Target above prediction
- **WHEN** a user sets a target of 7.0 and the provisional overall band is 6.0
- **THEN** the page shows a gap of 1.0 band

#### Scenario: No target set
- **WHEN** the user has not set a target
- **THEN** no gap is shown and the page offers to set one

### Requirement: Users see only their own prediction
The system SHALL derive each estimate only from rows the requesting user owns.

#### Scenario: Two users
- **WHEN** user A requests their prediction
- **THEN** no review, submission, or estimate belonging to user B is returned
