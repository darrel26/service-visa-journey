# Proposal

## Why

`ielts-flashcards` ships hand-authored shared decks. The learner's real gaps are in their own Reading, Writing and Listening attempts: misread keywords, misspelt answers, weak or repeated word choices. Turning those gaps into personal vocabulary cards (meaning, usage, pronunciation) closes the loop between exam review and daily practice.

## What Changes

- **Reviewer skill** (`meta-harness/projects/service-visa-journey/skills/ielts-submission-reviewer`): after grading, the reviewer also emits `vocab_cards[]` in the review JSON (max 8 per submission). Sources per skill:
  - Reading: key words in the passage that caused a missed item (`errorCause` vocab/paraphrase).
  - Listening: misspelt or misheard answers (word, correct spelling, trap).
  - Writing: weak, repeated or wrong-collocation words from `suggestions[].original` with a better target word.
- **Card shape**: `term`, `part_of_speech`, `meaning` (plain English), `ipa`, `example` (original sentence, not copied from the private key), `usage_note` (collocations or register), `source_skill`, optional `source_ref` (question number or task id).
- **Publish**: `publish-review.ts` validates `vocab_cards` and writes them as personal cards for the submission's user, idempotent by `(user, source_submission, term)`.
- **Schema** (`supabase-db` migration `0006`): extend decks with nullable `owner_user_id` and `skill`; extend `ielts_flashcards` with nullable `ipa`, `part_of_speech`, `usage_note`, `source_submission_id`. Personal decks: one per user per skill ("My Reading/Writing/Listening weaknesses"). Existing SM-2 progress table is reused unchanged.
- **App**: deck list shows "My weaknesses" decks first; study card is redesigned as a vocabulary card (term large, IPA, part of speech, speaker button using browser `speechSynthesis` on the front; meaning, example with the term highlighted, usage note on the back), styled after the Dribbble "vocabulary card" references (big word, soft card, pill tags, clear rating row).
- Existing shared decks keep working: new fields are optional.

## Capabilities

### New Capabilities
- `ielts-weakness-vocab`: personal weakness cards from reviewed attempts, vocabulary card UI, pronunciation.

### Modified Capabilities
- `ielts-flashcards`: deck visibility (own decks), card fields, card UI.
- Reviewer contract: review JSON gains optional `vocab_cards`.

## Out of scope

- Runtime LLM calls from the web app (generation happens in the reviewer skill only).
- Recorded audio or pronunciation scoring; pronunciation is IPA text plus browser TTS.
- Manual card creation/editing by users, deleting cards.
- Backfilling reviews published before this change (can be a follow-up run of the skill).
- Speaking skill.

## Impact

- **Cross-repo**: `supabase-db` migration `0006` (ask-first: schema); `meta-harness` skill + `references/vocab-cards.md`.
- **App**: `src/lib/ielts/flashcards/*`, `src/lib/server/flashcards.ts`, `scripts/ielts/publish-review.ts` + validation, `src/routes/ielts/flashcards/**`.
- No new dependencies. Browser TTS is a progressive enhancement (button hidden when unsupported).
- **Risk**: LLM-written IPA/meaning can be wrong; mitigated by validator shape checks, a "report" is out of scope, and the skill rule to omit `ipa` when unsure.
