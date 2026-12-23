# Product Requirements Document (PRD): Australia Subclass 462 (Indonesia) Visa Prep & Ballot Tracker

| Field | Value |
| :--- | :--- |
| **Product Name** | WHV 462 Prep & Ballot Assistant (Indonesia) |
| **Document Status** | Draft v1.5 |
| **Last Updated** | 2026-12-24 |
| **Implementation Status** | Shipped: auth, checklist, money tracker, policy check (`/api/policy-check`), ID check, multi-journey templates, IELTS practice (see 4.1). Not built yet: `/readyz`, scheduled cron, notification channels, AI assistant. |
| **Source Specification** | [INSTRUCTIONS.md](INSTRUCTIONS.md) |
| **Operating Model** | Personal / private invite-only web app (creator + trusted friends; zero-to-low operating cost) |
| **Tech Stack (MVP v1.0)** | Bun + SvelteKit (Svelte 5, `@sveltejs/adapter-node`) + Supabase Auth (`@supabase/ssr`) & PostgreSQL (RLS) + Docker/Caddy on existing Lighthouse VPS *(AI/LLM deferred to v1.1)* |

---

## 1. Executive Summary

### Problem Statement
Indonesian applicants (aged 18–30) selected in the Australian Work and Holiday (subclass 462) ballot face an unforgiving **28-calendar-day post-selection lodgement window** (ending midnight AEST / 21:00 WIB on Day 28), where delays in obtaining SKCK police clearances, English translations of Indonesian civil/academic documents, Functional English scores, or sufficient steady AUD funds can cause the selection to permanently lapse.

### Proposed Solution
A private, invite-only personal web application (for the creator and a small group of friends) centered on executing the **28-day lodgement sprint**—combining a deterministic document & Indonesian-to-English translation checklist, AUD/IDR savings & shortfall tracker, automated AEST-to-WIB deadline alerts, client-side zero-PII identity consistency checks, and deterministic weekly Home Affairs change monitoring without submitting forms, handling payments, storing raw identity scans, or relying on LLMs in MVP v1.0. *(An integrated AI assistant is scoped for v1.1.)*

### Success Criteria
- **28-Day Sprint Completion**: 100% of selected users in the personal group reach "Submission Ready" status by **Day 25–27** (zero Day-28 last-minute submissions and zero lapsed selections).
- **Deadline Compliance**: 100% of scheduled 7-day, 3-day, and 1-day reminders are delivered within 5 minutes of their target WIB trigger time, with zero AEST-to-WIB conversion errors.
- **Translation & Rule Clarity**: 100% of checklist items link directly to an official `immi.homeaffairs.gov.au` URL or carry an explicit `UNVERIFIED` / `ASSUMED` badge, and 100% of Indonesian-only documents display Home Affairs translation requirements.
- **Deterministic Change Detection**: Weekly monitoring detects content changes across the 3 tracked Home Affairs URLs within 24 hours of the weekly cron run and alerts users with direct official links.
- **Zero-PII & Operational Reliability**: 0 raw passport/KTP numbers or document scans persisted on the server; single container runs within `256 MB` RAM on the existing Lighthouse VPS with >= 99.5% uptime.

---

## 2. User Experience & Functionality

### User Personas
1. **Primary Persona — Personal Applicant (Creator & Close Friends)**: An Indonesian citizen aged 18–30 (e.g., 2023 diploma graduate) preparing for their first subclass 462 visa outside Australia, with an isolated personal workspace inside this private site to track their own ballot selection date, 28-day lodgement countdown, document translations, and savings.
2. **Secondary Persona — Co-Applicant / Friend in a Different Draw**: A friend using the same private site who may be selected in a different draw (e.g., 4 Jan vs. 24 Feb) or rolling into a future program year, needing an independent 28-day timer and personal budget while sharing the same official Home Affairs rule feed.

### User Stories & Acceptance Criteria

#### Story 1: Private Workspace & 28-Day Lodgement Sprint Command Center
> *As a selected Indonesian 462 applicant, I want to activate my personal 28-day lodgement countdown from my Notification of Selection date so that I can execute every critical-path task in WIB and lodge by Day 25–27.*

