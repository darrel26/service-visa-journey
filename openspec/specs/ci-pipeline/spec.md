# ci-pipeline Specification

## Purpose

Ensures every pull request and push targeting the `master` branch is automatically verified for reproducible dependency installation, static type correctness, and a clean production build before deployment.

## Requirements

### Requirement: CI workflow triggers on pull requests and pushes to master
The CI pipeline SHALL run automatically on pull requests targeting `master` and on pushes to `master`, cancelling superseded in-progress runs for the same Git reference.

#### Scenario: Pull request opened against master
- **WHEN** a pull request is opened or updated targeting `master`
- **THEN** the CI workflow starts and cancels any earlier in-progress CI run for that pull request ref

#### Scenario: Commit pushed to master
- **WHEN** a commit is pushed to `master`
- **THEN** the CI workflow runs with read-only repository contents permissions

### Requirement: CI verifies frozen dependencies, static checks, and production build
The CI pipeline SHALL install dependencies from the committed lockfile without mutation, run static type and Svelte template checks, and verify that the production bundle builds without errors.

#### Scenario: All verification stages succeed
- **WHEN** dependencies match the lockfile, static checks pass, and the production build succeeds
- **THEN** the CI workflow concludes with status `success`

#### Scenario: Lockfile drift or typecheck error
- **WHEN** the lockfile is out of sync with `package.json` or static type checking reports an error
- **THEN** the CI workflow fails and blocks downstream automatic deployment

### Requirement: CI verifies deployment manifests, container build, and frontend dependency updates
The pull-request CI workflow SHALL run `make deploy-check` and verify that `frontend/Dockerfile` builds cleanly in addition to frozen dependency install, lint, unit tests, and production bundle build. `frontend/package.json` SHALL define a `"test": "bun test"` script, and `.github/dependabot.yml` SHALL monitor the `npm` ecosystem for `/frontend`.

#### Scenario: Pull request introduces a Dockerfile or deploy manifest regression
- **WHEN** a pull request breaks `frontend/Dockerfile` or `deploy/values.yaml`
- **THEN** the CI workflow fails before merge
