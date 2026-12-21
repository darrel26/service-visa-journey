# Proposal

## Why

The application is currently hardcoded to a single workflow (`WHV 462 Prep` for Indonesia 2026–27), with ballot dates, AUD/IDR formatting, AEST→WIB conversions, Home Affairs URLs, and 462-specific identity fields embedded directly across data files, state, and UI pages. Generalizing the app into a **Cross-Border Mobility & Applications** tracker with **Multi-Journey Workspaces** turns WHV 462 into one flagship template alongside other high-demand visas and scholarships—allowing personal/friends users to manage parallel applications (e.g., Plan A visa + Plan B scholarship) and showcasing a reusable, template-driven architecture for the portfolio before database persistence is locked in.

## What Changes

- **Template Catalog & Schema**: Extract WHV 462 into a formal `JourneyTemplate` contract and ship a curated starter catalog covering the highest-demand cross-border mobility and application flows:
  1. **Australia Work & Holiday Visa (Subclass 462 · Indonesia)** — flagship ballot + 28-day sprint template (migrated intact with zero feature regression).
  2. **LPDP Overseas Scholarship (Indonesia)** — multi-stage scholarship intake (Admin → Substantive → LoA → Pre-Departure), IDR/USD prep budget, Indonesian official documents, and `lpdp.kemenkeu.go.id` source rules.
  3. **Australia Student Visa (Subclass 500)** — fixed-intake study-abroad visa (Pre-Offer → CoE & OSHC → Lodgement Sprint → Post-Grant), AUD/IDR tuition & living proof-of-funds, and Home Affairs Subclass 500 sources.
  4. **Chevening Scholarship (UK · Global)** — globally recognized 1-year Master's scholarship (Application → Shortlist/Interview → Unconditional Offer → Visa & Departure), GBP/IDR upfront budget, and `chevening.org` sources.
  5. **Custom Journey (Blank)** — minimal configurable starter so users can build any cross-border visa, scholarship, or relocation checklist from scratch.
- **Multi-Journey Workspace Management**: Replace the single `whv462_workspace_v1` store with a multi-journey store supporting creating journeys from templates, switching the active journey from the sidebar/header, renaming, and deleting journeys, with seamless automatic migration of any existing `whv462_workspace_v1` local data into a default WHV 462 journey.
- **Template-Driven Execution Views**: Refactor all 6 core views (`Overview`, `Checklist`, `Money & FX`, `ID Check`, `Policy & Alerts`, `Settings`) to render labels, phases, gates, timezone conversions, currency pairs, document comparison columns, official source allowlists, and disclaimers dynamically from the active journey's template configuration.
- **Brand & Navigation Generalization**: Update the app shell branding from hardcoded `WHV 462 Prep` to a neutral cross-border mobility identity (with the active journey title and cycle subtitle shown in the sidebar switcher) and add a `/templates` gallery route for browsing and launching new journeys.

## Capabilities

### New Capabilities
- `journey-templates`: Defines the `JourneyTemplate` data contract, starter template catalog (AU WHV 462, LPDP, AU Student 500, Chevening UK, Custom Blank), and template-level verification grounding (`official`, `unverified`, `assumed`).
- `multi-journey-workspaces`: Defines creating, switching, renaming, deleting, and persisting multiple independent user journeys instantiated from templates, plus automatic migration of legacy `whv462_workspace_v1` state.
- `template-driven-execution`: Defines how the Overview lifecycle/countdown, Gated Checklist, Multi-Currency Money & Shortfall Tracker, Zero-PII Identity Checker, Official Policy & Alerts view, and Settings adapt dynamically to any active journey's template configuration.

### Modified Capabilities
<!-- No existing specs (ci-pipeline, production-deployment) have requirement changes. -->

## Impact

- **Data & Templates**: Replaces `src/lib/data/whv462.ts` with a generic template schema (`src/lib/templates/types.ts`), date/currency/timezone utilities (`src/lib/templates/format.ts`), and modular template definitions (`src/lib/templates/catalog.ts` + per-template files).
- **State & Persistence**: Refactors `src/lib/state/workspace.svelte.ts` into a multi-journey store (`journeys_workspace_v2` in `localStorage`) with one-way migration from `whv462_workspace_v1`.
- **UI & Routes**: Updates `src/routes/+layout.svelte`, `+page.svelte`, `checklist/+page.svelte`, `money/+page.svelte`, `id-check/+page.svelte`, `policy/+page.svelte`, and `settings/+page.svelte`; adds `src/routes/templates/+page.svelte` (Template Gallery & New Journey flow).
- **Non-Goals for This Change**: No Supabase/backend persistence changes, no public community template marketplace or user-submitted template publishing, and no LLM/AI features.
