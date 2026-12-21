# Tasks

## 1. Template Schema & Formatting Utilities

- [x] 1.1 Create `src/lib/templates/types.ts` defining `JourneyTemplate`, `JourneyInstance`, `LifecycleMode`, `GateMeta`, `ChecklistItem`, `MoneyConfig`, `IdCheckConfig`, `OfficialSourcePage`, and `RuleVerificationItem`, and verify TypeScript compilation via `bun run check`.
- [x] 1.2 Create `src/lib/templates/format.ts` with deterministic date utilities (`addDaysIso`, `daysBetweenIso`, `formatShortDate`, `computeSprintWindow`) and generic `formatCurrency(amount, currencyCode)` supporting `AUD`, `IDR`, `GBP`, `USD`, `JPY`, `EUR`, and custom codes; verify with `bun run check`.

## 2. Starter Template Catalog

- [x] 2.1 Migrate all existing WHV 462 data into `src/lib/templates/au-whv-462.ts` preserving exact parity (2026–27 ballot schedule, 4 sprint gates, 11 checklist items, AUD/IDR targets, Home Affairs translation guide, 3 allowlisted URLs, and 5 rule verifications) and verify all fields conform to `JourneyTemplate` via `bun run check`.
- [x] 2.2 Create `src/lib/templates/lpdp-scholarship.ts` (LPDP Overseas Scholarship · Indonesia, `staged_intake`, IDR/USD prep budget, Indonesian official documents, `lpdp.kemenkeu.go.id` sources with `unverified`/`assumed` tags where indicative) and verify via `bun run check`.
- [x] 2.3 Create `src/lib/templates/au-student-500.ts` (Australia Student Visa Subclass 500, `staged_intake`, AUD/IDR tuition & living proof-of-funds, CoE/OSHC/GS checklist, Home Affairs Subclass 500 sources) and verify via `bun run check`.
- [x] 2.4 Create `src/lib/templates/chevening-uk.ts` (Chevening Scholarship · UK Global, `staged_intake`, GBP/IDR upfront budget, essays/references/unconditional offer checklist, `chevening.org` sources) and verify via `bun run check`.
- [x] 2.5 Create `src/lib/templates/custom-blank.ts` (Custom Journey Blank starter with configurable title, currencies, timezone, and sprint length) and `src/lib/templates/catalog.ts` exporting `TEMPLATE_CATALOG`, `DEFAULT_TEMPLATE_ID`, and `getTemplateById`; verify via `bun run check`.

## 3. Multi-Journey Workspace Store & Legacy Migration

- [x] 3.1 Refactor `src/lib/state/workspace.svelte.ts` to manage `journeys_workspace_v2` (`activeJourneyId`, `journeys[]`) with methods for `createJourneyFromTemplate`, `setActiveJourney`, `renameJourney`, `deleteJourney`, `resetActiveJourney`, and reactive getters (`activeJourney`, `activeTemplate`, `sprintDates`, `projectedBalance`, `mandatoryShortfall`, `bufferShortfall`); verify via `bun run check`.
- [x] 3.2 Implement automatic one-way migration in `workspace.svelte.ts` that converts existing `whv462_workspace_v1` data into an active `au-whv-462-id` journey when `journeys_workspace_v2` does not yet exist, and seeds a default `au-whv-462-id` journey when storage is empty; verify by testing both empty storage and pre-seeded `whv462_workspace_v1` payloads in the browser or unit test.

## 4. Navigation Shell & Template Gallery

- [x] 4.1 Update `src/routes/+layout.svelte` to replace hardcoded `WHV 462 Prep` branding with a neutral cross-border mobility shell, add an active journey switcher (desktop sidebar + mobile menu), add a `/templates` nav link, and render the active journey's disclaimer dynamically; verify visually and via `bun run check`.
- [x] 4.2 Create `src/routes/templates/+page.svelte` implementing the Template Gallery with category filters (`All`, `Visa`, `Scholarship`, `Study Abroad`, `Custom`), template cards displaying destination/lifecycle/currency metadata, and a creation flow (including custom title and currency/sprint options for the Custom Blank template) that activates the newly created journey and navigates to `/`; verify creating each of the 5 templates works end-to-end.

## 5. Template-Driven Execution Views

- [x] 5.1 Refactor `src/routes/+page.svelte` (Overview) to render phase headings, milestones, draw/stage outcome controls (`ballot_sprint` vs `staged_intake`), countdown clocks, timezone labels, savings summary, and empty-state prompt (if no active journey) from `workspace.activeJourney` and `workspace.activeTemplate`; verify across both `au-whv-462-id` and `lpdp-scholarship-id`.
- [x] 5.2 Refactor `src/routes/checklist/+page.svelte` to render dynamic template gates, `localTerm` subtitles, gate due dates, template-specific compliance/translation guide (with conditional translation filters), and custom item creation linked to the active template's primary source URL; verify adding and toggling items in two different journeys remains isolated.
- [x] 5.3 Refactor `src/routes/money/+page.svelte` to use dynamic `targetCurrency` / `homeCurrency` toggles, `formatCurrency`, template-defined `referenceCosts`, and template `complianceNote`; verify AUD/IDR on AU 462 and GBP/IDR on Chevening render accurately.
- [x] 5.4 Refactor `src/routes/id-check/+page.svelte` to render document columns and fields from `workspace.activeTemplate.idCheck`, persist only `verifiedMatch` + timestamp per journey, and immediately clear all ephemeral in-memory inputs whenever `workspace.activeJourney?.id` changes; verify switching journeys wipes typed inputs and nothing sensitive is written to `localStorage`.
- [x] 5.5 Refactor `src/routes/policy/+page.svelte` and `src/routes/settings/+page.svelte` to render the active journey's allowlisted official sources, rule verification badges, timezone-paired alert schedule, phase selector, journey rename, reset-to-template, and delete-journey controls (including deleting the last journey gracefully); verify all controls work without errors.

## 6. Cleanup & Integration Verification

- [x] 6.1 Remove obsolete `src/lib/data/whv462.ts` after confirming zero remaining imports across `src/`, and run `bun run check && bun run build` to verify clean typechecking and production bundle build.
- [x] 6.2 Run an end-to-end manual verification covering: (a) legacy `whv462_workspace_v1` migration, (b) running parallel AU WHV 462 + LPDP + Chevening + Custom journeys with state isolation, (c) Zero-PII input wipe on journey switch, and (d) deleting active and last journeys cleanly.
