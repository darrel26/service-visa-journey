# Design

## Context

Reviews are produced by an agent (skill `ielts-submission-reviewer`) and published with `scripts/ielts/publish-review.ts`, which already validates the JSON and scans for private-key leaks. Flashcards (change `ielts-flashcards`) have decks, cards and SM-2 progress with RLS. Decisions confirmed with the user: generation lives in the reviewer skill; browser TTS for pronunciation; one personal deck per skill; propose only.

## Decisions

### 1. Generation in the reviewer, not the web app
No runtime LLM, no new dependency or key in the container. The reviewer already has full context (answers, key, errors). It writes `vocab_cards` into `<id>.review.json`; `publish-review.ts --dry-run` validates shape, the live run also runs the leak scanner over card text and then upserts cards.

### 2. Schema (`0006_ielts_weakness_vocab.sql`, + down)
- `ielts_flashcard_decks`: add `owner_user_id uuid null references auth.users on delete cascade`, `skill text null check in reading|writing|listening`. Unique partial index `(owner_user_id, skill) where owner_user_id is not null`. Existing `slug` stays unique; personal slug is `weak-<skill>-<owner uuid>`.
- `ielts_flashcards`: add nullable `ipa text`, `part_of_speech text`, `usage_note text`, `source_submission_id uuid references ielts_submissions on delete set null`, `source_ref text`. Unique partial index `(deck_id, lower(front)) where source_submission_id is not null` for idempotent re-publish. Length CHECKs on new columns.
- RLS: replace deck/card select policies with `owner_user_id is null or owner_user_id = (select auth.uid())` (cards via deck join using an indexed `deck_id`). Still no user write policies; only the service role inserts personal cards. Index on `owner_user_id` and `source_submission_id` (FK indexes).
- `position` for personal cards: next integer in deck, computed by the publisher.
- Progress table unchanged (card_id FK works for personal cards).

### 3. Review JSON contract (`vocab_cards`)
Optional array, max 8: `{term, part_of_speech, meaning, ipa?, example, usage_note?, source_ref?}`. Rules: term 1-60 chars; meaning 1-200; example 1-240 and must contain the term (case-insensitive, inflection allowed via stem prefix check); `ipa` matches `^/[^/]{1,80}/$`; no HTML or angle-bracket placeholders (same regex as other fields); no >=16-char verbatim copy from the private key. Skill prioritises by ROI: words tied to missed items first, then Writing `suggestions`. Dedup against terms the user already has in that deck (publisher skips existing, never overwrites progress).

### 4. App
- `server/flashcards.ts`: `listDecks` returns own personal decks first (badge "From your {skill} attempts", count of new cards); card select includes new columns.
- Types and `validation.ts` get the optional fields; the shared-deck publisher is unchanged.
- UI: study card becomes a vocabulary card. Front: term (display size), IPA, part-of-speech pill, speaker button. Back: meaning, example with the term in `<mark>`, usage note, source chip ("Reading Q14"). Rating row stays 4 buttons with 44px targets. Keep existing `<details>` flip and no-JS form action; add focus move to the next card (closes an earlier review item).
- Pronunciation: `speechSynthesis.speak(new SpeechSynthesisUtterance(term))` with `lang = 'en-GB'`, hidden if `'speechSynthesis' in window` is false; IPA shown as text regardless.
- Visual reference: dribbble.com/search/vocabulary-card (login-gated/anti-bot, so not scraped). Direction taken from the user's description: large word, soft rounded card, small pill tags, generous spacing; use existing Tailwind/design tokens, no new assets.

### 5. Writing-skill note
In the skill add `references/vocab-cards.md` (selection rules, IPA conventions: British, slashes, omit if unsure; example rules) and a short routing line in `SKILL.md` to keep it minimal-read.

## Risks / Trade-offs

- LLM-authored IPA/meaning may be wrong; mitigated by shape validation, "omit ipa when unsure", and text-only pronunciation fallback.
- Cards appear only after a review is published (async by design).
- Per-user deck per skill grows unbounded; mitigated by max 8 per submission and dedup.

## Migration Plan

Apply `0006` (additive, nullable columns) then deploy app, then update the skill. Down migration drops new columns/indexes and restores policies (personal decks/cards deleted first).
