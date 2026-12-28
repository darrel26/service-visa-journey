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
