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
