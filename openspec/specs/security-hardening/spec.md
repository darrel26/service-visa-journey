# security-hardening Specification

## Purpose

Enforces cross-boundary security invariants across server endpoints, Supabase RLS and column privileges, client storage and URL sanitization, HTTP security headers, and owner CLI scripts.

## Requirements

### Requirement: Outbound policy checks block cross-host and protocol-downgrade redirects
The policy-check endpoint SHALL validate every redirect hop against the HTTPS scheme and allowed government/scholarship host allowlist (never following redirects blindly), SHALL rate-limit requests per authenticated user, and SHALL reject malformed non-object source items cleanly with HTTP 400/structured per-item errors instead of throwing HTTP 500.

#### Scenario: Allowlisted host redirects to an external or HTTP URL
- **WHEN** an allowlisted policy URL responds with a 301/302 redirect to a non-allowlisted host or an `http://` URL
- **THEN** the endpoint refuses to follow the redirect and reports an error for that source

#### Scenario: Malformed source entry in request body
- **WHEN** a client posts `{"sources": [null]}` to `/api/policy-check`
- **THEN** the endpoint returns a structured per-item failure without throwing an unhandled HTTP 500

### Requirement: Database column privileges, RLS, and payload bounds protect IELTS submissions
The database SHALL restrict `authenticated` `INSERT` and `UPDATE` privileges on `ielts_submissions` to student-owned columns only, SHALL require `ielts_submissions` rows to reference a published exam matching the submission's `skill`, and SHALL bound stored `answers` payload size. Server-side submission persistence SHALL enforce a maximum payload size and filter answer keys against the exam's valid question/task IDs.

#### Scenario: Authenticated client attempts to forge reviewer timestamps or reference an unpublished exam
- **WHEN** an authenticated client attempts to write `claimed_at`, `reviewed_at`, or an unpublished `exam_id` via PostgREST
- **THEN** PostgreSQL rejects the statement via column-level privileges or RLS `WITH CHECK`

### Requirement: Bounded in-memory rate limiter prevents memory exhaustion
The authentication rate limiter SHALL enforce a hard upper bound on tracked buckets with oldest-entry eviction and throttled expired-entry sweeps so high-cardinality failure floods cannot exhaust container memory.

#### Scenario: High-cardinality login failure flood
- **WHEN** failed login attempts arrive from more than the maximum bucket cap within one window
- **THEN** the rate limiter evicts oldest buckets without unbounded memory growth

### Requirement: External URLs are sanitized and workspace localStorage is isolated per user
Workspace backup imports and user-entered source URLs SHALL permit only `https:` and `http:` schemes (rejecting `javascript:`, `data:`, and other executable schemes), SHALL validate imported numeric/date/enum shapes before persisting, and SHALL isolate workspace `localStorage` by authenticated user identity so signing out on a shared browser does not leak journeys or balances to another user.

#### Scenario: Importing a backup JSON containing a javascript URI
- **WHEN** a user imports a workspace JSON file containing `javascript:alert(1)` as a policy or checklist source URL
- **THEN** the sanitizer strips the unsafe URL and no executable `href` is rendered

#### Scenario: Second user signs in on a shared browser
- **WHEN** User A signs out and User B signs in on the same browser
- **THEN** User B does not see User A's saved journeys, financial balances, or checklist notes

### Requirement: Security response headers and private-key leak scanning cover all surfaces
The application SHALL emit `Content-Security-Policy` (including `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`. Owner CLI scripts SHALL avoid raw PostgREST `.or()` filter interpolation on `topic_fingerprint` and SHALL scan all student-visible review fields (`summary`, `strengths`, `improvements`, `criteria_scores` comments, `item_feedback` notes, and `suggestions`) against `privateKeyPhrases`.

#### Scenario: Framing attempt against authenticated workspace
- **WHEN** an external origin attempts to embed the application in an `<iframe>`
- **THEN** response headers (`X-Frame-Options: DENY` and CSP `frame-ancestors 'none'`) block framing

#### Scenario: Review contains private key text in suggestions or item notes
- **WHEN** a draft review includes a private rubric or answer-key phrase inside `suggestions` or `item_feedback[].note`
- **THEN** `publish-review` validation rejects the review before writing to Supabase
