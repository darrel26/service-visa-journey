# Design

## Context

See [proposal.md](file:///Users/dionisiusdarrel/Documents/Portfolio/service-visa-journey/openspec/changes/multi-journey-templates/proposal.md) for motivation and scope.

Currently, the application is a SvelteKit 5 (`$state`, `$derived`, `$effect`) web app with 6 routes (`/`, `/checklist`, `/money`, `/id-check`, `/policy`, `/settings`), one data module ([whv462.ts](file:///Users/dionisiusdarrel/Documents/Portfolio/service-visa-journey/src/lib/data/whv462.ts)), and one `localStorage`-backed singleton store ([workspace.svelte.ts](file:///Users/dionisiusdarrel/Documents/Portfolio/service-visa-journey/src/lib/state/workspace.svelte.ts)) keyed by `whv462_workspace_v1`. All domain constants, currency formatters (`formatAud`/`formatIdr`), timezone labels (`AEST`/`WIB`), checklist gates, ID check columns, and official URLs are directly imported from `whv462.ts` across all routes.

## Goals / Non-Goals

**Goals:**
- Define a single, strongly typed `JourneyTemplate` schema that cleanly models both **Ballot + Sprint** workflows (e.g., AU WHV 462) and **Staged Intake** workflows (e.g., LPDP, AU Student 500, Chevening) plus a **Custom Blank** template.
- Support multiple concurrent, isolated user journeys in `localStorage` (`journeys_workspace_v2`) with zero-loss one-way migration from `whv462_workspace_v1`.
- Keep the existing `workspace` rune store API ergonomic for all 6 routes so UI components read derived properties off `workspace.activeJourney` and `workspace.activeTemplate` with minimal boilerplate.
- Preserve the Zero-PII architectural guarantee: raw identity strings never touch `localStorage` and are wiped whenever the active journey changes.

**Non-Goals:**
- Backend Supabase persistence or multi-user authentication (deferred to a separate change; this design keeps the serialized journey state JSON-compatible with future Postgres `jsonb` or normalized tables).
- User-published community templates or remote template fetching.
- Generic non-mobility templates (weddings, home buying, etc.) that would require a plugin engine.

## Decisions

### 1. Unified `JourneyTemplate` Schema with Two Lifecycle Modes
**Decision:** Model all templates under one `JourneyTemplate` TypeScript interface in `src/lib/templates/types.ts` using a discriminated `lifecycleMode: 'ballot_sprint' | 'staged_intake'`.

Each template defines:
- **Metadata**: `id`, `name`, `shortName`, `category` (`'visa' | 'scholarship' | 'study_abroad' | 'custom'`), `originLabel`, `destinationLabel`, `cycleLabel`, `summary`, `disclaimer`.
- **Clock & Sprint Config**: `agencyTzLabel` (e.g., `'AEST'`, `'GMT/BST'`, `'WIB'`), `localTzLabel` (default `'WIB'`), `tzNote` (e.g., `'AEST = WIB + 3h'`), `cutoffTimeLocal` (e.g., `'21:00 WIB'`), `cutoffTimeAgency` (e.g., `'00:00 AEST'`), `sprintDays` (e.g., `28` for AU 462, `30` for Student 500, `45` for Pre-Departure), `targetWindowStartDay`, `targetWindowEndDay`, `blockerAlertDay`.
- **Phases & Milestones**: `phases[]` (each with `id`, `label`, `heading`, `shortBadge`, `description`, `isSprintPhase?`, `isCompletedPhase?`), `milestones[]` (registration open/close, draw/intake dates), and `outcomeActions[]` (contextual buttons shown on Overview, e.g., `"Yes, I'm selected"` or `"Passed Admin & Substantive"`).
- **Gates & Checklist**: `gates[]` (dynamic array of `GateMeta` instead of hardcoded 4-tuple), `initialChecklist[]`, `translationGuide` (title, sourceUrl, rules[], `showTranslationFilters: boolean`).
- **Money & FX Config**: `targetCurrency` (`'AUD' | 'GBP' | 'USD' | 'JPY' | 'EUR' | string`), `homeCurrency` (`'IDR' | string`), `defaultFxHomePerTarget`, `defaultBalanceTarget`, `defaultDailySavingsTarget`, `mandatoryMinTarget`, `bufferTarget`, `complianceNote`, `referenceCosts[]`.
- **Zero-PII ID Check Config**: `idCheck.documents[]` (e.g., `{ id, label }[]`), `idCheck.fields[]` (e.g., `{ key, label, placeholder }[]`).
- **Official Sources**: `officialSources[]` (allowlisted pages), `ruleVerifications[]` (tagged `official` | `unverified` | `assumed`), `postGrantReminders[]`.

**Rationale:** A unified schema with `lifecycleMode` avoids duplicating UI views per template while still giving `ballot_sprint` (AU 462) its exact draw-unlock and 28-day sprint UX and giving `staged_intake` (LPDP, Student 500, Chevening) natural stage progression.
**Alternatives considered:**
- *Separate route sets per template type*: Rejected because it duplicates all 6 views and defeats the purpose of a template engine.
- *Arbitrary DAG workflow builder*: Over-engineered for personal/friends + portfolio scope; makes Overview UX harder to keep calm and scannable.

### 2. Multi-Journey Store Structure (`journeys_workspace_v2`)
**Decision:** Refactor `src/lib/state/workspace.svelte.ts` to store:
```ts
interface MultiJourneyStoreState {
  version: 2;
  activeJourneyId: string | null;
  journeys: JourneyInstance[];
}
```
Each `JourneyInstance` stores `id`, `templateId`, `title`, `createdAtIso`, `phase`, `previousPhase`, `triggerDateIso` (replaces `selectionDateIso`), `simulatedTodayIso`, `unlockControlsEarly`, `checklist`, `money` (generic `currentBalance`, `fxHomePerTarget`, `dailySavings`, `mandatoryMin`, `bufferTarget`, `targetDateIso`, plus currency overrides for custom templates), `idVerification`, `notifications`, and `monitorPages`.

**Rationale:** Keeping `workspace.activeJourney` and `workspace.activeTemplate` as Svelte 5 `$derived` getters lets every route read reactive state cleanly without prop-drilling or URL-param churn (all existing routes `/`, `/checklist`, `/money`, `/id-check`, `/policy`, `/settings` keep working identically, plus a new `/templates` route).
**Alternatives considered:**
- *Journey ID in URL (`/j/[id]/checklist`)*: Adds routing complexity across all links and breaks existing bookmarks; can be layered on later if shareable URLs are ever needed.

### 3. Currency & Date Formatting Utilities
**Decision:** Replace `formatAud`/`formatIdr` with `formatCurrency(amount: number, currencyCode: string)` in `src/lib/templates/format.ts` using `Intl.NumberFormat` with clean currency-specific decimal rules (0 decimals for `IDR`/`JPY`, 2 decimals for `AUD`/`GBP`/`USD`/`EUR`).

**Rationale:** Works cleanly across all 5 starter templates and any user-entered currency code in the Custom Blank template.

### 4. Zero-PII Lifecycle on Journey Switch
**Decision:** In `src/routes/id-check/+page.svelte`, key the ephemeral form state by `workspace.activeJourney?.id` via `$effect` so switching journeys immediately resets all in-memory document records and rebuilds columns from `workspace.activeTemplate.idCheck`.

**Rationale:** Prevents accidental visual carryover of sensitive identity inputs from one journey to another while keeping zero PII in `localStorage`.

### 5. Starter Template Catalog Organization
**Decision:** Place templates under `src/lib/templates/`:
- `types.ts` — Core `JourneyTemplate` & `JourneyInstance` types
- `format.ts` — Deterministic date math, sprint date computation, and `formatCurrency`
- `au-whv-462.ts` — Migrated verbatim from `whv462.ts`
- `lpdp-scholarship.ts` — LPDP Overseas Scholarship (Indonesia)
- `au-student-500.ts` — Australia Student Visa (Subclass 500)
- `chevening-uk.ts` — Chevening Scholarship (UK · Global)
- `custom-blank.ts` — Minimal configurable starter
- `catalog.ts` — Exports `TEMPLATE_CATALOG` and `getTemplateById(id)`

**Rationale:** Small, self-contained files make adding a 6th template (e.g., Canada IEC, NZ WHV, Japan SSW) a single-file addition with zero UI changes.

## Risks / Trade-offs

- **[Template Accuracy Drift]** Non-462 templates (LPDP, AU Student 500, Chevening) have annual date and fee updates → **Mitigation:** Mark any cycle-specific dates or indicative fee/threshold figures explicitly as `unverified` or `assumed` with direct links to official agency portals (`lpdp.kemenkeu.go.id`, `immi.homeaffairs.gov.au`, `chevening.org`), matching the app's strict source-grounding principle.
- **[Legacy `localStorage` Schema Breakage]** Existing users with `whv462_workspace_v1` could lose saved progress → **Mitigation:** Run an automatic, non-destructive migration on store initialization when `journeys_workspace_v2` is absent and `whv462_workspace_v1` is present; keep `whv462_workspace_v1` readable as a fallback until v2 saves cleanly.
- **[Empty State When All Journeys Deleted]** Routes like `/checklist` or `/money` assume an active journey exists → **Mitigation:** Provide a clean guard/empty-state banner linking to `/templates` (and auto-redirect or prompt when `activeJourney` is `null`) so no route ever throws a null-reference error.

## Migration Plan

1. Introduce `src/lib/templates/` alongside existing code without breaking build.
2. Refactor `src/lib/state/workspace.svelte.ts` to `journeys_workspace_v2` with automatic migration from `whv462_workspace_v1` (mapping `selectionDateIso` → `triggerDateIso`, `currentBalanceAud` → `currentBalance`, `fxIdrPerAud` → `fxHomePerTarget`, etc.).
3. Update `+layout.svelte`, the 6 existing routes, and add `/templates`.
4. Remove obsolete `src/lib/data/whv462.ts` once all imports are migrated.
5. Verify via `bun run check` and `bun run build` plus manual walkthrough of legacy migration, switching journeys, creating each template, and Zero-PII clear-on-switch.
