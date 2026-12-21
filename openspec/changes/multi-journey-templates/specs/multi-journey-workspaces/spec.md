# Spec Delta

## Purpose

Enables users to create, switch between, rename, delete, and persist multiple independent application journeys instantiated from templates, while automatically migrating existing single-workspace WHV 462 users without data loss.

## ADDED Requirements

### Requirement: Users can maintain multiple independent journeys
The system SHALL allow a user to create and persist multiple independent journeys simultaneously, where each journey maintains its own phase, milestone dates, checklist completion states and custom items, financial balances and targets, Zero-PII verification timestamp, notification preferences, and official source check timestamps.

#### Scenario: Running parallel journeys without state leakage
- **WHEN** a user has both an "Australia WHV 462" journey and an "LPDP Scholarship" journey, and marks a checklist item complete or updates savings in the LPDP journey
- **THEN** switching back to the "Australia WHV 462" journey shows its original checklist progress and savings completely unchanged

### Requirement: Active journey switcher in navigation shell
The system SHALL display the active journey's title and cycle/subtitle in the primary navigation shell and provide a switcher allowing the user to switch between existing journeys or navigate directly to create a new journey from a template.

#### Scenario: Switching the active journey from the sidebar
- **WHEN** a user selects a different journey from the navigation switcher
- **THEN** the system immediately updates the active journey context across Overview, Checklist, Money & FX, ID Check, Policy & Alerts, and Settings, and persists the selected active journey across page reloads

### Requirement: Journey lifecycle management (create, rename, delete, reset)
The system SHALL allow users to create a new journey from any template (with an optional custom name), rename an existing journey, reset a journey to its template defaults, and delete a journey. If the user deletes the currently active journey, the system SHALL activate another remaining journey, or direct the user to the Templates gallery if no journeys remain.

#### Scenario: Deleting the active journey when another journey exists
- **WHEN** a user deletes the currently active journey while at least one other journey exists
- **THEN** the deleted journey is removed from persistent storage and the system automatically switches to another remaining journey

#### Scenario: Deleting the last remaining journey
- **WHEN** a user deletes their only remaining journey
- **THEN** the system clears the deleted journey and presents the Templates gallery so the user can start a new journey

### Requirement: Automatic migration from legacy single-workspace storage
On first load, if legacy `whv462_workspace_v1` data exists in browser storage and no multi-journey state exists yet, the system SHALL automatically migrate that legacy workspace into an active Australia WHV 462 journey without losing checklist progress, phase, selection date, money inputs, or ID verification timestamp. If neither legacy nor multi-journey state exists, the system SHALL initialize a default Australia WHV 462 journey so first-time visitors land in a ready-to-explore workspace.

#### Scenario: Existing WHV 462 user upgrades to multi-journey app
- **WHEN** a user with saved progress under `whv462_workspace_v1` loads the updated application
- **THEN** their existing checklist statuses, phase, savings, and notification settings are preserved inside an active "Australia WHV 462" journey in the new multi-journey store

#### Scenario: First-time visitor opens the application
- **WHEN** a user with empty browser storage opens the application
- **THEN** the system seeds a default Australia WHV 462 journey as the active workspace while allowing them to add more journeys from `/templates`
