# ielts-exam-workspace Specification

## Purpose

Provides a distraction-free, computer-delivered IELTS exam workspace and an action-first result review experience that adhere strictly to `DESIGN.md` tokens, Single-Border rules, and WCAG 2.1 AA accessibility standards.

## Requirements

### Requirement: Full-width focus mode on the exam route
The system SHALL hide the persistent `268px` navigation sidebar and mobile bottom tab bar while a user is on `/ielts/exam/[examId]`, replacing them with a compact sticky exam header containing a clear `Back to IELTS Hub` exit, exam title, difficulty badge, timer, autosave status, and submit action.

#### Scenario: Entering an exam on desktop
- **WHEN** a signed-in user navigates to `/ielts/exam/[examId]` on a desktop viewport (`>= 1024px`)
- **THEN** the main app sidebar is hidden and the exam workspace spans the full viewport width

### Requirement: Background autosave with local crash recovery
The exam workspace SHALL persist draft answers in the background without triggering a full-page reload (debounced after edits and on blur), SHALL mirror unsaved edits to `localStorage` keyed by exam and submission ID, and SHALL display a live save status indicator (`Saving...`, `Saved <time>`, or `Saved locally — offline`).

#### Scenario: Typing answers without losing scroll or tab position
- **WHEN** a user answers questions on Passage 2 and waits for autosave or clicks `Save draft`
- **THEN** answers persist to Supabase in the background while the active passage tab, scroll position, and keyboard focus remain intact

#### Scenario: Network interruption during exam
- **WHEN** a background draft save fails due to network loss
- **THEN** the workspace preserves answers in `localStorage`, announces `Saved locally — offline`, and retries when connectivity returns

### Requirement: Exam navigation, flagging, passage highlighting, and notes
The exam workspace SHALL provide a bottom question navigator strip showing answered, unanswered, and flagged states per question, a flag-for-review toggle on every question, client-side passage text highlighting, a collapsible scratchpad notes drawer, and keyboard shortcuts (`Alt+N`, `Alt+P`, `Alt+F`, `Esc`).

#### Scenario: Flagging and jumping to a question
- **WHEN** a user flags Q16 for review and later clicks `16` in the bottom question navigator strip
- **THEN** the workspace switches to the containing passage/part if needed, scrolls Q16 into view, and moves focus to Q16's input

### Requirement: Mobile single-scroll split and WCAG AA touch targets
On viewports narrower than `1024px`, the Reading workspace SHALL render a sticky `Passage | Questions` segmented toggle so only one pane scrolls at a time (preventing nested vertical scroll traps). All interactive controls on exam and result pages SHALL maintain at least `44x44px` touch targets on touch/mobile layouts (or meet WCAG 2.5.8 spacing) and `>= 4.5:1` text contrast.

#### Scenario: Taking a Reading exam on mobile (390x844)
- **WHEN** a user opens a Reading exam on a `390px` viewport
- **THEN** they can switch between the passage and questions via the sticky segmented control with zero horizontal overflow and no nested dual-scroll trap

### Requirement: Action-first result screen with inline essay comments and live pending state
The result screen (`/ielts/submissions/[submissionId]`) SHALL display the overall band, criteria scores, and trend at a glance, followed immediately by the Top 3 priority suggestions (showing original, rewrite, reason, and practice drill), followed by tabbed views for `Mistakes by Type`, `Essay with Inline Comments` (for Writing), and `All Items`. When a submission is in stage `submitted` or `reviewing`, the page SHALL show elapsed wait time and a polite `Check status` refresh control.

#### Scenario: Viewing a reviewed Writing submission
- **WHEN** a user opens a reviewed Writing submission with structured `suggestions`
- **THEN** the Top 3 priority suggestions appear above the tabs, and the `Essay with Inline Comments` tab highlights each referenced sentence alongside its numbered comment card

#### Scenario: Viewing a submission still awaiting review
- **WHEN** a user opens a submission in stage `submitted` or `reviewing`
- **THEN** the page displays the pipeline stage, elapsed wait time, and a `Check status` button that re-fetches review status without losing scroll context

### Requirement: Design system Single-Border and restraint compliance
All IELTS pages (`/ielts`, `/ielts/exam/[examId]`, `/ielts/submissions/[submissionId]`) SHALL adhere to `DESIGN.md`: no nested bordered cards (use `divide-y` inside surface cards), no eyebrow pills above headings, `JetBrains Mono` `.tabular` numerals for timers/bands/scores, and Teal Action (`#0f766e`) reserved strictly for interactive controls.

#### Scenario: Auditing IELTS UI against DESIGN.md
- **WHEN** the IELTS hub, exam, and result routes are audited
- **THEN** no bordered card is nested inside another bordered card, no eyebrow pill sits above `<h1>`, and all text sizes respect the `0.75rem` minimum floor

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
