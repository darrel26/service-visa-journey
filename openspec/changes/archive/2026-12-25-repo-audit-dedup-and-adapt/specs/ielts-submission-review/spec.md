# Spec Delta

## MODIFIED Requirements

### Requirement: Cross-attempt trends and next-exam recommendation
The system SHALL compute per-skill band trends from a user's reviewed attempts scoped to the active track (keeping Academic and General Training Reading/Writing separate while sharing Listening across tracks), SHALL filter `ielts_user_attempts` strictly to submissions in stage `reviewed`, SHALL recommend one untaken published exam matching the active track and weakest skill, and SHALL preserve `?track=` on resume and next-exam links. Review publish validation SHALL verify non-empty unique `questionId` values across `item_feedback`.

#### Scenario: Recommending the next exam after a reviewed attempt
- **WHEN** a signed-in user has at least one reviewed attempt and untaken published exams exist
- **THEN** the result page and hub display their recent band trajectory and a single recommended next exam with its skill and difficulty range

#### Scenario: Recommending the next exam on the General Training track
- **WHEN** a signed-in user views a General Training submission and untaken Academic and General Training exams exist
- **THEN** `recommendNextExam` recommends only a `general` or `shared` exam and preserves `?track=general` in the link

#### Scenario: Duplicate questionId in item_feedback rejected at publish time
- **WHEN** `publish-review` receives a review payload with duplicate or missing `questionId` entries in `item_feedback`
- **THEN** validation fails before writing to Supabase
