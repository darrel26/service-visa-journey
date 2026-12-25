# Spec Delta

## ADDED Requirements

### Requirement: Submitted and in-review exam filtering with duplicate-submission prevention
The IELTS Practice Hub (`/ielts`) SHALL filter `Available Exams` by default to show untaken exams and active drafts (`Available`), SHALL provide status filter pills (`Available`, `In review`, `Completed`, `All`), SHALL label active-draft exam cards with `Resume draft`, and SHALL offer `Retake exam` only once a previous attempt has reached stage `reviewed`. Navigating to `/ielts/exam/[examId]` while a `submitted` or `reviewing` submission exists for that exam SHALL redirect to `/ielts/submissions/[submissionId]`. Server persistence and a database partial unique index SHALL prevent duplicate active `draft` or `submitted`/`reviewing` rows per `(user_id, exam_id)`, and final submission SHALL cancel/await in-flight autosave and guard against double-submit.

#### Scenario: User submits an exam and returns to /ielts
- **WHEN** a user has a `submitted` or `reviewing` attempt for Exam A and opens `/ielts`
- **THEN** Exam A is hidden from the default `Available` list and appears under the `In review` filter with a `View submission` link

#### Scenario: User opens /ielts/exam/[examId] directly while an attempt is queued
- **WHEN** a user navigates directly to `/ielts/exam/[examId]` while an attempt for that exam is in stage `submitted` or `reviewing`
- **THEN** the server redirects to `/ielts/submissions/[activeSubmissionId]` without creating a new draft or duplicate submission

#### Scenario: User retakes a reviewed exam
- **WHEN** a user's previous attempt for Exam A is in stage `reviewed` and the user selects the `Completed` or `All` filter
- **THEN** Exam A displays a `Retake exam` action that starts a fresh attempt

### Requirement: Countdown expiry handling with optional untimed practice mode
The exam workspace SHALL announce remaining time via an `aria-live="polite"` region at 5 minutes, 1 minute, and `00:00`. By default (timed mode), reaching `00:00` SHALL automatically submit the exam. Users SHALL be able to toggle an `Untimed / allow overtime` practice mode that keeps inputs editable past `00:00` with a visible overtime counter.

#### Scenario: Timed exam reaches 00:00
- **WHEN** a user in default timed mode reaches `00:00`
- **THEN** the workspace announces time expiry and triggers final submission automatically

#### Scenario: Practice mode with overtime enabled
- **WHEN** a user enables `Untimed / allow overtime` and the countdown passes `00:00`
- **THEN** inputs remain editable and the header displays elapsed overtime

### Requirement: Reliable per-part Listening audio, private signed URLs, and offline answer recovery
The exam workspace SHALL key `ListeningAudioPlayer` per part so playing Part 1 in Exam mode never locks Parts 2–4, SHALL speak Web Speech API `scriptSegments` sequentially with cleanup on part switch or unmount, and SHALL mint short-lived signed URLs in `loadExamSession` for private `ielts-audio` storage paths (paired with `render-audio.ts --upload`). Client crash recovery SHALL restore saved `answers` from `localStorage` when newer than server state, debounce keystroke serialization, and clear local draft state on final submit.

#### Scenario: Switching from Listening Part 1 to Part 2 in Exam mode
- **WHEN** a candidate finishes playing Part 1 in `Exam (1x)` mode and switches to Part 2
- **THEN** Part 2 audio is unlocked and playable once, and any active Part 1 TTS speech stops immediately

#### Scenario: Reloading after typing answers offline
- **WHEN** a candidate types answers while offline and reloads the exam page
- **THEN** the locally backed-up `answers` are restored into the form without data loss

### Requirement: Rich question groups, multi-select, complete Writing visuals, and touch/ARIA compliance
The exam workspace SHALL render `questionGroups` (shared options, instructions, templates), multi-select `multiple_choice` (`maxSelections > 1` using checkboxes), and `'pie_chart'` and `'map'` Writing Task 1 visuals (with Y-axis ticks, non-color-only series patterns, and an `sr-only` data table). `PassagePane` highlighting SHALL preserve selection on touch taps (`onpointerdown`) and compute exact `Range` offsets. All exam `tablist`s, the confirm-submit modal, `NotesDrawer`, and mobile `ExamHeader` controls SHALL implement full WAI-ARIA roles, labels, and focus trapping.

#### Scenario: Answering a multi-select Reading question
- **WHEN** a Reading question specifies `maxSelections: 2`
- **THEN** the renderer presents checkboxes capped at 2 selections instead of single-choice radio buttons

#### Scenario: Highlighting passage text on a touch device
- **WHEN** a user selects text in a Reading passage on mobile Safari or Android Chrome and taps `Highlight selection`
- **THEN** the exact selected occurrence is highlighted without collapsing the selection before the click runs
