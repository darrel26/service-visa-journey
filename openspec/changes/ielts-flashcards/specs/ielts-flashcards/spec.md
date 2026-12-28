# Spec Delta

## Purpose

Spaced-repetition IELTS flashcards inside the authenticated `/ielts` hub, with shared deck content and private per-user progress.

## ADDED Requirements

### Requirement: Deck list shows due counts
The system SHALL expose `/ielts/flashcards` listing decks (filtered by the selected track, `both` decks always shown) with the number of cards due for the current user.

#### Scenario: User with progress opens the deck list
- **WHEN** an authenticated user opens `/ielts/flashcards`
- **THEN** each deck shows total cards and due cards, where never-reviewed cards count as due

### Requirement: Study session uses SM-2 scheduling
The system SHALL present due cards one at a time (front, reveal back, rate Again/Hard/Good/Easy) and SHALL compute the next ease, interval and due date server-side using SM-2 with an ease floor of 1.3.

#### Scenario: Rating Good on a new card
- **WHEN** the user rates a never-reviewed card `Good`
- **THEN** progress is saved with repetitions 1, interval 1 day, and `due_at` one day later

#### Scenario: Rating Again resets the card
- **WHEN** the user rates a card `Again`
- **THEN** repetitions reset to 0, interval to 0 days, ease decreases (not below 1.3), and the card reappears in the same session

#### Scenario: App ignores client-supplied scheduling values
- **WHEN** the study form action receives ease, interval or due date fields
- **THEN** the action ignores them and uses only card id and rating

#### Scenario: Out-of-range values are rejected by the database
- **WHEN** a write sets ease outside 1.3-3.0 or interval outside 0-3650 days
- **THEN** the database rejects it with a constraint error

### Requirement: Session limits
The system SHALL cap a session at 20 cards, of which at most 10 are new, and show a completion state when none are due.

#### Scenario: Nothing due
- **WHEN** a user has no due cards in a deck
- **THEN** the page shows "All caught up" with the next due date

### Requirement: Progress is private; content is read-only
The system SHALL enforce RLS so users read all decks/cards but cannot write them, and can read and write only their own progress rows.

#### Scenario: Cross-user access
- **WHEN** user A queries `ielts_flashcard_progress` for user B's rows
- **THEN** zero rows are returned and writes are rejected

### Requirement: Publish tooling
The system SHALL provide `scripts/ielts/publish-flashcards.ts` that validates a deck JSON file and upserts it idempotently, with a `--dry-run` mode that writes nothing.

#### Scenario: Re-publishing the same file
- **WHEN** the same deck file is published twice
- **THEN** no duplicate decks or cards exist and existing user progress is preserved
