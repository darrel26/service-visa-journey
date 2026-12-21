---
version: 1
slug: "src-routes-page-svelte"
primary_target: "src/routes/+page.svelte"
related_targets: ["src/routes/checklist/+page.svelte","src/routes/money/+page.svelte","src/routes/id-check/+page.svelte","src/routes/policy/+page.svelte","src/routes/templates/+page.svelte","src/routes/settings/+page.svelte"]
---

# Workspace Surface Brief

- **Scope:** Authenticated multi-view personal workspace (`src/routes/+page.svelte`, `/checklist`, `/money`, `/id-check`, `/policy`, `/templates`, `/settings`) plus first-run onboarding welcome flow and animated spotlight product tour.
- **Mode:** Operate (code-led)
- **Audience:** Indonesian cross-border visa & scholarship applicants (WHV 462, LPDP, Student 500, Chevening, Custom) running Plan A / Plan B journeys on desktop and mobile.
- **Job:** Eliminate journey confusion by guiding first-time users from a 2-step welcome flow into a warm, plain-language workspace where every page explains its purpose, offers a collapsible "How this works" guide, and provides an interactive spotlight product tour.
- **Proof:** Synchronized local/agency cutoffs (`21:00 WIB / 00:00 AEST`), official portal links with persistent change alerts, deterministic multi-currency runway math, and client-side zero-PII identity comparison.
- **Constraints:** Bun + SvelteKit 5 + Tailwind CSS v4 + shadcn-svelte primitives (`bits-ui`, `tailwind-variants`, `tw-animate-css`), local-first state, zero PII persisted, English UI with inline Indonesian official terms (`KTP`, `SKCK`, `Akta Kelahiran`, `Ijazah`).
- **Open decisions:** Final deployment hostname and optional email backend reminders in v1.0.

## Direction contract

- **THESIS:** A warm, plain-language consumer workspace modeled on Wise and Monzo clarity—soft-cornered white cards on a warm stone ground with one vibrant teal action color reserved strictly for clickable actions—refusing cold bureaucratic tables and unlabeled dashboards.
- **OWN-WORLD:** Warm stone canvas (`#F6F5F1`), pure white soft-cornered cards (`#FFFFFF`, `16px` radius, `1px` warm border `#E5E2D9`), deep warm charcoal ink (`#1C1917`), muted stone secondary ink (`#57534E`), vibrant teal (`#0F766E`) strictly for actionable controls, semantic emerald (`#15803D`), amber (`#B45309`), and crimson (`#B91C1C`) for verified/conditional/shortfall states, set in Figtree with JetBrains Mono tabular numerals.
- **STORY:** A brand-new visitor lands on a focused 2-step welcome screen (pick template → 3-field quick setup), enters Overview where a 5-stage progress strip and one prominent "Next step" card show exactly what to do, and can launch a smooth spotlight product tour or toggle "How this works" guides on any page.
- **FIRST VIEWPORT:** Grouped left navigation rail (`Your journey`, `Verify`, `Workspace`) with active journey switcher and persistent `? Guide & tour` trigger; main column opens with a plain-English page title + 1-line purpose, collapsible `How this works` 3-step panel, horizontal stage strip, and a 2-column layout pairing the prioritized Next Step + numbered tasks on the left with Financial Runway and inline-editable Milestones on the right.
- **FORM:** Warm Consumer App (`digital-design-canon-warm-consumer-app-surface`, challenger chosen by user), seed:879de1dc697e9bd5.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
