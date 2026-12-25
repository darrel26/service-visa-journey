# cross-device-adaptation Specification

## Purpose

Ensures every page and component in the application adapts cleanly across mobile phones (320px–767px, portrait and landscape), tablets (768px–1023px), desktops (1024px+), touch and fine-pointer inputs, major browsers (iOS Safari, Android Chrome, Firefox, Desktop Safari/Chrome/Edge), and print output while meeting WCAG 2.1 AA and `DESIGN.md`.

## Requirements

### Requirement: Zero SSR onboarding flash and safe-area viewport support
The application SHALL NOT server-render `<WelcomeFlow />` on hard loads before client storage is read (and SHALL never block `/ielts*` routes behind local onboarding), SHALL declare `viewport-fit=cover` and `theme-color` in `app.html`, SHALL use dynamic viewport units (`dvh`) for full-height shells, and SHALL apply `env(safe-area-inset-*)` padding to fixed headers, mobile bottom navigation, drawers, and floating popovers.

#### Scenario: Hard reloading an authenticated route
- **WHEN** a returning user reloads `/`, `/checklist`, or `/ielts`
- **THEN** `<WelcomeFlow />` does not flash during SSR hydration and the workspace renders directly

#### Scenario: Viewing on a notched iOS device
- **WHEN** a user opens any page or the IELTS exam workspace on an iPhone with a home indicator and notch
- **THEN** fixed bottom navigation, sticky headers, and drawers clear the safe-area insets without clipping controls

### Requirement: Cross-browser input ergonomics, touch targets, and WCAG 2.1 AA contrast
All `<input>`, `<select>`, and `<textarea>` controls SHALL render at `>= 16px` (`1rem`) on narrow/touch viewports to prevent iOS Safari auto-zoom on focus. Interactive controls SHALL meet `>= 44x44px` hit areas on coarse-pointer devices (`@media (pointer: coarse)`). Form control borders (`--input`) SHALL meet `>= 3:1` non-text contrast (WCAG 1.4.11) and placeholder text SHALL meet `>= 4.5:1` contrast (WCAG 1.4.3).

#### Scenario: Focusing form fields on iOS Safari
- **WHEN** a user taps any text, number, date, or textarea input on iOS Safari across `/`, `/checklist`, `/money`, `/id-check`, `/policy`, `/templates`, `/settings`, or `/ielts/exam/[examId]`
- **THEN** the viewport does not auto-zoom

#### Scenario: Tapping icon and filter controls on touch devices
- **WHEN** a user interacts with buttons, delete icons, filter pills, or question navigator buttons on a touchscreen
- **THEN** every interactive target provides at least a `44x44px` hit area

### Requirement: Responsive mobile/tablet navigation, ProductTour, and overflow safety
The mobile bottom navigation SHALL include direct access to **IELTS** plus a `More` drawer trigger so all workspace sections remain reachable with clear active state. `ProductTour` SHALL resolve visible mobile/tablet target selectors without blurring the spotlighted element. Narrow `320px` viewports SHALL have zero horizontal page overflow (including unbroken hashes on `/policy` and date inputs on `/`), and `landscape` phones (`max-height: 520px`) SHALL keep the IELTS question navigator collapsible.

#### Scenario: Visiting /ielts on mobile
- **WHEN** a user opens `/ielts` on a `390px` viewport
- **THEN** the mobile bottom navigation highlights IELTS as active and secondary pages remain reachable via the drawer

#### Scenario: Launching ProductTour on mobile or tablet
- **WHEN** a user starts the guided tour on a `< 1024px` viewport
- **THEN** every tour step highlights a visible element without blurring it and the tour card stays within the viewport safe area

### Requirement: Design-system token integrity, reduced motion, and print adaptation
Border-radius tokens SHALL keep cards at `16px` and buttons/inputs at `12px`, nested bordered cards and eyebrows above headings SHALL be eliminated, and Teal Action (`#0f766e`) SHALL be reserved strictly for interactive controls. `prefers-reduced-motion: reduce` SHALL preserve loading state visibility and disable JS smooth scrolling. Checklist, Money, and IELTS Result pages SHALL provide clean `@media print` layouts hiding navigation chrome and avoiding split cards.

#### Scenario: Printing a checklist or IELTS review
- **WHEN** a user invokes browser print on `/checklist`, `/money`, or `/ielts/submissions/[submissionId]`
- **THEN** navigation bars, filter controls, and action buttons are hidden and content cards do not tear mid-card across page breaks