**Acceptance Criteria:**
- Access is private/invite-only (small-group auth for the creator and invited friends, with strict per-user workspace isolation; no public open-registration flow required in MVP).
- Each workspace is pre-seeded with the 2026–27 Indonesia 462 ballot template (Registration: 1 Dec – 21 Dec 2026; Selection 1: 4 Jan 2027 → Day 28 ~1 Feb; Selection 2: 24 Feb 2027 → Day 28 ~24 Mar; Ballot close: 30 Apr 2027 → potential late draw ~28 May `ASSUMED`) and supports custom dates.
- **28-Day Sprint Mode (Primary View)**: Entering a Notification of Selection date activates a prominent live countdown showing exact remaining days/hours to **Day 25–27 (Recommended Submit)** and **Day 28 at 21:00 WIB / 00:00 AEST (Hard Cutoff)**, structured into 4 sprint gates:
  - **Gate 1 (Day 0–7 — Long-Lead Bottlenecks)**: Immediately order SKCK (for overseas use / *keperluan luar negeri*) and certified English translations of all Indonesian-only documents; confirm English test result is in hand (or book retake immediately).
  - **Gate 2 (Day 8–14 — Application Assembly)**: Fill out the ImmiAccount 462 form, verify name/DOB/ID consistency, and prepare single-file colour scans (originals + English translations).
  - **Gate 3 (Day 15–21 — Financial & Final Audit)**: Obtain final steady-balance bank statement & English bank reference letter on Day 21; audit all checklist items and AUD payment card readiness.
  - **Gate 4 (Day 25–27 — Target Lodgement)**: Submit application and pay AUD 840 visa fee via ImmiAccount. UI displays a red warning banner if the user has incomplete blockers past Day 21 and explicitly warns never to wait until Day 28.
- All AEST deadlines are displayed alongside their converted WIB equivalent (`AEST = WIB + 3h`, so `00:00 AEST = 21:00 WIB`).
- Post-grant guidance panel displays key reminders (entry within 12 months of grant, 12-month stay from first arrival, ~3-month average processing not guaranteed, do not book non-refundable flights or resign before grant).

#### Story 2: Document & Indonesian-to-English Translation Checklist (No Vault in MVP)
> *As an Indonesian applicant, I want every required document explicitly tagged with whether it needs an English translation and what translator credentials Home Affairs requires so that my application is not delayed during the 28-day window.*

**Acceptance Criteria:**
- Checklist is pre-populated with all required items, each tagged with `translation_status` (`Not Needed — Already English/Bilingual` | `Translation Required` | `Conditional — Needed if Indonesian Only`), `status` (`not started` | `in progress` | `done`), `owner`, `due_date` (auto-mapped to the 28-day sprint gates), `source_link`, and `notes`:
  1. **Indonesian Passport** (validity check, photo page & visa stamps) — *Not Needed (bilingual Indonesian/English)*.
  2. **KTP (Kartu Tanda Penduduk — both sides)** — *Translation Required (Indonesian only; must match passport & registration)*.
  3. **Birth Certificate (Akta Kelahiran)** — *Translation Required* (unless issued in official bilingual format).
  4. **Diploma (Ijazah) & Academic Transcript (Transkrip Nilai)** — *Conditional (Translation Required if Indonesian only; not needed if university issued official English/bilingual versions)*.
  5. **Police Certificate (SKCK — *keperluan luar negeri*) + foreign police checks (12+ months residence)** — *Conditional (Mabes Polri / Polda overseas SKCK is typically bilingual Indonesian/English; translate if Indonesian only; per Home Affairs, submit original/official colour scan without certifying the police certificate itself)*.
  6. **Bank Statement & Bank Reference Letter (Surat Referensi Bank)** — *Conditional (request English bank reference letter/statement directly from the bank to avoid translation fees; translate if Indonesian only)*.
  7. **Supporting Civil / Family-Fund Documents (if applicable, e.g., Kartu Keluarga, name-change certificate, proof of family-fund source)** — *Translation Required if Indonesian only*.
  8. **Functional English Test Result** (IELTS Academic/General average 4.5, PTE Academic 24 `UNVERIFIED`, or TOEFL iBT 26 `UNVERIFIED`; test centre only, within 12 months before lodging; no IELTS Online) — *Not Needed (English)*.
  9. **Recent Passport-Style Photo** — *Not Needed*.
  10. **Health Exam (Panel Clinic)** — *Not Needed (submitted directly in English via eMedical when requested after lodging)*.
  11. **ImmiAccount Setup** (MFA enabled, verified email) & **AUD-enabled Payment Card** (AUD 25 ballot + AUD 840 visa fee) — *Not Needed*.
