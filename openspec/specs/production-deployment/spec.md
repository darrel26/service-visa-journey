# production-deployment Specification

## Purpose

Defines containerized delivery and automated production deployment of the `service-visa-journey` application to the Lighthouse VPS via GHCR, Tailscale, SSH, and the shared Caddy edge network with automated readiness and HTTPS smoke verification.

## Requirements

### Requirement: Production container image runs hardened and exposes healthz
The production container image SHALL package the compiled standalone server as a non-root `linux/amd64` container that listens on port `3000`, serves the application and `/healthz` endpoint, and defines a container health check against `http://127.0.0.1:3000/healthz`.

#### Scenario: Healthy container startup
- **WHEN** the container starts in production mode
- **THEN** it listens on `0.0.0.0:3000` as a non-root user and responds with HTTP 200 and `{"status":"ok","service":"service-visa-journey"}` on `GET /healthz`

#### Scenario: Container health check failure
- **WHEN** the HTTP server fails to respond with a non-5xx status on `http://127.0.0.1:3000/healthz`
- **THEN** the container health check exits non-zero and Docker marks the container unhealthy

### Requirement: Automated deployment triggers only after successful master CI or manual dispatch
The deployment workflow SHALL run only when the `CI` workflow completes with conclusion `success` for a `push` event on `master`, or when explicitly triggered via `workflow_dispatch`, and SHALL serialize production deployments without cancelling an active deploy.

#### Scenario: Push to master passes CI
- **WHEN** the `CI` workflow succeeds on a `push` to `master`
- **THEN** the deployment workflow checks out the exact tested commit SHA and proceeds to build and deploy

#### Scenario: Pull request passes CI
- **WHEN** the `CI` workflow succeeds on a `pull_request` event
- **THEN** the deployment workflow skips the build and deploy jobs

#### Scenario: Concurrent deploy requested
- **WHEN** a second deployment is triggered while a production deployment is already running
- **THEN** the second run waits in the `production-deploy` concurrency group without cancelling the active deployment

### Requirement: Container images are published to GHCR with immutable SHA tags
The build job SHALL build a `linux/amd64` image and push it to GitHub Container Registry (`ghcr.io/<owner>/service-visa-journey`) tagged with both the 12-character commit SHA and `latest`.

#### Scenario: Image build and push succeeds
- **WHEN** the build job runs for a qualifying commit
- **THEN** GHCR receives `ghcr.io/<owner>/service-visa-journey:<sha12>` and `ghcr.io/<owner>/service-visa-journey:latest` and outputs the image prefix and SHA tag for the deploy job

### Requirement: Production stack runs hardened on the shared edge network
The production Docker Compose stack SHALL run the `service-visa-journey-frontend` service on the external `edge` network with no published host ports, read-only root filesystem, dropped Linux capabilities, `no-new-privileges`, memory/CPU limits, and bounded JSON log rotation.

#### Scenario: Compose deployment on VPS
- **WHEN** the stack is started from `/opt/service-visa-journey/compose.prod.yaml` with `GHCR_IMAGE_PREFIX` and `IMAGE_TAG`
- **THEN** `service-visa-journey-frontend` attaches to the external `edge` network with network alias `service-visa-journey-frontend`, exposes no host ports, and starts with hardened container security constraints

### Requirement: VPS deployment connects privately via Tailscale and verifies readiness
The deploy job SHALL connect to the Lighthouse VPS over Tailscale and SSH, sync `deploy/compose.prod.yaml` to `/opt/service-visa-journey`, pull and restart the container with the exact built SHA tag, verify Docker reports `service-visa-journey-frontend` as `healthy`, and prune dangling images.

#### Scenario: Successful VPS rollout
- **WHEN** the deploy job syncs the compose manifest, pulls the SHA-tagged image, and restarts the stack
- **THEN** the job waits until `service-visa-journey-frontend` reports Docker health status `healthy` and prunes unused images

#### Scenario: Container fails internal readiness check
- **WHEN** `service-visa-journey-frontend` becomes `unhealthy` or does not become `healthy` within the timeout
- **THEN** the deploy job prints recent container logs and exits with a non-zero status

### Requirement: Live HTTPS smoke check verifies public ingress
After container readiness succeeds, the deploy job SHALL verify live external reachability by requesting `${SITE_URL}/healthz` and asserting a `200` response containing `"status":"ok"`.

#### Scenario: Public endpoint is reachable and healthy
- **WHEN** `SITE_URL` is configured in the `production` GitHub Environment and Caddy routes traffic to `service-visa-journey-frontend:3000`
- **THEN** the smoke check receives HTTP 200 with `"status":"ok"` and the deploy job succeeds

#### Scenario: Missing SITE_URL or failing public healthz
- **WHEN** `SITE_URL` is unset or `${SITE_URL}/healthz` does not return `"status":"ok"` within retry limits
- **THEN** the deploy job fails with a descriptive error message

### Requirement: Proxy origin configuration, readiness verification, and accurate deployment docs
`deploy/values.yaml` SHALL explicitly configure `ORIGIN`, `ADDRESS_HEADER`, and `XFF_DEPTH` so `@sveltejs/adapter-node` enforces `Secure` cookies, CSRF origin validation, and per-client IP rate limiting behind TLS termination. `GET /readyz` SHALL return HTTP `503` when public Supabase configuration is missing (while `GET /healthz` remains an unconditional liveness probe). `docs/production.md` SHALL reflect the live ArgoCD/Helm GitOps deployment workflow.

#### Scenario: Container starts without public Supabase configuration
- **WHEN** `PUBLIC_SUPABASE_URL` or `PUBLIC_SUPABASE_PUBLISHABLE_KEY` is unset
- **THEN** `GET /healthz` returns HTTP 200 and `GET /readyz` returns HTTP 503
