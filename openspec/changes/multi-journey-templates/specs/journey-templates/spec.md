# Spec Delta

## Purpose

Defines the template catalog and contract for cross-border mobility and application journeys so users can start structured preparation workspaces for high-demand visas, scholarships, or custom pathways without hardcoding a single program into the application.

## ADDED Requirements

### Requirement: Starter template catalog covers high-demand cross-border pathways
The system SHALL provide a built-in template catalog containing at least five selectable templates:
1. Australia Work & Holiday Visa (Subclass 462 · Indonesia)
2. LPDP Overseas Scholarship (Indonesia)
3. Australia Student Visa (Subclass 500)
4. Chevening Scholarship (UK · Global)
5. Custom Journey (Blank)

Each template SHALL expose metadata including its name, category (`visa`, `scholarship`, `study_abroad`, or `custom`), origin/destination summary, lifecycle pattern (`ballot_sprint` or `staged_intake`), default currencies, timezone pair, and unofficial-tool disclaimer.

#### Scenario: Browsing the template gallery
- **WHEN** a user opens the Templates view
- **THEN** the system displays all five starter templates with their category badge, destination summary, lifecycle summary, and an action to start a new journey from each template

#### Scenario: Filtering templates by category
- **WHEN** a user selects a category filter (such as All, Visa, Scholarship, or Custom)
- **THEN** the system displays only templates matching that category

### Requirement: Australia WHV 462 template preserves full domain parity
The Australia Work & Holiday Visa (Subclass 462 · Indonesia) template SHALL preserve all existing domain rules, including the 2026–27 ballot schedule, 28-day sprint gates (Day 0–7, Day 8–14, Day 15–21, Day 25–27 target before Day 28 hard cliff), AEST→WIB timezone conversion (`AEST = WIB + 3h`), 11-item Indonesian-to-English checklist with Home Affairs translation compliance rules, AUD/IDR financial targets (AUD 5,840 mandatory minimum and AUD 6,500 buffer), and the 3 allowlisted Home Affairs official URLs with `official`, `unverified`, and `assumed` verification markers.

#### Scenario: Creating a journey from the AU WHV 462 template
- **WHEN** a user creates a new journey using the Australia WHV 462 template
- **THEN** the resulting journey contains all 11 pre-seeded checklist items, 4 sprint gates, 3 allowlisted Home Affairs source pages, AUD/IDR currency defaults, and AEST→WIB deadline labeling

### Requirement: Templates enforce source grounding and verification transparency
Every non-blank template SHALL include at least one allowlisted official primary source URL and explicit verification statuses (`official`, `unverified`, or `assumed`) on its checklist items and rule verification entries. Unconfirmed thresholds, dates, or policy claims SHALL NEVER be presented as verified official facts.

#### Scenario: Viewing an unverified or assumed rule in a non-462 template
- **WHEN** a user opens a journey created from LPDP, Australia Student Visa 500, or Chevening
- **THEN** every rule or date that is not directly confirmed from an official primary source displays an explicit `UNVERIFIED` or `ASSUMED` badge alongside its official reference link

### Requirement: Custom blank template supports user-defined journeys
The Custom Journey (Blank) template SHALL allow a user to create a new journey with customizable title, target/home currency codes, timezone labels, and sprint duration, initialized with an editable starter gate structure and empty/minimal checklist so they can model any cross-border application.

#### Scenario: Creating a custom blank journey
- **WHEN** a user selects the Custom Journey template, enters a journey title (e.g., "Japan SSW 2027") and currency pair (e.g., `JPY` / `IDR`), and confirms creation
- **THEN** the system creates and activates the new journey with those configured labels and allows adding custom checklist items and notes