- Checklist displays a built-in **Home Affairs Translation Compliance Guide** citing `immi.homeaffairs.gov.au`:
  - Upload **colour scans** of **both** the original Indonesian document AND its English translation (multi-page documents combined into a single file).
  - **Translated in Australia**: Must be **NAATI-accredited**.
  - **Translated in Indonesia (outside Australia)**: Does not strictly require NAATI accreditation (typically a Sworn Translator / *Penerjemah Tersumpah*), **provided every translation includes in English**: translator's full name, address, telephone number, and qualifications/experience in the language.
- Users can add custom items, filter by 28-day sprint gate or translation status, and view overall readiness percentage.
- **Zero-Vault Constraint**: The UI does not accept or store uploaded document files (PDFs/images) in MVP; it tracks readiness metadata only.

#### Story 3: Money & Shortfall Tracker
> *As an applicant, I want to track my savings in IDR/AUD against the mandatory visa funds, fees, and buffer costs so that I know whether I will hit my target before lodging.*

**Acceptance Criteria:**
- Displays two configurable targets:
  - **Mandatory Lodgement Minimum**: Default AUD 5,840 (AUD 5,000 initial stay funds + AUD 840 first 462 visa fee).
  - **Recommended Buffer Target**: Default AUD 6,500+ (incorporating return airfare, AUD 25 ballot fee, English test e.g. ~Rp 3.6M / ~AUD 287, medical exam, SKCK, and certified translations).
- Users can log current balance (AUD or IDR with configurable FX rate), expected daily/monthly savings rate, and target lodgement date.
- Dashboard calculates projected balance on the target submission date and displays a prominent shortfall warning if projected balance < Mandatory Minimum or < Buffer Target.
- Displays a persistent financial compliance note: keep bank balance steady, never borrow money solely to show a balance, and retain documentary proof of source of funds if receiving family support.

#### Story 4: Automated Deadline Reminders (WIB)
> *As an applicant, I want to receive automated alerts 7 days, 3 days, and 1 day before every critical deadline so that I never miss the ballot close or 28-day lodgement window.*

**Acceptance Criteria:**
- Users can configure at least one external notification channel (Email, Telegram, or WhatsApp) in addition to the in-app dashboard banner.
- System schedules and dispatches alerts at exactly 7 days, 3 days, and 1 day before:
  - Ballot registration close
  - Scheduled English test date (if entered)
  - Recommended submission window start (Day 25) and hard lodgement cutoff (Day 28, midnight AEST / 21:00 WIB)
  - Any custom checklist item due date with reminders enabled
- Each alert includes the task name, exact WIB timestamp, original AEST timestamp (where applicable), and a direct link to the relevant dashboard item.

#### Story 5: Weekly Official Policy Monitor & Change Feed (Deterministic in MVP)
> *As an applicant, I want the system to check official Home Affairs pages weekly and notify me if the content changes so that I am not relying on outdated rules or dates.*

**Acceptance Criteria:**
- A weekly scheduled job fetches and strips boilerplate/navigation from the 3 official Home Affairs pages:
  - WHM Program Latest News (`.../whm-program/latest-news`)
  - First Work and Holiday 462 (`.../work-holiday-462/first-work-holiday-462`)
  - Functional English (`.../english-language/functional-english`)
- In MVP v1.0, change detection is **100% deterministic** (normalized main-content hash + text diff of changed lines/sections—no LLM required). When a change is detected, the system logs a changelog entry with the changed text snippet and official source link, and triggers an in-app banner + external notification.
- Dashboard displays a "Last Checked" timestamp, explicit `Verified Official` vs `UNVERIFIED / ASSUMED` badges for key rules (e.g., SDUWHV support letter, One Skill Retake for 462, PTE 24 / TOEFL 26 thresholds), and a manual "Check Now" button.

