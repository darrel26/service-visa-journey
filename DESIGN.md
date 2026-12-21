---
name: Mobility Prep
description: Warm, plain-language cross-border visa & scholarship workspace built with shadcn-svelte, custom tokens, first-run onboarding, and an animated spotlight product tour.
world: "digital-design-canon-warm-consumer-app-surface"
colors:
  warm-stone-canvas: "#f6f5f1"
  card-white: "#ffffff"
  warm-sand-secondary: "#efede6"
  warm-border: "#e5e2d9"
  warm-border-strong: "#d4cfc3"
  charcoal-ink: "#1c1917"
  stone-muted-ink: "#57534e"
  teal-action: "#0f766e"
  teal-action-hover: "#0d5f59"
  teal-tint: "#e6f4f1"
  teal-border: "#99f6e4"
  emerald-ok: "#15803d"
  emerald-ok-tint: "#ecfdf3"
  amber-warn: "#b45309"
  amber-warn-tint: "#fffbeb"
  crimson-danger: "#b91c1c"
  crimson-danger-tint: "#fef2f2"
typography:
  headline:
    fontFamily: "Figtree, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
  title:
    fontFamily: "Figtree, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
  body:
    fontFamily: "Figtree, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
  label:
    fontFamily: "Figtree, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
  mono-data:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
rounded:
  sm: "10px"
  md: "12px"
  lg: "16px"
  pill: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.teal-action}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-outline:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.charcoal-ink}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  surface-card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.charcoal-ink}"
    rounded: "{rounded.lg}"
    padding: "20px 24px"
  status-pill:
    backgroundColor: "{colors.emerald-ok-tint}"
    textColor: "{colors.emerald-ok}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  nav-item-active:
    backgroundColor: "{colors.teal-tint}"
    textColor: "{colors.teal-action}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
---

# Design System: Mobility Prep

## Overview
**Creative North Star: "Warm Consumer Clarity"**
Mobility Prep pairs Wise and Monzo consumer warmth with `shadcn-svelte` precision so visa and scholarship applicants never feel lost. Soft-cornered white cards rest on a warm stone canvas, plain-language page intros and collapsible 3-step guides orient new users, and one vibrant teal marks every clickable action.

## Colors
- **Primary:** Teal Action (`#0f766e`), Hover (`#0d5f59`), Tint (`#e6f4f1`) — strictly for interactive controls, active nav, and tour highlights.
- **Neutral:** Warm Stone Canvas (`#f6f5f1`), Card White (`#ffffff`), Sand Secondary (`#efede6`), Warm Borders (`#e5e2d9` / `#d4cfc3`), Charcoal Ink (`#1c1917`), Muted Ink (`#57534e`).
- **Semantic:** Emerald OK (`#15803d`), Amber Warn (`#b45309`), Crimson Danger (`#b91c1c`).

**The Action-Only Color Rule.** Never use Teal Action as decorative fill.
**The Dual-Signal Rule.** Pair semantic tints with explicit text labels and Lucide icons.

## Typography
**Figtree** (400–800) for all UI text and **JetBrains Mono** (400–600) with `.tabular` (`tabular-nums`) for dates, cutoffs, FX rates, and `No. 01` item numbers.

## Layout
Persistent `268px` grouped left rail (`Your journey`, `Verify`, `Workspace`) on desktop (`1024px+`) with top `? Guide & tour` bar, collapsing to a mobile header + drawer + 5-tab bottom bar. Main column caps at `1120px`.

## Elevation & Depth
Flat `1px` warm borders (`#e5e2d9`) on static cards; shadows only on floating menus and the spotlight tour card. **The Single-Border Rule:** never nest bordered cards inside cards; use `divide-y`.

## Shapes
Soft corners throughout: `16px` cards, `12px` buttons/inputs, `9999px` pills.

## Components
- **Button** (`src/lib/components/ui/button/Button.svelte`): `tailwind-variants` control with `.spring-press`.
- **Card / Badge / Progress** (`src/lib/components/ui/card/Card.svelte`, `src/lib/components/ui/badge/Badge.svelte`, `src/lib/components/ui/progress/Progress.svelte`).
- **StatusBadge** (`src/lib/components/StatusBadge.svelte`), **PageHeader** (`src/lib/components/PageHeader.svelte`), **HowThisWorks** (`src/lib/components/HowThisWorks.svelte`).
- **WelcomeFlow & ProductTour** (`src/lib/components/WelcomeFlow.svelte`, `src/lib/components/ProductTour.svelte`).

## Do's and Don'ts
### Do:
- **Do** keep Indonesian official document terms (`KTP`, `SKCK`, `Akta Kelahiran`, `Ijazah`) inline with English labels.
- **Do** show synchronized `WIB / AEST` cutoffs in tabular numerals and keep `/id-check` strictly Zero-PII in memory.
### Don't:
- **Don't** place eyebrows above headings, add `border-l-4` accent bars, nest bordered cards, or use emoji instead of Lucide icons.
