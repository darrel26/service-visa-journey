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
