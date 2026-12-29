---
id: T-06
status: done
blocked_by: [T-02]
touches: [../meta-harness/projects/service-visa-journey/skills/ielts-submission-reviewer/**]
verify: make harness && grep -q vocab_cards .agents/skills/ielts-submission-reviewer/SKILL.md
---
## Goal
Reviewer skill instructs producing `vocab_cards` per skill, with a minimal-read `references/vocab-cards.md`.
## Acceptance
- `SKILL.md` routing line plus contract entry for `vocab_cards`; reference covers selection rules per skill, IPA (British, slashes, omit if unsure), example rules, max 8, no private-key copies.
- `SKILL.md` stays concise; sample JSON validates against T-02 rules.
## Context pointers
- `openspec/changes/ielts-weakness-vocab/design.md#5-writing-skill-note`
## Out of scope
- Backfill run.
