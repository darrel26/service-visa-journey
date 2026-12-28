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
