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
