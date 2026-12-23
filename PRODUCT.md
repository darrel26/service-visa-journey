# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Bun (1.4+) + SvelteKit (Svelte 5, `@sveltejs/adapter-node`) + Tailwind CSS + Supabase Auth (`@supabase/ssr`) & PostgreSQL (Row Level Security) + in-process Bun cron (`croner`) or GitHub Actions scheduled trigger, deployed as a single hardened Docker container behind the existing shared Caddy edge proxy on a Tencent Cloud Lighthouse VPS.

## Users

- **Primary — Cross-Border Visa & Scholarship Applicant (Creator & Close Friends):** Applicants managing one or more high-stakes international applications in parallel—such as Australia Work & Holiday (Subclass 462), LPDP Overseas Scholarship, Australia Student Visa (Subclass 500), Chevening UK Scholarship, or a custom visa/relocation workflow—needing isolated per-journey checklists, timelines, multi-currency savings runways, and zero-PII identity verification.
- **Secondary — Parallel Plan A / Plan B Applicant:** A user running multiple applications simultaneously (e.g., WHV 462 as Plan A alongside LPDP or Chevening as Plan B) who needs instant journey switching, editable milestones/sources/costs, and portable JSON backups.

## Product Purpose

Help applicants prepare for and execute high-stakes cross-border mobility applications (visas, scholarships, study abroad, and custom relocations) with deterministic cutoff math, verified official source tracking, clear document/translation checklists, multi-currency financial shortfall tracking, and zero-PII client-side identity verification.

Success means:
- 100% of selected users reach "Submission Ready" by Day 25–27 (zero Day-28 submissions and zero lapsed selections).
- 100% of 7-day, 3-day, and 1-day WIB deadline reminders fire accurately with zero AEST-to-WIB conversion errors.
- 100% of checklist requirements link to an official `immi.homeaffairs.gov.au` source or carry an explicit `UNVERIFIED` / `ASSUMED` marker, with Home Affairs translation rules shown on every Indonesian-only document.
- Weekly deterministic monitoring surfaces official Home Affairs page changes within 24 hours with direct links.
- Zero raw passport/KTP numbers or document scans are persisted on the server.

## Positioning

A private, deterministic, Indonesia-specific Subclass 462 execution tracker built around the real 28-day lodgement bottleneck (SKCK, sworn Indonesian-to-English translations, steady AUD/IDR bank balances, and AEST→WIB cutoffs) with strict source grounding (`immi.homeaffairs.gov.au` vs. `UNVERIFIED`/`ASSUMED`) and zero-PII client-side identity verification—unlike generic visa blogs, paid migration agents, or ungrounded AI chatbots.

## Operating Context

- **Devices & Usage Scenes:** Used on **both desktop and mobile**—desktop/laptop during focused prep sessions alongside ImmiAccount, online banking portals, and local scan folders; mobile on the go for quick countdown checks, SKCK/Polda or bank errands, and receiving deadline alerts.
- **Lifecycle & State Transitions:**
  1. **Pre-Selection Readiness (Default Starting State):** Tracks ballot registration (1 Dec – 21 Dec 2026), Functional English test booking/result, savings runway, and early document prep while waiting for draws (Selection 1: 4 Jan 2027; Selection 2: 24 Feb 2027; Ballot close: 30 Apr 2027).
  2. **Explicit Draw Outcome Actions:** Users manually advance their state via clear outcome triggers:
     - **"Yes, I'm selected"** → enters Notification of Selection date and activates the **28-Day Sprint Command Center** (4 gates: Day 0–7 Long-Lead Bottlenecks, Day 8–14 Application Assembly, Day 15–21 Financial & Final Audit, Day 25–27 Target Lodgement; red blocker warning past Day 21; explicit warning never to wait until Day 28).
     - **"Sadly, let's wait for the second draw"** → rolls the timeline forward to Selection 2 (24 Feb 2027) while keeping savings and prep progress intact.
     - **"Sadly, we should try next year"** → transitions the workspace into next-cycle preparation (2027–28) when no draw is received, preserving progress and savings.
  3. **Post-Grant Reminders:** Displays entry-within-12-months, 12-month stay from first arrival, ~3-month average processing (not guaranteed), and warnings not to book non-refundable flights or resign before grant.
