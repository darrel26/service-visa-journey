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

> Split for context efficiency. Load only the section you need (on-demand, not always-on).

| Section | File | Size |
| :--- | :--- | ---: |
| 1. Executive Summary | [docs/prd/01-executive-summary.md](docs/prd/01-executive-summary.md) | 2 KB |
| 2. User Experience & Functionality | [docs/prd/02-user-experience-functionality.md](docs/prd/02-user-experience-functionality.md) | 12 KB |
| 3. AI System Requirements *(Deferred to v1.1 — Next MVP)* | [docs/prd/03-ai-system-requirements.md](docs/prd/03-ai-system-requirements.md) | 2 KB |
| 4. Technical Specifications | [docs/prd/04-technical-specifications.md](docs/prd/04-technical-specifications.md) | 7 KB |
| 5. Risks & Roadmap | [docs/prd/05-risks-roadmap.md](docs/prd/05-risks-roadmap.md) | 2 KB |