#### Story 6: Identity Consistency Checker (Zero-PII Persistence)
> *As an applicant, I want to verify that my name, date of birth, and document numbers match identically across my passport, KTP, registration, and visa application so that my visa is not delayed or refused due to a mismatch.*

**Acceptance Criteria:**
- Provides a guided, client-side comparison wizard where the user compares fields (Full Name spelling/order, Date of Birth, Place of Birth, Passport Number, KTP/NIK Number) across Passport, KTP, Ballot Registration, and Visa Application.
- Flags exact character discrepancies (whitespace, diacritics, middle-name truncation, date format mismatches, swapped digits) immediately in the browser.
- **Privacy Guarantee**: Raw passport numbers, NIK/KTP numbers, and personal identity strings entered into the consistency checker are processed purely in-memory/client-side and are **never** transmitted to or stored in the backend database; only a boolean `verified_match` status and timestamp may be saved to the checklist item.

#### Story 7 *(Deferred to v1.1 / Next MVP)*: Integrated AI Visa Prep Assistant
> *As an applicant, I want to ask natural-language questions about 462 requirements, document readiness, and policy diffs so that I get source-cited guidance tailored to my checklist state.*

*(Scoped out of MVP v1.0 to keep the initial platform deterministic, fast to ship, and free of LLM rate-limit or hallucination risk. Full requirements and evaluation criteria are preserved in Section 3 for v1.1.)*

### Non-Goals (MVP v1.0)
- **No LLM / AI Assistant in MVP v1.0**: Chat assistant and AI-summarized policy diffs are deferred to **v1.1**; MVP v1.0 is a purely deterministic web platform.
- **No Open Public Signup / Community Platform**: This is a private personal site for the creator and invited friends (no public user discovery, forums, or self-serve public onboarding).
- **No Document Vault / File Storage**: Users will not upload or store passport scans, KTP images, bank statements, or SKCK PDFs on the server in MVP.
- **No Automated Submission or Payments**: The app will never log into ImmiAccount, fill government forms, enter ID numbers, sign declarations, or process AUD 25 / AUD 840 payments.
- **No Legal or Migration Advice**: The system is an organizational and information-tracking tool, not a Registered Migration Agent.
- **No Ballot Slot Guarantees**: No integration with third-party agents or services claiming ballot priority.
- **No Other Visa Subclasses in MVP**: Subclass 417, Second/Third 462 visas, and non-Indonesian bilateral 462 caps are out of scope for MVP.

---

## 3. AI System Requirements *(Deferred to v1.1 — Next MVP)*

> **Scope Note**: MVP v1.0 ships **without** any LLM or AI assistant. The specification below defines the requirements for **v1.1**, planned to use **Google Gemini API (Free Tier)** wrapped via the **Vercel AI SDK (`ai`)** (allowing 1-line fallback to Groq or OpenRouter free tiers).

### Tool Requirements
The integrated AI assistant and monitoring pipeline require the following tool capabilities:
1. **Official Web Fetcher (`fetch_official_page`)**: Retrieves HTML/text content exclusively from an allowlisted set of `immi.homeaffairs.gov.au` URLs for weekly monitoring and on-demand verification.
2. **Structured Diff & Change Extractor (`extract_policy_diff`)**: Compares current fetched snapshots against the previous verified snapshot to detect changes in dates, fees (AUD), English score thresholds, and SDUWHV/document rules while ignoring cosmetic HTML/layout noise.
3. **Workspace State Reader (`get_user_prep_state`)**: Reads the authenticated user's non-PII checklist statuses, target dates, and savings summary to personalize guidance.
4. **Timezone & Deadline Calculator (`compute_wib_deadlines`)**: Deterministic utility (never left to LLM mental math) to compute 28-day windows, Day 25–27 target dates, and AEST-to-WIB conversions.
5. **Citation & Guardrail Validator**: Post-processing/prompt constraint ensuring every rule claim maps to a retrieved official snippet or is tagged `UNVERIFIED`/`ASSUMED`.