- **External Tools Used Alongside the App:** ImmiAccount (MFA-enabled), Indonesian banking apps, Polda/Mabes Polri SKCK services, Sworn Translators (*Penerjemah Tersumpah*) or NAATI translators, English test centres (IELTS / PTE / TOEFL), and official Home Affairs web pages.

## Capabilities and Constraints

- **Confirmed MVP v1.0 Capabilities:**
  - Private, invite-only Supabase Auth workspaces (public signups disabled; strict RLS tenant isolation).
  - Pre-seeded 2026–27 Indonesia 462 ballot schedule with custom date overrides and deterministic AEST→WIB (`AEST = WIB + 3h`, `00:00 AEST = 21:00 WIB`) calculations.
  - Pre-populated 11-item Document & Indonesian-to-English Translation Checklist tagged with translation status (`Not Needed`, `Translation Required`, `Conditional`), sprint gate due dates, source links, and built-in Home Affairs translation compliance rules (colour scans of original + translation; NAATI in Australia vs. non-NAATI/Sworn Translator outside Australia with English credentials block).
  - AUD/IDR Money & Shortfall Tracker against configurable Mandatory Minimum (default AUD 5,840) and Recommended Buffer Target (default AUD 6,500+), with manual FX rate, projected lodgement-date balance, shortfall alerts, and steady-balance / non-borrowed funds compliance note.
  - Automated 7-day, 3-day, and 1-day WIB deadline alerts (in-app + external channel).
  - Weekly deterministic Home Affairs change monitor across 3 allowlisted official URLs (normalized main-content hash + text diff, "Last Checked" timestamp, manual "Check Now", `Verified Official` vs. `UNVERIFIED` / `ASSUMED` badges).
  - Client-side, in-memory Identity Consistency Checker comparing Full Name, DOB, Place of Birth, Passport Number, and KTP/NIK across Passport, KTP, Ballot Registration, and Visa Application—only a boolean `verified_match` and timestamp may be saved.
  - IELTS practice hub: timed Reading, Writing and Listening exams (Academic and General Training), owner-reviewed feedback and a per-skill band prediction. Details in [PRD.md](PRD.md) section 4.1.
  - *Planned, not built yet:* scheduled reminders and policy monitoring through cron, and external notification channels. The Home Affairs policy check is available on demand at `/api/policy-check`.
- **Hard Constraints & Non-Goals (MVP v1.0):**
  - **No AI/LLM in MVP v1.0:** Integrated AI assistant and AI-summarized policy diffs are deferred to v1.1.
  - **No Document Vault / File Uploads in MVP v1.0:** Metadata tracking only; zero passport/KTP/bank/SKCK files stored on server.
  - **Zero-PII Persistence:** Raw passport numbers, NIK/KTP numbers, and identity strings never leave the browser.
  - **No Automation or Payments:** Never logs into ImmiAccount, fills forms, signs declarations, or processes AUD 25 / AUD 840 payments.
  - **Not a Migration Adviser:** Persistent disclaimer that this is an unofficial organizational tool, not affiliated with the Australian Government and not a Registered Migration Agent; refuses "guaranteed ballot slot" claims.
  - **Infrastructure Budget:** Single container within `256 MB` RAM / `0.75` CPU on the existing shared 2 GB Lighthouse VPS; zero exposed host ports (Caddy `edge` network only).
