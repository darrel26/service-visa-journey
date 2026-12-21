# Spec Delta

## Purpose

Defines how the core execution views dynamically adapt their phases, gates, currencies, timezones, identity checks, and policy monitors to the active journey's template configuration rather than hardcoded WHV 462 assumptions.

## ADDED Requirements

### Requirement: Dynamic lifecycle phases, draw/stage triggers, and sprint countdowns
The Overview view SHALL render the active journey's phase heading, timeline milestones, phase-transition controls, and countdown clock from the active journey's template configuration. For `ballot_sprint` templates, the Overview SHALL support draw-outcome triggers and N-day sprint countdowns with target-early windows and late-blocker warnings; for `staged_intake` templates, the Overview SHALL support stage-progression triggers (e.g., advancing through selection stages or rolling over to next intake) and countdowns to the next active deadline.

#### Scenario: Viewing Overview for a ballot_sprint journey
- **WHEN** the active journey uses a `ballot_sprint` template (such as AU WHV 462)
- **THEN** the Overview displays the ballot registration/selection timeline, date-unlocked outcome controls, and the N-day sprint command center with agency-to-local timezone cutoff labels

#### Scenario: Viewing Overview for a staged_intake journey
- **WHEN** the active journey uses a `staged_intake` template (such as LPDP or Chevening)
- **THEN** the Overview displays the template's stage progression controls and countdown to the active stage deadline without WHV-specific ballot wording

### Requirement: Template-driven gated checklist and compliance guidance
The Checklist view SHALL group items by the active journey's configured gates, display optional local-language document terms (`localTerm`) when present, show gate due dates during an active sprint, and render the template's document/translation compliance guide (hiding or adapting translation-specific filters when a template marks translation guidance as optional).

#### Scenario: Adding a custom item in a non-462 journey
- **WHEN** a user adds a custom checklist item while viewing an LPDP or Chevening journey
- **THEN** the new item is assigned to one of that journey's gates and linked to that journey's primary official source URL rather than a hardcoded Home Affairs URL

### Requirement: Multi-currency financial runway and shortfall tracker
The Money & FX view SHALL dynamically format balances, projections, mandatory minimums, buffer targets, and reference cost breakdowns using the active journey's `targetCurrency` and `homeCurrency` codes and FX rate, and SHALL display the template's financial compliance note.

#### Scenario: Tracking GBP/IDR in a Chevening journey
- **WHEN** the active journey is a Chevening Scholarship journey configured with `GBP` and `IDR`
- **THEN** the Money & FX view allows toggling input between `GBP` and `IDR`, formats all metrics and shortfall banners in `GBP` and `IDR`, and displays Chevening-relevant upfront/settlement reference costs

### Requirement: Template-configured Zero-PII identity consistency checker
The Identity Consistency Checker SHALL render the document columns and comparison fields defined by the active journey's template (for example, `Passport`, `KTP`, `Ballot Reg.`, `Visa App.` for AU WHV 462; `Passport`, `KTP`, `Transcript`, `LoA / Portal` for LPDP). Typed identity values SHALL remain strictly in ephemeral component memory and SHALL NEVER be written to browser storage or sent to any server; only a boolean `verifiedMatch` and verification timestamp may be persisted per journey. Switching journeys SHALL clear all in-memory identity inputs immediately.

#### Scenario: Switching journeys clears ephemeral PII inputs
- **WHEN** a user enters identity values in the ID Check view and switches to another journey
- **THEN** all in-memory identity inputs are immediately cleared and the newly active journey's document columns and fields are displayed

### Requirement: Template-scoped official policy monitor, alerts, and disclaimer
The Policy & Alerts view SHALL display the active journey's allowlisted official source pages, rule verification table (`official`, `unverified`, `assumed`), and timezone-paired alert schedule. The navigation shell and Settings view SHALL display the active journey's unofficial-tool disclaimer and configurable journey parameters (name, phase, milestone/trigger date, early control unlock, and currency/FX defaults).

#### Scenario: Checking official sources for an active journey
- **WHEN** a user clicks "Check Now" on the Policy & Alerts view
- **THEN** the system updates the last-checked timestamps only for the active journey's allowlisted official source pages