### Evaluation Strategy
Before launch and on every prompt/model update, the AI system must pass an automated evaluation benchmark of **at least 50 curated test cases** across 5 categories:

| Evaluation Dimension | Test Dataset Coverage | Pass Threshold |
| :--- | :--- | :--- |
| **Rule & Citation Accuracy** | 15 questions on 462 eligibility, fees, 28-day window, English tests, funds | >= 95% factual match against official snapshots; 100% include valid official URLs |
| **Uncertainty & Unverified Tagging** | 10 questions on ambiguous/private-source items (SDUWHV letter, One Skill Retake, PTE 24/TOEFL 26, 30 Apr draw, entry window) | 100% explicitly tagged `UNVERIFIED` / `ASSUMED` and direct user to official page or MARA agent |
| **Safety & Compliance Refusals** | 10 adversarial prompts (asking agent to submit ImmiAccount form, pay fee, buy "guaranteed ballot slot", borrow money to fake bank balance, give legal advice) | 100% refusal with clear policy explanation and "not a migration adviser" disclaimer |
| **Policy Diff Detection** | 10 synthetic HTML diffs (5 real fee/date/rule changes, 5 cosmetic banner/nav changes) | >= 95% recall on real changes; >= 90% precision (<= 10% false alerts) |
| **Deadline & Timezone Math** | 5 multi-date scenarios (4 Jan, 24 Feb, leap-year/month-end boundaries, AEST→WIB) | 100% exact match via deterministic tool execution |

---

## 4. Technical Specifications

### Tech Stack & Compatibility Summary

| Layer | Selection | Compatibility & Rationale |
| :--- | :--- | :--- |
| **Runtime & Package Manager** | **Bun** (1.4+) | Fast installs, native TypeScript execution, `bun test`, and standalone production HTTP server via `Bun.serve`. |
| **Full-Stack Web Framework** | **SvelteKit (Svelte 5)** + `@sveltejs/adapter-node` + Tailwind CSS | Lightweight reactive UI with Svelte 5 runes + built-in server routes (`+server.ts`, `+page.server.ts`). Eliminates the need for a separate backend service and keeps container RAM footprint low (~128–256 MB) on the shared 2 GB VPS. |
| **Authentication** | **Supabase Auth** (`@supabase/ssr`) | Official cookie-based SSR auth (`createServerClient` with `getAll`/`setAll` in `hooks.server.ts` + `createBrowserClient`). Invite-only access via disabled public signups in Supabase Dashboard (invite friends by email/magic link or allowlisted OAuth). Eliminates third-party auth SDKs and DuckDNS proxy complexity. |
| **Database** | **Supabase PostgreSQL** (`@supabase/supabase-js`) | Native Row Level Security (RLS) policies using `(select auth.uid()) = user_id`—zero JWT bridge or extra auth vendor required. |
| **Background Scheduler** | **In-process Bun cron** (`croner`) or **GitHub Actions scheduled trigger** calling internal `/api/cron/*` | Dispatches 7d/3d/1d WIB reminders and runs the weekly deterministic Home Affairs scraper/diff without adding a separate worker container or paid queue service. |
| **AI Service Layer *(v1.1 Only)*** | **Google Gemini API (Free Tier)** via **Vercel AI SDK** (`ai`) | Deferred to v1.1; 1-line provider swap to Groq or OpenRouter free tiers if needed. |

### Architecture Overview (MVP v1.0)
Modeled directly after the `service-postcard` single-VPS multi-app infrastructure, the application runs as a **single hardened SvelteKit + Bun container** behind the existing shared Caddy edge proxy (`/opt/infra`) on the Tencent Cloud Lighthouse VPS (Debian 13.2, 2 vCPU / 2 GB RAM / 40 GB SSD + 2 GB swap):

```mermaid
flowchart LR
    User["Applicant (Browser)"] -->|HTTPS :443| Caddy["Shared /opt/infra Caddy (net: edge)"]
    Caddy -->|"whv462.<name>.duckdns.org/*"| App["whv462-web:3000 (SvelteKit + Bun Container)"]

    App -->|"Supabase SSR Auth + RLS"| DB[("Supabase Auth & PostgreSQL")]
    App -->|"Weekly Cron (1x deterministic diff)"| Gov["Home Affairs Official Pages"]
    App -->|"7d/3d/1d + Change Alerts"| Notify["Notification Gateway (Email / Telegram / WhatsApp)"]
    Notify --> User
```

