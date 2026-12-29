# Spec Delta

## Purpose

Personal vocabulary flashcards generated from a learner's reviewed Reading, Writing and Listening attempts, with meaning, usage and pronunciation.

## ADDED Requirements

### Requirement: Reviews may carry vocabulary cards
The review publisher SHALL accept an optional `vocab_cards` array (max 8) and SHALL reject cards that have empty `term`/`meaning`/`example`, an `example` not containing the term, a malformed `ipa`, HTML or angle-bracket placeholders, or a >=16-char verbatim copy of the private key.

#### Scenario: Valid cards are published
- **WHEN** a review with valid `vocab_cards` is published for a submission
- **THEN** the cards are stored in the owner's personal deck for that skill, created if missing

#### Scenario: Invalid card blocks publish
- **WHEN** a card's example does not contain its term
- **THEN** `--dry-run` reports an error and nothing is written

#### Scenario: Re-publishing is idempotent
- **WHEN** the same review is published twice
- **THEN** no duplicate cards are created and existing SM-2 progress is unchanged

### Requirement: Personal decks are private
The system SHALL show a personal deck and its cards only to its owner; shared decks stay visible to all authenticated users; users SHALL NOT be able to write decks or cards.

#### Scenario: Another user cannot read a personal deck
- **WHEN** user B queries user A's personal deck or its cards
- **THEN** no rows are returned

### Requirement: Deck list surfaces weakness decks
The `/ielts/flashcards` list SHALL show the user's personal decks first, labelled by skill, with due counts.

#### Scenario: User with a Reading weakness deck
- **WHEN** the user opens the deck list
- **THEN** "My Reading weaknesses" appears above shared decks with its due count

### Requirement: Vocabulary card content
The study card SHALL show the term, part of speech and IPA (when present) on the front, and meaning, example with the term highlighted, usage note (when present) and source reference (when present) on the back. Shared-deck cards without the new fields SHALL still render.

#### Scenario: Card with all fields
- **WHEN** a personal card is revealed
- **THEN** meaning, highlighted example, usage note and source chip are visible

#### Scenario: Legacy card without new fields
- **WHEN** a shared card has no IPA or usage note
- **THEN** it renders without empty placeholders

### Requirement: Pronunciation playback
The system SHALL provide a speaker button that pronounces the term with browser speech synthesis (British English), and SHALL hide it when unsupported while still showing IPA text.

#### Scenario: Browser supports TTS
- **WHEN** the user presses the speaker button
- **THEN** the term is spoken and the button has an accessible label

#### Scenario: Browser lacks TTS
- **WHEN** `speechSynthesis` is unavailable
- **THEN** the button is not rendered and the card remains usable

### Requirement: Reviewer skill produces weakness cards
The reviewer skill SHALL instruct generating `vocab_cards` from missed Reading keywords, misspelt/misheard Listening answers and weak Writing word choices, prioritising words tied to lost marks, and omitting `ipa` when unsure.

#### Scenario: Reading submission with vocabulary misses
- **WHEN** the reviewer grades a Reading attempt with vocabulary-caused misses
- **THEN** the review JSON includes cards for those words, each with `source_ref` such as `Q14`
