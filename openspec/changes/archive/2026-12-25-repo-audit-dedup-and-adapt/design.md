# Design

## Context

This change addresses the full-repository audit across `service-visa-journey` (`frontend/`, `deploy/`, `.github/`, `docs/`) and the sibling database repository (`../supabase-db/service-visa-journey/`). See [proposal.md](proposal.md) for motivation and the 6 capability specs under `specs/` for behavioral contracts.

Constraints:
- Zero new npm dependencies in `frontend/package.json`.
- 100% backward compatibility with existing published IELTS exams, legacy submissions/reviews, and existing `localStorage` workspaces.
- Applied Supabase migrations (`0001`, `0002`, `0003`) are immutable; schema changes go into additive migration `0004_security_and_dedup.sql` (while relocating the misplaced `0003_ielts_platform_upgrade.down.sql` out of `migrations/` into `down/`).

## Goals / Non-Goals

**Goals:**
- Eliminate duplicate active IELTS submissions across UI, SvelteKit server actions, and PostgreSQL constraints.
- Close all confirmed security boundary findings (`SEC-01` through `SEC-07`, `NV-01`, `NV-02`) and eliminate silent error swallows in `createSupabaseIeltsStore` and `/auth/callback`.
- Fix P0/P1 functional bugs (Listening per-part audio lock + TTS 15s cutoff + signed URLs, offline `answers` recovery, `questionGroups`/multi-select/`pie_chart`/`map` rendering, track-scoped trends/recommendations, cleared date/FX crashes, corrupt JSON import).
- Bring all 35 frontend files to `/impeccable adapt` and WCAG 2.1 AA standards across mobile (320px–767px portrait & landscape), tablet (768px–1023px), desktop (1024px+), iOS Safari, Android Chrome, Firefox, and print.

**Non-Goals:**
- Redesigning the visual brand world or changing `DESIGN.md` color palette (Warm Consumer Clarity remains authoritative).
- Adding Speaking exam simulation or new npm packages (e.g., `@fontsource` or third-party modal libraries).
- Modifying live cluster Infisical secrets directly (documented as deployment verification alongside `deploy/values.yaml`).

## Decisions

### 1. Three-Layer IELTS Submission Deduplication (UI + Server + DB)
- **Decision:** Enforce deduplication at every layer:
  1. **UI (`/ielts`)**: Derive per-exam status map (`activeSubmission` in `submitted`/`reviewing`, `draftSubmission` in `draft`, `latestReviewed` in `reviewed`) from all user submissions (raising `listUserSubmissions` limit or fetching lightweight `exam_id, stage, id` status map alongside recent 30 cards). Default filter is `Available` (untaken + active `draft`), with pills for `In review`, `Completed`, and `All`. Draft cards show `Resume draft`; `In review` cards show `View submission`; `Completed` cards show `View review` + `Retake exam`.
  2. **Server (`loadExamSession`, `persistExamSubmission`)**: If a `submitted` or `reviewing` row exists for `(userId, examId)`, `loadExamSession` returns `redirect_submission` and `persistExamSubmission` returns `409 Conflict`. When `submissionId` is empty, `persistExamSubmission` reuses `getLatestDraftSubmission` before inserting.
  3. **Client (`exam/[examId]/+page.svelte`)**: Use `deserialize` from `$app/forms` instead of fragile array scanning; in `triggerFinalSubmit()`, cancel `autosaveTimer`, await any in-flight `savePromise` so `submissionId` is populated, and lock with `submitting = true`.
  4. **Database (`0004_security_and_dedup.sql`)**: Add two partial unique indexes on `public.ielts_submissions`: `(user_id, exam_id) WHERE stage = 'draft'` and `(user_id, exam_id) WHERE stage IN ('submitted', 'reviewing')` (after safely deduplicating any pre-existing duplicate drafts).
- **Alternative considered:** UI-only filtering. Rejected because direct URL navigation, multi-tab sessions, or double-click submit races would still create duplicate queued rows.

### 2. Listening Audio Pipeline & Signed URLs
- **Decision:** Key `<ListeningAudioPlayer>` with `{#key currentPart.id}` and track played state per `part.id` (`playedByPart`), speak `scriptSegments` sequentially one utterance at a time with `$effect` cleanup calling `speechSynthesis.cancel()`, implement `render-audio.ts --upload` storing `storage://ielts-audio/${slug}/${part.id}.mp3`, and resolve `storage://ielts-audio/...` paths to 2-hour signed URLs in `loadExamSession` using the authenticated `locals.supabase` client (which passes the `ielts-audio` authenticated `SELECT` RLS policy from migration `0003`).
- **Alternative considered:** Making `ielts-audio` a public bucket. Rejected to preserve private authenticated access to exam audio assets.