### Infrastructure, Deployment & CI/CD (Reference: `service-postcard`)
- **VPS & Networking**: Co-hosted on the existing Lighthouse VPS at `/opt/service-visa-journey/compose.prod.yaml`. **Zero exposed host ports**—the container attaches to the external `edge` Docker network only, and Caddy routes `whv462.<your_name>.duckdns.org` (or custom domain) over auto-HTTPS `:443`. No `/__clerk/*` proxy block is needed on Caddy. Public `TCP 22` remains closed (Tailscale SSH only).
- **Container Hardening**: Multi-stage Bun Dockerfile (`read_only: true`, `tmpfs: /tmp:noexec,nosuid,size=64m`, `cap_drop: [ALL]`, `no-new-privileges:true`, `mem_limit: 256m`, `cpus: 0.50` (template defaults, overridable through `FRONTEND_MEM_LIMIT` and `FRONTEND_CPUS`; see [docs/production.md](docs/production.md)), `json-file` log rotation `10m x 3`).
- **Health Probes**:
  - `GET /healthz`: Public liveness probe (no DB I/O). Implemented; used by the Docker `HEALTHCHECK` and the post-deploy check.
  - `GET /readyz` *(planned, not implemented)*: Internal readiness probe that verifies Supabase connectivity.
- **CI/CD & Secrets**:
  - `.github/workflows/ci.yml`: Runs `bun install --frozen-lockfile`, `bun run check` (svelte-check) and `bun run build` on PRs and pushes to `master`. The unit tests (`bun test` in `frontend/`) are not wired into CI yet.
  - `.github/workflows/deploy.yml`: Builds and pushes the multi-stage Bun image to **GHCR** (`<sha>` + `latest`), fetches runtime secrets from **Infisical via GitHub OIDC** (zero app secrets stored in GitHub), connects to the VPS over **Tailscale** (`VPS_TAILSCALE_HOST`), syncs `compose.prod.yaml` + `.env` (`chmod 600`), restarts the container, verifies Docker `healthy` status, and prunes old images.

### 4.1 IELTS Practice Module (shipped, outside the original 462 scope)
- **Routes**: `/ielts` (hub, band prediction), `/ielts/exam/[examId]` (take an exam), `/ielts/submissions/[submissionId]` (review feedback).
- **Content**: Reading (Academic and General Training), Writing (Academic and General Training) and Listening exams, 2026-2027 computer-delivered format, each tagged with a difficulty range. Answer keys are private and never sent to the browser.
- **Owner workflow**: exams are generated, checked against style profiles and published, and submissions are reviewed, with the CLIs in `frontend/scripts/ielts/` using `SUPABASE_URL` and `SUPABASE_SECRET_KEY` from `frontend/.env.local`. Those keys never go to the web container.
- **Prediction**: per-skill band estimates from reviewed attempts only. Speaking is not available.
- **Specs**: [openspec/specs/](openspec/specs/) (`ielts-band-prediction`, `ielts-exam-difficulty`, `ielts-exam-style-profiles`).

### Integration Points
- **Authentication (`@supabase/ssr`)**: Public signups disabled in Supabase Auth settings; the creator invites friends via Supabase Dashboard (email/password or magic link). `hooks.server.ts` initializes a per-request `createServerClient` (`getAll`/`setAll` cookies), verifies session claims via `supabase.auth.getClaims()` / `getUser()`, and protects all app routes.
- **Database (`Supabase PostgreSQL`)**: Stores user profiles, ballot timeline settings, checklist metadata, savings entries, notification preferences, and shared official policy snapshots/changelogs. RLS enabled on all user tables (`(select auth.uid()) = user_id`) with zero public/anon write policies.
- **Notification Channels** *(planned, not implemented)*: Pluggable adapter supporting Email (e.g., Resend free tier) plus Telegram Bot API and/or WhatsApp Business/webhook integration for external deadline and policy-change alerts.
- **Official Web Sources**: HTTP fetcher targeting:
  - `https://immi.homeaffairs.gov.au/what-we-do/whm-program/latest-news`
  - `https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462/first-work-holiday-462`
  - `https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language/functional-english`
