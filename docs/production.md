# Production Deployment (`service-visa-journey`)

`service-visa-journey` deploys as a single hardened SvelteKit container (`service-visa-journey-web`) on the Lighthouse VPS under `/opt/service-visa-journey`, attached to the shared external Docker network `edge` behind `/opt/infra` Caddy.

## 1. One-Time VPS Setup

These steps assume the Lighthouse VPS, Tailscale, Docker, and `/opt/infra` Caddy stack are already provisioned.

1. **Create the deployment directory** owned by the SSH deploy user (`VPS_SSH_USER`):
   ```bash
   sudo mkdir -p /opt/service-visa-journey
   sudo chown "${VPS_SSH_USER}:${VPS_SSH_USER}" /opt/service-visa-journey
   ```
2. **Ensure the shared `edge` Docker network exists**:
   ```bash
   docker network inspect edge >/dev/null 2>&1 || docker network create edge
   ```
3. **Expose the service in `/opt/infra/Caddyfile`**:
   Append the site block from `deploy/Caddyfile.snippet` (`visa.luminoid.duckdns.org`), then validate and reload Caddy:
   ```bash
   docker exec edge-caddy caddy validate --config /etc/caddy/Caddyfile
   docker exec edge-caddy caddy reload --config /etc/caddy/Caddyfile
   ```
   > Complete this before the first deployment so the post-deploy HTTPS smoke check against `${PUBLIC_SITE_URL}/healthz` succeeds.

## 2. One-Time GitHub Environment Setup

Create a GitHub Environment named **`production`** in repository settings and configure the following secrets and variables:

### Secrets (`production` environment)

| Secret | Description |
| --- | --- |
| `TS_OAUTH_CLIENT_ID` | Tailscale OAuth client ID authorized for `tag:ci` |
| `TS_OAUTH_SECRET` | Tailscale OAuth client secret |
| `VPS_SSH_KEY` | Private SSH key for the VPS deploy user |
| `VPS_SSH_KNOWN_HOSTS` | Optional SSH `known_hosts` entry for strict host verification |
| `VPS_TAILSCALE_HOST` | Lighthouse VPS Tailscale IP or MagicDNS hostname |
| `VPS_SSH_USER` | SSH username on the Lighthouse VPS |

### Variables (`production` environment)

| Variable | Description |
| --- | --- |
| `PUBLIC_SITE_URL` | Public HTTPS origin without trailing slash (`https://visa.luminoid.duckdns.org`), used by the live `/healthz` smoke check |

## 3. Rollout Flow

1. **CI (`.github/workflows/ci.yml`)** runs on every pull request and push to `master`:
   - `bun install --frozen-lockfile`
   - `bun run check`
   - `bun run build`
2. **Build & Deploy (`.github/workflows/deploy.yml`)** triggers automatically when `CI` succeeds on a `push` to `master` (or manually via `workflow_dispatch`):
   - `build-web` builds a `linux/amd64` image from `Dockerfile` and pushes `ghcr.io/darrel26/service-visa-journey:<sha12>` and `:latest`.
   - `deploy` joins Tailscale (`tag:ci`), copies `deploy/compose.prod.yaml` to `/opt/service-visa-journey/compose.prod.yaml`, pulls the exact `<sha12>` image, runs `docker compose -f compose.prod.yaml up -d --remove-orphans`, waits for Docker `HEALTHCHECK` on `service-visa-journey-web` to report `healthy`, prunes dangling images, and verifies `${PUBLIC_SITE_URL}/healthz` returns HTTP 200 with `"status":"ok"`.

## 4. Rollback

Every deployment is tagged with its immutable 12-character Git commit SHA. To roll back on the VPS:

```bash
cd /opt/service-visa-journey
GHCR_IMAGE_PREFIX=ghcr.io/darrel26 IMAGE_TAG=<previous_sha12> \
  docker compose -f compose.prod.yaml pull
GHCR_IMAGE_PREFIX=ghcr.io/darrel26 IMAGE_TAG=<previous_sha12> \
  docker compose -f compose.prod.yaml up -d --remove-orphans
```

Alternatively, revert the commit on `master` or trigger `Build & Deploy to VPS` via `workflow_dispatch` on a previous commit.
