# Spec Delta

## ADDED Requirements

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