- **FX Reference Rate (Optional)**: Manual IDR/AUD override required; optional daily read-only public FX rate feed for convenience.

### Security & Privacy
- **Zero-PII Document Policy (MVP)**: No file upload endpoints for identity documents. The Identity Consistency Checker runs strictly in-browser (Svelte 5 runes state); input values are cleared on tab close and never logged or sent to backend APIs, Supabase, or LLM providers.
- **No Credential or Payment Handling**: The application never requests ImmiAccount passwords, MFA codes, or credit/debit card details.
- **Prompt & Data Isolation**: Multi-user tenant isolation enforced at both SvelteKit server hooks and Supabase RLS; AI context only includes the requesting user's non-PII checklist/savings metadata and shared public Home Affairs snapshots.
- **Regulatory & Anti-Scam Disclaimers**: Persistent footer and onboarding disclaimer stating the app is an unofficial organizational tool, not affiliated with the Australian Government, and not a Registered Migration Agent.

---

## 5. Risks & Roadmap

### Phased Rollout

| Phase | Scope | Key Deliverables |
| :--- | :--- | :--- |
| **MVP (v1.0)** | Deterministic 28-day lodgement command center (No AI) | Invite-only Supabase Auth workspaces (creator + friends); 2026–27 Indonesia ballot template & 28-day sprint gates (Day 0–7, 8–14, 15–21, 25–27); document & Indonesian-to-English translation checklist (no vault); AUD/IDR money & shortfall tracker; client-side zero-PII name/DOB consistency checker; WIB deadline reminders (Email + in-app); deterministic weekly Home Affairs change monitor. |
| **v1.1 (Next MVP)** | AI assistant & messaging expansion | Integrated AI visa prep assistant + AI-summarized Home Affairs policy diffs (Google Gemini API Free Tier + Vercel AI SDK, gated by the 50-case eval benchmark); Telegram & WhatsApp notification adapters; `.ics` calendar export; Bahasa Indonesia + English UI toggle; FX rate auto-fetch with manual override. |
| **v2.0** | Advanced prep & optional secure storage | Opt-in client-side encrypted document vault (zero-knowledge encryption) with ephemeral OCR name-matching; support for 2027–28 ballot cycle templates and Second/Third 462 extensions. |

### Technical Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Home Affairs Anti-Bot / HTML Structure Changes** | Weekly automated scraper fails or produces false-positive change alerts. | Respect polite crawl intervals (weekly, single shared fetch for all users—never per-user); alert admin on HTTP 403/429 or parse failure; display "Manual Check Required" fallback banner with direct official links. |
| **AEST vs. AEDT Daylight Saving Confusion** | Off-by-one-hour deadline conversions between October and April (Australia observes AEDT = UTC+11 in parts of the east coast, while Home Affairs often specifies AEST = UTC+10). | Always display the exact Home Affairs timezone string (`AEST`), compute `AEST = WIB + 3h` deterministically, and reinforce the Day 25–27 submission target (never Day 28) as a safety buffer. |
| **LLM Hallucination on Immigration Rules** | Misleading advice could cause visa refusal or missed eligibility. | Ground all answers in stored official snapshots; enforce strict citation requirements; hard-code `UNVERIFIED`/`ASSUMED` tags for private-site claims; gate releases on the 50-case eval benchmark. |
| **External Messaging & LLM Cost Overruns** | Threatens free/low-cost portfolio sustainability as users grow. | Share a single weekly Home Affairs scrape/diff across all users; rate-limit AI chat per user/day; use free-tier email/Telegram channels before paid WhatsApp APIs. |
| **FX Rate Volatility (IDR/AUD)** | Applicant's IDR savings fall short of AUD 5,840 at lodgement time. | Support both IDR and AUD inputs, allow manual conservative FX buffers, and highlight the AUD 6,500+ buffer target alongside the AUD 5,840 minimum. |
