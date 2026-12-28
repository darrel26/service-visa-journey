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
