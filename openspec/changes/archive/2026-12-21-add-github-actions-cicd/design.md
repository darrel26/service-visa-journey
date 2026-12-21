# Design

## Context

`work-holiday-visa` (`whv-462-prep`) is a single-service SvelteKit 2 + Svelte 5 + Tailwind CSS 4 + TypeScript application managed with Bun (`bun.lock`), with no backend database or runtime secrets and an existing `/healthz` JSON endpoint ([`src/routes/healthz/+server.ts`](../../../src/routes/healthz/+server.ts)). Currently `svelte.config.js` uses `@sveltejs/adapter-auto`, which does not emit a standalone server bundle for Docker.

See [proposal.md](./proposal.md) for motivation. This design adapts `service-postcard`'s GitHub Actions + GHCR + Tailscale + Lighthouse VPS + shared `/opt/infra` Caddy architecture to a single-service SvelteKit app.

## Goals / Non-Goals

**Goals:**
- Provide fast, deterministic CI verification on PRs and pushes to `master` (`.github/workflows/ci.yml`).
- Produce a minimal, non-root, hardened `linux/amd64` container image published to GHCR (`ghcr.io/<owner>/work-holiday-visa`).
- Automate zero-build-on-VPS deployments to `/opt/work-holiday-visa` over Tailscale + SSH with internal container health checks and live HTTPS smoke checks (`.github/workflows/deploy.yml`).
- Coexist cleanly on the same Lighthouse VPS alongside `service-postcard` via the shared external `edge` Docker network and `/opt/infra/Caddyfile`.
- Pin all third-party GitHub Actions to full commit SHAs (matching `service-postcard`'s supply-chain hygiene).

**Non-Goals:**
- Introducing Infisical OIDC secret syncing (the app currently has no runtime secrets; Infisical can be added later if secrets are introduced).
- Provisioning the Lighthouse VPS, Tailscale tailnet, or `/opt/infra` Caddy stack from scratch (assumed already provisioned by `service-postcard`; only an additive Caddyfile snippet and deployment doc are provided).
- Adding a backend API, database, or unit/E2E test suite beyond the existing `bun run check` and `bun run build` scripts.

## Decisions

### 1. SvelteKit adapter & container runtime: `@sveltejs/adapter-node` on `oven/bun:1-distroless`
- **Choice**: Replace `@sveltejs/adapter-auto` with `@sveltejs/adapter-node` in `package.json` and `svelte.config.js`. Build in `oven/bun:1-alpine` (stages `deps` and `builder`) and run `build/index.js` in `oven/bun:1-distroless` as UID/GID `65532:65532` with `HOST=0.0.0.0`, `PORT=3000`, `NODE_ENV=production`.
- **Rationale**:
  - `@sveltejs/adapter-node` is the official SvelteKit server adapter and emits a self-contained `build/` directory (`build/index.js`) with zero external runtime dependencies when `package.json` runtime deps (only `lucide-svelte`, which Vite bundles into `build/` for SSR/client) are bundled by Vite. If `build/package.json` or any externalized `node_modules` are ever needed, copying `package.json` + `bun.lock` or `bun install --production` can be verified during apply, though SvelteKit `adapter-node` bundles server code and only externalizes packages listed in `dependencies` unless bundled. We will install production `node_modules` (or copy prod deps) into the runtime stage if `adapter-node` imports `lucide-svelte` at runtime, and verify `docker build` + `docker run` + `/healthz` locally.
  - `oven/bun:1-distroless` matches `service-postcard/web/Dockerfile`, keeps the image minimal (~80–110 MB) with no shell, and lets the `HEALTHCHECK` execute `/usr/local/bin/bun -e "fetch('http://127.0.0.1:3000/healthz')..."` without `curl`/`wget`.
- **Alternatives considered**:
  - `gcr.io/distroless/nodejs22-debian12:nonroot`: Works well with `adapter-node`, but diverges from `service-postcard`'s Bun runtime and lacks a `bun` binary for one-line `HEALTHCHECK` scripts (would require `node -e`). Noted in Dockerfile comments as a clean fallback.
  - `@sveltejs/adapter-static` + Caddy/Nginx: Simpler static hosting, but drops dynamic server endpoints like `src/routes/healthz/+server.ts` unless replaced with a static JSON file and precludes future SvelteKit server routes/form actions.

### 2. Config & secrets sourcing: GitHub Environment `production` without Infisical
- **Choice**: Omit `Infisical/secrets-action` and `.env.*` file syncing. Store `PUBLIC_SITE_URL` as a GitHub Environment variable (`vars.PUBLIC_SITE_URL`) in the `production` environment, and reuse the existing Tailscale & SSH secrets (`TS_OAUTH_CLIENT_ID`, `TS_OAUTH_SECRET`, `VPS_SSH_KEY`, `VPS_SSH_KNOWN_HOSTS`, `VPS_TAILSCALE_HOST`, `VPS_SSH_USER`).
- **Rationale**: `src/` references zero environment variables. Skipping Infisical removes OIDC setup overhead and avoids syncing empty `.env` files to the VPS. If future features add secrets, Infisical can be layered into `deploy.yml` and `compose.prod.yaml` (`env_file`) following `service-postcard`'s pattern.
- **Alternatives considered**:
  - Mirroring `service-postcard`'s Infisical OIDC setup immediately: Unnecessary operational complexity for zero secrets.

### 3. Single-service hardened Docker Compose on shared `edge` network
- **Choice**: `deploy/compose.prod.yaml` defines one service `web` (`container_name: whv-462-web`) attached only to the external `edge` network (with alias `whv-462-web`), with no `internal` network (no sibling API container) and no `ports:` mapping. Hardening mirrors `service-postcard`: `read_only: true`, `tmpfs: [/tmp:noexec,nosuid,size=64m]`, `cap_drop: [ALL]`, `security_opt: [no-new-privileges:true]`, `mem_limit: 256m`, `cpus: 0.50`, JSON log rotation (`10m` x 3), and `HEALTHCHECK` probing `http://127.0.0.1:3000/healthz`.
- **Rationale**: Keeps the Lighthouse 2 GB RAM VPS footprint small (`256m` cap vs `512m` for Next.js) while preserving strict container isolation and zero exposed host ports.

### 4. GitHub Actions workflow topology & SHA pinning
- **Choice**:
  - `.github/workflows/ci.yml`: Triggers on `pull_request` and `push` to `master`, concurrency `ci-${{ github.ref }}` (`cancel-in-progress: true`), runs `bun install --frozen-lockfile`, `bun run check`, and `bun run build`.
  - `.github/workflows/deploy.yml`: Triggers on `workflow_run` (`workflows: ["CI"]`, `types: [completed]`, `branches: [master]`) and `workflow_dispatch`, concurrency `production-deploy` (`cancel-in-progress: false`). Two jobs: `build-web` (builds and pushes `ghcr.io/<owner>/work-holiday-visa:<sha12>` + `:latest` with GHA buildx cache) and `deploy` (connects via `tailscale/github-action` with `tag:ci`, configures SSH, `scp`s `deploy/compose.prod.yaml` to `/opt/work-holiday-visa/`, logs into GHCR, pulls and runs `docker compose -f compose.prod.yaml up -d --remove-orphans`, polls `docker inspect` for `whv-462-web` `healthy` status, prunes dangling images, and runs `curl -fsS "${PUBLIC_URL}/healthz"` smoke checks).
  - Pin all actions (`actions/checkout`, `oven-sh/setup-bun`, `docker/setup-buildx-action`, `docker/login-action`, `docker/build-push-action`, `tailscale/github-action`) to the exact commit SHAs already verified in `service-postcard`.
- **Rationale**: Exact operational parity with `service-postcard`, making multi-app maintenance trivial on the same VPS.

## Risks / Trade-offs

- **[Bun compatibility with `@sveltejs/adapter-node` runtime]** → Verify the built container locally with `docker build` and `docker run` hitting `/` and `/healthz` during implementation; `gcr.io/distroless/nodejs22-debian12:nonroot` is documented as a 2-line fallback if any Node HTTP edge case appears.
- **[`adapter-node` externalized `dependencies` at runtime]** → In `Dockerfile`, copy production `node_modules` (installed via `bun install --frozen-lockfile --production` in a `prod-deps` stage) or confirm `build/` is self-contained so runtime imports never fail with `Cannot find module`.
- **[First deploy before Caddy route is added]** → The live HTTPS smoke check against `${PUBLIC_SITE_URL}/healthz` will fail until the operator adds `deploy/Caddyfile.snippet` to `/opt/infra/Caddyfile` and reloads Caddy. Document this one-time prerequisite clearly in `docs/production.md`.
- **[Repository not yet initialized as Git / GitHub repo]** → Local workspace currently has no `.git` directory; workflows take effect once the repo is initialized on branch `master`, pushed to GitHub, and the `production` GitHub Environment secrets/variables are configured.

## Migration Plan

1. **One-time VPS setup**: On the Lighthouse VPS, append `deploy/Caddyfile.snippet` (with chosen subdomain, e.g., `whv.<name>.duckdns.org`) to `/opt/infra/Caddyfile`, validate and reload Caddy, and ensure `/opt/work-holiday-visa` is writable by `deploy` (the deploy job also runs `mkdir -p /opt/work-holiday-visa`, requiring `/opt` permissions or pre-creation by `root`).
2. **One-time GitHub setup**: Create GitHub Environment `production` with secrets `TS_OAUTH_CLIENT_ID`, `TS_OAUTH_SECRET`, `VPS_SSH_KEY`, `VPS_SSH_KNOWN_HOSTS`, `VPS_TAILSCALE_HOST`, `VPS_SSH_USER`, and variable `PUBLIC_SITE_URL` (e.g., `https://whv.<name>.duckdns.org`).
3. **First rollout**: Push to `master` (triggers `CI` → `Build & Deploy to VPS`) or manually run `workflow_dispatch`.
4. **Rollback**: Re-deploy any prior immutable SHA tag on the VPS via `GHCR_IMAGE_PREFIX=ghcr.io/<owner> IMAGE_TAG=<prev_sha12> docker compose -f /opt/work-holiday-visa/compose.prod.yaml up -d`, or re-run the workflow on an earlier commit.