- **Explicitly Undecided / Open Items:**
  - Final product name (currently working title `WHV 462 Prep`).
  - Which external notification channels ship in MVP v1.0 beyond Email (Telegram / WhatsApp adapters are listed in PRD v1.1 roadmap, though Story 4 allows configuring at least one external channel).
  - Exact deployment hostname (`whv462.<name>.duckdns.org` vs. custom domain).

## Brand Commitments

- **Working Name:** WHV 462 Prep (Indonesia Subclass 462 Prep & Ballot Assistant).
- **Language (MVP v1.0):** English UI with Indonesian official document and process terms kept inline (`KTP`, `SKCK`, `Akta Kelahiran`, `Ijazah`, `Transkrip Nilai`, `Surat Referensi Bank`, `Kartu Keluarga`, `Penerjemah Tersumpah`, `keperluan luar negeri`). Full Bahasa Indonesia UI toggle is deferred to v1.1.
- **Voice:** Clear, grounded, and calm under deadline pressure—warm and supportive for a close-friend group (e.g., empathetic draw-outcome paths like "Sadly, let's wait for the second draw" and "Sadly, we should try next year"), while staying strictly factual and unambiguous on official rules, cutoffs, and compliance disclaimers.
- **Standing Interface Standard:** Familiar modern productivity conventions executed at the craft bar of Linear, Wise, and Stripe Dashboard—crisp hierarchy, calm financial/currency clarity, and zero decorative noise.

## Evidence on Hand

- Product Requirements Document: [PRD.md](file:///Users/dionisiusdarrel/Documents/Portfolio/service-visa-journey/PRD.md) (Draft v1.4, dated 2026-12-20).
- Source Specification & Applicant Baseline Numbers: [INSTRUCTIONS.md](file:///Users/dionisiusdarrel/Documents/Portfolio/service-visa-journey/INSTRUCTIONS.md) (2026–27 ballot dates, checklist items, official Home Affairs URLs, and creator's real baseline numbers for testing).
- Official Home Affairs Reference URLs (allowlisted):
  - `https://immi.homeaffairs.gov.au/what-we-do/whm-program/latest-news`
  - `https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462/first-work-holiday-462`
  - `https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language/functional-english`
- **Absences (Do Not Fabricate):** No existing UI code, logo, brand assets, public testimonials, or third-party integrations yet. Items marked `UNVERIFIED` / `ASSUMED` in `PRD.md` and `INSTRUCTIONS.md` (SDUWHV support letter, One Skill Retake for 462, PTE 24 / TOEFL 26 thresholds, potential 30 Apr late draw) must never be presented as confirmed official facts.

## Product Principles

1. **Deterministic Truth Over Guesswork:** Every rule links to `immi.homeaffairs.gov.au` or is explicitly tagged `UNVERIFIED` / `ASSUMED`; every AEST→WIB deadline and financial shortfall is computed deterministically.
2. **Beat Day 28 by Designing for Day 25–27:** Surface long-lead bottlenecks (SKCK, sworn translations, English test, steady bank balance) early and treat Day 25–27 as the real finish line.
3. **Zero-PII by Architecture:** Help applicants catch fatal name/ID mismatches and prepare scans without ever uploading documents or storing sensitive ID numbers on a server.
4. **Honest Across Every Draw Outcome:** Support the full emotional and practical journey—pre-selection readiness, an urgent 28-day sprint if selected, or a graceful rollover to the second draw or next year.
5. **Dual-Device Readiness:** Stay fast and scannable on mobile during errands and alerts, and structured enough on desktop to work side-by-side with ImmiAccount and bank statements.

## Accessibility & Inclusion

- Clear, unambiguous timezone presentation (`WIB` paired with `AEST`) so applicants never misread midnight cutoffs.
- Explicit visual and text differentiation between `Verified Official` rules and `UNVERIFIED` / `ASSUMED` claims (never relying on color alone).
- Responsive usability across both mobile phones and desktop screens.
- No formal WCAG certification target mandated yet (standard accessible web defaults apply).
