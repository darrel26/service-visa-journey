# Proposal

## Why

`work-holiday-visa` (`whv-462-prep`) currently has no automated CI verification, container build, or production deployment pipeline, and still uses `@sveltejs/adapter-auto` which cannot run inside a self-hosted Docker container. Adding GitHub Actions CI/CD mirroring `service-postcard`'s proven GHCR + Tailscale + Lighthouse VPS deployment model enables zero-touch, reproducible, hardened deployments behind the existing shared Caddy ingress.

## What Changes

- Switch SvelteKit's adapter from `@sveltejs/adapter-auto` to `@sveltejs/adapter-node` so the app builds a standalone Node/Bun-compatible HTTP server that preserves the `/healthz` endpoint.
- Add a multi-stage `Dockerfile` (`oven/bun:1-alpine` builder → non-root `oven/bun:1-distroless` runtime) and `.dockerignore` for minimal, reproducible `linux/amd64` container images.
- Add `.github/workflows/ci.yml` to run frozen-lockfile Bun install, `bun run check` (`svelte-kit sync` + `svelte-check`), and `bun run build` on pull requests and pushes to `master`.
- Add `.github/workflows/deploy.yml` triggered after successful `CI` runs on `master` (or via `workflow_dispatch`) to build and push SHA-tagged + `latest` images to GHCR, connect to the Lighthouse VPS over Tailscale + SSH, sync `deploy/compose.prod.yaml` to `/opt/work-holiday-visa`, pull and restart the container, verify internal Docker `HEALTHCHECK` readiness, and run live HTTPS smoke checks against `PUBLIC_SITE_URL/healthz`.
- Add `deploy/compose.prod.yaml` for a hardened single-container stack (`whv-462-web`, read-only rootfs, dropped capabilities, resource limits, external `edge` network, zero published host ports).
- Add `deploy/Caddyfile.snippet` and concise `docs/production.md` documenting how to expose the service through the shared `/opt/infra` Caddy ingress and configure GitHub `production` environment secrets/variables.

## Capabilities

### New Capabilities
- `ci-pipeline`: Automated GitHub Actions verification of dependencies, static types (`svelte-check`), and production builds on pull requests and pushes to `master`.
- `production-deployment`: Containerized SvelteKit runtime (`@sveltejs/adapter-node` on `oven/bun:1-distroless`), GHCR image publishing, hardened Docker Compose runtime on the shared `edge` network, and automated Tailscale + SSH deployment to `/opt/work-holiday-visa` with readiness and HTTPS smoke checks.

### Modified Capabilities

## Impact

- **Dependencies & Build Config**: Replaces `@sveltejs/adapter-auto` with `@sveltejs/adapter-node` in `package.json`, `bun.lock`, and `svelte.config.js`.
- **Container & Deployment Artifacts**: Adds `Dockerfile`, `.dockerignore`, `deploy/compose.prod.yaml`, `deploy/Caddyfile.snippet`, and `docs/production.md`.
- **CI/CD Workflows**: Adds `.github/workflows/ci.yml` and `.github/workflows/deploy.yml` targeting `master` and the `production` GitHub Environment (reusing Tailscale/SSH secrets and a `PUBLIC_SITE_URL` environment variable; no Infisical dependency).
- **VPS Infrastructure**: Deploys into `/opt/work-holiday-visa` on the existing Lighthouse VPS and attaches to the external `edge` Docker network behind `/opt/infra` Caddy.
