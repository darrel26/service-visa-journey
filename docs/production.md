# Production Deployment (`service-visa-journey`)

`service-visa-journey` is a frontend-only service (SvelteKit on Bun). It deploys as one hardened container, `service-visa-journey-frontend`, on the Lighthouse VPS under `/opt/service-visa-journey`, attached to the shared external Docker network `edge` behind the `/opt/infra` Caddy proxy.

The deployment files are generated from [`../../service-template`](../../service-template) (`scripts/sync.sh`). Do not edit `deploy/compose.prod.yaml`, `.github/workflows/deploy.yml`, `.github/dependabot.yml` or `Makefile` by hand; `make deploy-check` fails on drift.

## 1. One-Time VPS Setup

These steps assume the Lighthouse VPS, Tailscale, Docker, and `/opt/infra` Caddy stack are already provisioned.

1. **Create the deploy user and directory** with the wrapper from `service-template` (once per VPS: `sudo ./bootstrap.sh <github-owner>`):
   ```bash
   sudo ./add-service.sh service-visa-journey visa.luminoid.duckdns.org   # user deploy-visa-journey, /opt/service-visa-journey
   ```
   Then add the Tailscale ACL entries and a federated identity for `tag:ci-service-visa-journey`: [`../../service-template/docs/deploy-access.md`](../../service-template/docs/deploy-access.md).
2. **Ensure the shared `edge` Docker network exists**:
   ```bash
   docker network inspect edge >/dev/null 2>&1 || docker network create edge
   ```
3. **Caddy route**: nothing to edit. Each deploy renders `/opt/infra/sites/service-visa-journey.caddy` from `SITE_URL` and reloads Caddy. Run `sudo ./edge-setup.sh` once per VPS (it also removes the old hand-written `visa.luminoid.duckdns.org` block). See [`deploy-access.md`](../../service-template/docs/deploy-access.md#routing-no-caddyfile-editing).

## 2. Configuration

| Kind | Store | Values for this service |
| --- | --- | --- |
| Secrets | Infisical `prod`, folder `/frontend` | none required today (the browser-safe Supabase values below are public). Create the folder anyway; add `SUPABASE_SECRET_KEY` only if a server route ever needs it. |
| Non-secret config | GitHub `production` environment **variables** | see below |
| Deploy access | nothing stored: Tailscale federated identity + Tailscale SSH | variables below; see [`../../service-template/docs/deploy-access.md`](../../service-template/docs/deploy-access.md). No GitHub secrets. |

Variables (`production` environment):

| Variable | Value |
| --- | --- |
| `SITE_URL` | `https://visa.luminoid.duckdns.org` (no trailing slash). Used by the smoke check and appended to the container env. |
| `FRONTEND_ENV` | Dotenv text, one per line: `ORIGIN=https://visa.luminoid.duckdns.org`, `PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co`, `PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>`, `ADDRESS_HEADER=X-Forwarded-For`, `XFF_DEPTH=1` (the last two let the login rate limiter see the real client IP behind Caddy) |
| `FRONTEND_BUILD_ARGS` *(optional)* | Build-time args, one `KEY=VALUE` per line. Empty for this service (SvelteKit reads `PUBLIC_*` at runtime). |
| `FRONTEND_MEM_LIMIT`, `FRONTEND_CPUS` *(optional)* | Previously `128m` / `0.25`. Template defaults are `256m` / `0.50`; set these two variables to keep the old limits. |
| `TS_CLIENT_ID`, `TS_AUDIENCE`, `VPS_HOST` | Tailscale federated identity client ID and audience for this repo, and the VPS Tailscale name or `100.x.y.z`. Identifiers, not secrets. |
| `INFISICAL_IDENTITY_ID`, `INFISICAL_PROJECT_SLUG` | From the Infisical machine identity (OIDC auth, same setup as `service-postcard`) |
| `INFISICAL_ENV_SLUG`, `INFISICAL_DOMAIN` *(optional)* | Default `prod` and `https://app.infisical.com` |

The Supabase project is `service-visa-journey` in the `noid` organization. Database migrations live in [`../../supabase-db/service-visa-journey`](../../supabase-db) and run with `make migrate-up TARGET=remote` from this repo (see that folder's README).

## 3. Rollout Flow

1. **CI (`.github/workflows/ci.yml`)** runs on every pull request and push to `master`: `bun install --frozen-lockfile`, `bun run check`, `bun run build` in `frontend/`.
2. **Build & Deploy (`.github/workflows/deploy.yml`)** triggers when `CI` succeeds on a `push` to `master` (or manually via `workflow_dispatch`):
   - `build-frontend` builds a `linux/amd64` image from `frontend/Dockerfile` and pushes `ghcr.io/<owner>/service-visa-journey-frontend:<sha12>` and `:latest`.
   - `deploy` exports Infisical secrets over GitHub OIDC, writes `.env` and `.env.frontend`, joins Tailscale with a short-lived node (`tag:ci-service-visa-journey`, GitHub OIDC), logs in over Tailscale SSH as `deploy-visa-journey`, uploads them with `deploy/compose.prod.yaml` to `/opt/service-visa-journey/`, then `sudo service-deploy` validates the files, pulls the image, runs `docker compose up -d --remove-orphans`, waits for Docker `HEALTHCHECK` (`/healthz`) to report `healthy`, prunes dangling images, and verifies `${SITE_URL}/healthz` returns `"status":"ok"`.

## 4. Rollback

Every deployment is tagged with its immutable 12-character Git commit SHA. The service user has no Docker access, so roll back through the workflow: revert the commit on `master`, or run `Build & Deploy to VPS` via `workflow_dispatch` on the previous commit.