### 3. Security & Error-Handling Hardening
- **Decision:**
  - `/api/policy-check`: Switch `fetch` to `redirect: 'manual'` and follow at most 3 hops only when `nextUrl.protocol === 'https:' && ALLOWED_HOSTS.has(nextUrl.hostname)`; add per-user rate limit (`policy:${locals.user.id}`); validate each `sources` entry before accessing `.id`/`.url`.
  - `rate-limit.ts`: Cap `buckets` at `MAX_BUCKETS = 10_000`, throttle expired sweeps to 30s, and evict oldest insertion-order key when at capacity.
  - `workspace.svelte.ts`: Add `sanitizeExternalUrl()` (`https:`/`http:` only), deep-validate imported JSON shapes in `normalizeJourney`, and namespace `STORAGE_KEY_V2` by authenticated `userId` (migrating legacy un-namespaced key once on first load for the signed-in user and clearing active in-memory state on logout).
  - `vite.config.ts` & `hooks.server.ts`: Enable SvelteKit `csp` (`mode: 'auto'`) with `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`, plus `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `secure: event.url.protocol === 'https:' || !dev` on Supabase cookies.
  - `createSupabaseIeltsStore`: Return `{ data, error }` from all store methods and propagate failures cleanly instead of silently returning `[]`/`null`.

### 4. App-Wide `/impeccable adapt` & WCAG 2.1 AA Strategy
- **Decision:** Fix systemic issues at the token/shell level first, then per-route/component:
  - **SSR Flash Fix**: Gate `onboarding.showWelcome` behind a client-mounted flag (never render `<WelcomeFlow />` during SSR, and bypass it on `/ielts*` routes).
  - **Global CSS (`app.html`, `app.css`)**: Add `viewport-fit=cover` + `theme-color`, fix `--radius` scale (`12px` controls, `16px` cards), darken `--input` to `#8c857b` (`>=3.4:1` contrast) and `::placeholder` opacity to `1`, add `@media (max-width: 639px) { input, select, textarea { font-size: 1rem; } }` to prevent iOS Safari auto-zoom globally, add Firefox `scrollbar-width`/`scrollbar-color`, replace `.animate-spin` reduced-motion freeze with a subtle opacity pulse, and add `@media print` rules.
  - **Coarse-Pointer Touch Targets**: Add `[@media(pointer:coarse)]:min-h-11` (`min-w-11` for icon buttons) in `Button.svelte` and across custom icon/pill controls so desktop density stays crisp while touch devices always get `>=44x44px` hit areas.
  - **Mobile Navigation**: Update `mobileTabItems` in `+layout.svelte` to `Overview`, `Checklist`, `Money`, `IELTS`, and a `More` drawer trigger (highlighting active state when on `/id-check`, `/policy`, `/templates`, `/settings`), with `env(safe-area-inset-bottom)` padding.
  - **Native-Grade A11y**: Add focus-trap + `inert` + return-focus helper for `confirmSubmitOpen`, `NotesDrawer`, and `ProductTour`; complete WAI-ARIA `tablist`/`tabpanel` + arrow-key navigation in Reading, Listening, and Submission Review; fix `PassagePane` touch highlighting with `onpointerdown={(e) => e.preventDefault()}` and DOM `Range` character offsets.

## Risks / Trade-offs

- **[Risk] Partial unique index migration `0004` fails if remote DB already has duplicate `draft` or `submitted` rows for the same `(user_id, exam_id)`** → **Mitigation:** Include a safe pre-index deduplication CTE in `0004_security_and_dedup.sql` (keeping the most recently updated `draft` and only indexing `draft` + `submitted`/`reviewing` cleanly, or verifying via `SELECT` before running `make migrate-up TARGET=remote`).
- **[Risk] Strict CSP (`vite.config.ts`) could block inline styles or Google Fonts if directives are too narrow** → **Mitigation:** Use SvelteKit `csp: { mode: 'auto' }` with explicit `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`, `font-src 'self' https://fonts.gstatic.com`, `media-src 'self' https://*.supabase.co`, and verify in `make build` + Playwright smoke check.
- **[Risk] Switching `STORAGE_KEY_V2` to user-scoped `journeys_workspace_v2:${userId}` could appear to reset an existing user's local workspace** → **Mitigation:** On first load for a signed-in `userId`, if the scoped key does not exist and legacy `journeys_workspace_v2` exists, migrate it once into the scoped key and remove the unscoped key.

## Migration Plan

1. Relocate `../supabase-db/service-visa-journey/migrations/0003_ielts_platform_upgrade.down.sql` → `../supabase-db/service-visa-journey/down/0003_ielts_platform_upgrade.down.sql` and harden `../supabase-db/scripts/migrate.sh` to ignore `*.down.sql`.
2. Add `../supabase-db/service-visa-journey/migrations/0004_security_and_dedup.sql` and `../supabase-db/service-visa-journey/down/0004_security_and_dedup.down.sql` (reversible). Apply via `make migrate-up TARGET=remote` after user approval.
3. Roll out `frontend/`, `deploy/values.yaml`, and `.github/` changes; verify with `make verify` (`deploy-check`, `svelte-check`, `bun test`, `vite build`), `impeccable detect`, and Playwright viewport checks (320px, 390px, 768px, 1024px, 1440px, landscape 667x375).
