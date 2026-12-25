# Spec Delta

## ADDED Requirements

### Requirement: CI verifies deployment manifests, container build, and frontend dependency updates
The pull-request CI workflow SHALL run `make deploy-check` and verify that `frontend/Dockerfile` builds cleanly in addition to frozen dependency install, lint, unit tests, and production bundle build. `frontend/package.json` SHALL define a `"test": "bun test"` script, and `.github/dependabot.yml` SHALL monitor the `npm` ecosystem for `/frontend`.

#### Scenario: Pull request introduces a Dockerfile or deploy manifest regression
- **WHEN** a pull request breaks `frontend/Dockerfile` or `deploy/values.yaml`
- **THEN** the CI workflow fails before merge
