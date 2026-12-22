# Spec Delta

## Purpose

Protects the application behind invite-only Supabase authentication so user accounts and IELTS exam data remain private and scoped to each authenticated user while keeping operational health checks reachable.

## ADDED Requirements

### Requirement: Application routes require an authenticated session
The system SHALL require a verified authenticated session for all application pages and user-scoped API routes, redirecting unauthenticated browser requests to `/login` and returning HTTP `401` for unauthenticated API requests.

#### Scenario: Unauthenticated visitor accesses a protected page
- **WHEN** an unauthenticated user navigates to `/` or `/ielts`
- **THEN** the system redirects the request to `/login` with a safe relative redirect target

#### Scenario: Unauthenticated client calls a protected API endpoint
- **WHEN** an unauthenticated client sends a request to `/api/ielts/submissions` or `/api/policy-check`
- **THEN** the system responds with HTTP `401` and does not expose user or exam data

### Requirement: Operational health endpoint remains publicly accessible
The system SHALL exempt `/healthz`, `/login`, and `/auth/callback` from authentication redirects so container health checks, live smoke tests, and sign-in flows function without an existing session.

#### Scenario: Health check probes /healthz without cookies
- **WHEN** an unauthenticated request hits `GET /healthz`
- **THEN** the system responds with HTTP `200` and `{"status":"ok"}`

### Requirement: Users can sign in and sign out cleanly
The system SHALL provide a `/login` page supporting email-and-password sign-in (with public self-signup disabled by default) and a sign-out control in the authenticated navigation shell that invalidates the session and returns the user to `/login`.

#### Scenario: Valid credentials establish a session
- **WHEN** an invited user submits valid email and password credentials on `/login`
- **THEN** the system establishes an HTTP-only session cookie and redirects the user to their requested destination (defaulting to `/`)

#### Scenario: Invalid credentials show an error without leaking account existence
- **WHEN** a user submits invalid credentials on `/login`
- **THEN** the system displays a generic authentication error message and keeps the user on `/login`

#### Scenario: Authenticated user signs out
- **WHEN** an authenticated user activates the Sign Out action in the navigation shell
- **THEN** the system clears the active session and redirects to `/login`

### Requirement: Database records enforce strict per-user isolation
The system SHALL enforce Row Level Security (RLS) on all user-owned IELTS tables so authenticated users can only read or write their own submissions and read reviews belonging to their own submissions, while private exam answer keys remain inaccessible to browser clients.

#### Scenario: User attempts to read another user's submission
- **WHEN** an authenticated user queries `ielts_submissions` or `ielts_reviews` with another user's record ID
- **THEN** the database returns zero rows and denies modification

#### Scenario: Browser client attempts to read private exam answer keys
- **WHEN** an authenticated browser client queries `ielts_exam_keys`
- **THEN** the database denies access via RLS so answer keys are never exposed to the client
