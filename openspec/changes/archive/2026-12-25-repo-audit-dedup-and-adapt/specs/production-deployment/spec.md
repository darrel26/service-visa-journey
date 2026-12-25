# Spec Delta

## ADDED Requirements

### Requirement: Proxy origin configuration, readiness verification, and accurate deployment docs
`deploy/values.yaml` SHALL explicitly configure `ORIGIN`, `ADDRESS_HEADER`, and `XFF_DEPTH` so `@sveltejs/adapter-node` enforces `Secure` cookies, CSRF origin validation, and per-client IP rate limiting behind TLS termination. `GET /readyz` SHALL return HTTP `503` when public Supabase configuration is missing (while `GET /healthz` remains an unconditional liveness probe). `docs/production.md` SHALL reflect the live ArgoCD/Helm GitOps deployment workflow.

#### Scenario: Container starts without public Supabase configuration
- **WHEN** `PUBLIC_SUPABASE_URL` or `PUBLIC_SUPABASE_PUBLISHABLE_KEY` is unset
- **THEN** `GET /healthz` returns HTTP 200 and `GET /readyz` returns HTTP 503
