# IssueFlow

IssueFlow is a private issue tracking application built with Next.js. It is designed to allow users to create, manage, track, and organize their own issues.

## Project Status

Under development — authentication backend and frontend, protected dashboard shell, and Create Issue backend implemented. Authentication milestone verification (including the latest logout changes), issue management frontend, remaining CRUD operations and end-to-end testing are pending. Full regression, coverage and production build verification are required before release.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js App Router, JavaScript, React, Tailwind CSS, TanStack React Query, React Hook Form |
| Backend | Next.js Route Handlers, PostgreSQL, Prisma ORM 6.12.0, custom session-based authentication, bcryptjs, Zod |
| Rate limiting | Upstash Redis, `@upstash/redis`, `@upstash/ratelimit` |
| Testing and quality | Vitest, V8 coverage, ESLint, Prettier; React Testing Library for component testing; Playwright for planned end-to-end testing |

## Implemented and Planned Features

Implemented:

- Registration, login, logout and current-user authentication.
- Protected dashboard shell and shared authentication UI.
- Create Issue API with authenticated ownership and shared validation.
- Centralized API error handling.

Planned:
- Private issue CRUD with ownership-based authorization.
- Issue status and priority management, search, filtering and pagination.
- Dashboard statistics and responsive, accessible UI.

## Software Design Principles

The architecture emphasizes separation of concerns, SOLID where applicable, low coupling, high cohesion, encapsulation, composition over inheritance, single source of truth, DRY, KISS, YAGNI, fail-fast validation and security by design. Patterns and abstraction layers are introduced only when justified by requirements.

## Prerequisites

- Node.js 22 LTS, npm and Git.
- A running local PostgreSQL server.
- An Upstash Redis database with read-write REST credentials and internet access.

No local Redis server, Memurai, Docker or WSL is required. Docker and CI/CD workflows are outside the current assessment implementation scope.

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/WALxPro/issueFlow.git
cd issueFlow
npm ci
```

### 2. Create the PostgreSQL database

Run in pgAdmin or PostgreSQL's SQL shell:

```sql
CREATE DATABASE issueflow;
```

Skip this command if the database already exists.

### 3. Create an Upstash Redis database

Open [Upstash Console](https://console.upstash.com/), create a Redis database, and copy its HTTPS REST URL and read-write REST token. A read-only token cannot update rate-limit counters.

### 4. Configure environment variables

Windows CMD:

```cmd
copy .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

Configure `.env`:

```env
APP_URL="http://localhost:3000"
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/issueflow?schema=public"
UPSTASH_REDIS_REST_URL="https://YOUR_ENDPOINT.upstash.io"
UPSTASH_REDIS_REST_TOKEN="YOUR_REST_TOKEN"
```

Replace placeholders with actual values. Adjust PostgreSQL username, host and port if needed; percent-encode special characters in database credentials. Never commit actual credentials or expose them using `NEXT_PUBLIC_` variables.

Check Redis connectivity:

```bash
node --env-file=.env -e "const { Redis } = require('@upstash/redis'); Redis.fromEnv().ping().then(console.log).catch(e => { console.error(e.message); process.exitCode = 1; })"
```

Expected response: `PONG`.

### 5. Apply migrations and generate Prisma Client

```bash
npx prisma migrate deploy
npx prisma generate
```

### 6. Start the application

```bash
npm run dev
```

Open http://localhost:3000/register to create an account, or http://localhost:3000/login to sign in. Successful login redirects to `/issues`, the protected dashboard. The dashboard currently contains a shell; the issue creation interface and remaining issue management features are pending.

## Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npm run test:integration` | Run integration tests |
| `npm run test:component` | Run React component tests |
| `npm run test:component:coverage` | Generate component coverage |
| `npx vitest` | Unit test watch mode |
| `npx vitest run --coverage` | Generate unit coverage |

## Architecture

IssueFlow follows a feature-based modular monolith within one Next.js application. Frontend features, backend business modules, infrastructure, security and shared validation have separate responsibilities.

Application flow:

```text
Frontend → React Query → API client → API Route Handler → Controller
                                                         ├── Authentication / authorization
                                                         ├── Validation / CSRF / rate limiting
                                                         └── Service → Repository → Prisma → PostgreSQL
                                      
Rate limiting → Shared Redis client → Upstash Redis
```

### Backend Infrastructure

| Module | Responsibility |
|---|---|
| `server/config/env.js` | Server-only environment validation |
| `server/db/prisma.js` | Shared Prisma client |
| `server/cache/redis.js` | Lazy, reusable Upstash Redis client |
| `server/http/errors.js` | Standardized API errors and responses |
| `server/http/request.js` | JSON parsing and validation |
| `server/modules/auth/password.js` | Password hashing and verification |
| `server/modules/auth/session.js` | Database-backed sessions |
| `server/security/csrf.js` | Trusted-origin checks for mutations |
| `server/security/rate-limit.js` | Reusable Redis-backed rate limiting |

Business services and controllers compose these utilities. Registration, login and issue creation use controller/service/repository layers. Current-user and logout controllers reuse session utilities directly; session utilities currently access Prisma without a separate repository. Shared Zod schemas in `src/shared/schemas/` provide a single source of truth for validation. Backend validation and authorization remain mandatory regardless of frontend checks.

### Rate Limiting

The reusable `enforceRateLimit({ key, namespace, points, duration })` utility uses Upstash's fixed-window algorithm. Duration is expressed in seconds. Namespaces separate API policies, and SHA-256 hashes pseudonymize identifiers in Redis keys. Policies are supplied by server-side callers, not by clients.

The utility rejects exceeded limits with HTTP 429 and Redis failures or SDK timeouts with HTTP 503 (fail closed). Fixed windows can permit bursts across window boundaries. Registration permits 5 requests per 15-minute fixed window per client. Login permits 20 requests per client and 5 per normalized email per 15-minute window; valid-format successful and unsuccessful attempts count toward the account limit. Account-wide limits may cause temporary targeted lockouts. Client identity uses a validated Vercel-forwarded IP in production on Vercel, otherwise a shared fallback identity. Deployment-specific header trust, Retry-After handling and production configuration remain to be verified. Redis is not the primary application database; dashboard caching is optional future work.

## Database Design

PostgreSQL models after removal of the obsolete RateLimit model:

| Model | Responsibility |
|---|---|
| User | Registered accounts |
| Session | Authentication sessions |
| Issue | User-owned issues |

Each user can own multiple issues and sessions. Rate-limit counters reside in Upstash Redis. Existing migration history is preserved; the obsolete RateLimit table is removed through a new migration.

### Database Management

```bash
npx prisma validate
npx prisma studio
npx prisma migrate status
```

When developing schema changes:

```bash
npx prisma migrate dev --name migration_name
```

Use `prisma migrate deploy` to apply existing migrations during setup and deployment.

## Testing

### Unit tests and coverage

```bash
npm test
npx vitest run --coverage
```

Unit tests use mocked infrastructure and do not require real Redis credentials or database writes.

### Integration tests

```bash
node tests/helpers/test-env.mjs
npm run test:integration
```

To run individual suites:

```bash
npm run test:integration -- tests/integration/database.test.js
npm run test:integration -- tests/integration/rate-limit.test.js
npm run test:integration -- tests/integration/register.test.js
npm run test:integration -- tests/integration/login.test.js
npm run test:integration -- tests/integration/logout.test.js
npm run test:integration -- tests/integration/create-issue.test.js
```

Integration tests load the same local `.env` configuration. No separate `.env.test` or `issueflow_test` database is required. The PostgreSQL safety guard restricts the configured database to local `issueflow` with the public schema; database tests also verify the connected database name. Test records use unique identifiers and scoped cleanup. Redis tests use unique namespaces and expiring counters, without global flush operations.

**Trade-off:** Sharing the development database reduces test isolation. Run integration tests only against disposable local development data and development Redis credentials, never production services. The PostgreSQL guard does not independently distinguish development and production Upstash databases. Fixed-window boundary timing and network availability can affect Redis integration tests.

### Authentication API

| Method | Endpoint | Success |
|---|---|---|
| POST | `/api/auth/register` | 201 with safe user data |
| POST | `/api/auth/login` | 200 with safe user data and session cookie |
| GET | `/api/auth/current-user` | 200 with authenticated user; 401 without a valid session |
| POST | `/api/auth/logout` | 204 with no response body |
| POST | `/api/issues` | 201 with newly created owner-scoped issue |

Logout is idempotent and clears only the current session. State-changing endpoints check trusted origin. Registration does not automatically log the user in.

### Logout verification

```bash
npx vitest run tests/unit/logout.controller.test.js
npm run test:integration -- tests/integration/logout.test.js
npm run test:component -- tests/component/auth/LogoutButton.test.jsx
```

Expected counts: 9 controller, 14 integration and 8 component tests. These are expected counts, not a verified latest passing report. Integration tests verify session deletion, old-token rejection, cookie options, isolation and CSRF. Component tests verify the API call, pending/error states, cancellation, private cache clearing and navigation. Actual cookie removal and browser history behavior require browser verification.

Manual verification: sign in, open `/issues`, log out, verify HTTP 204, cookie removal and redirection to `/login`. Confirm the current-user endpoint returns 401, direct dashboard access redirects to login, the Back button does not expose private data, and another account can sign in without seeing the previous account's cached data. Check the current session row is deleted using Prisma Studio. Repeat with a second session to confirm it remains valid.

### Testing Strategy

- Unit: isolated utilities, validation and business logic.
- Integration: real PostgreSQL and Redis operations; route-handler tests with mocked Next.js cookie context where necessary.
- Component: React rendering and interactions using React Testing Library and Vitest.
- End-to-end: complete user journeys with Playwright (planned).

Generated coverage and test reports are excluded from version control. Actual passing counts and coverage must be obtained by running the current test suites.

## Development Methodology

### Behavior-Driven Development (BDD)

Given-When-Then acceptance scenarios are documented in `docs/acceptance.feature` (B01–B16). Automated business-behavior tests reference corresponding identifiers as implemented. The feature file is an acceptance specification, not an executable Cucumber suite.

### Test-Driven Development (TDD)

Write tests, observe expected failures (RED), implement functionality (GREEN), verify and refactor. Preserve actual test evidence and meaningful RED/GREEN commits; do not manufacture historical results. See `docs/test-first-log.md`.

## Security

### Implemented security controls

- Server-only validated environment configuration and strict shared authentication schemas.
- Centralized error handling and generic unexpected-error responses.
- bcrypt password hashing and verification, with bcrypt-compatible password byte limits.
- Database-backed session utilities with hashed tokens, expiration, invalidation and HTTP-only cookies; secure cookies in production.
- Trusted-origin CSRF utility for state-changing requests.
- Redis-backed rate limiting on registration and login with fail-closed handling.
- Generic invalid-credentials responses and dummy bcrypt verification for unknown accounts to reduce timing differences.
- Server-side protected dashboard and authenticated issue creation with explicit owner assignment.
- Logout deletes the current database session, clears the cookie, cancels pending queries, clears the TanStack Query cache, and navigates to login using Next.js router replacement and refresh.

### Pending integration and audit

- Ownership checks on remaining issue operations.
- Deployment-specific client identity trust, Retry-After handling and production Redis configuration.
- Browser-level logout, history and private-state verification; full regression and security audit.

## Version Control

Git and GitHub are used with the main branch and meaningful conventional commits. Environment secrets, installed dependencies, build artifacts and generated reports are excluded. Commit migrations and dependency lockfiles. Do not commit `.env` or actual credentials.

## Development Progress

### Foundation and backend infrastructure

- [x] Next.js project and modular architecture.
- [x] PostgreSQL, Prisma and initial migrations.
- [x] BDD acceptance specification and TDD setup.
- [x] Vitest and coverage configuration.
- [x] Environment validation and centralized HTTP utilities.
- [x] Shared authentication schemas.
- [x] Password hashing and session utilities.
- [x] CSRF utility.
- [x] Local integration test configuration.
- [x] Upstash connection and reusable rate limiter implementation.
- [x] Remove obsolete RateLimit model through a new migration.
- [ ] Verify complete current unit and integration suites.

### Backend functionality

- [x] Authentication service and register, login, logout, current-user APIs (implementation).
- [x] Create Issue schema and API (implementation).
- [ ] Remaining issue CRUD APIs and ownership checks.
- [ ] Search, filtering and pagination.
- [ ] Dashboard statistics.
- [ ] API integration tests and backend security audit.

### Frontend

- [x] Design tokens and reusable UI components.
- [x] React Query provider and API client.
- [x] Authentication forms, protected dashboard shell and logout UI (implementation).
- [ ] Issue management interface, filters, pagination and statistics.
- [ ] Responsive UI, loading, empty and error states.

### Final Verification

- [x] Authentication component test suites authored.
- [ ] Latest authentication regression and browser/E2E verification.
- [ ] Coverage, security, lint and production build verification.
- [ ] API documentation and final setup instructions.
- [ ] Production deployment.

## Project Structure

```text
issueFlow/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── public/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   └── issues/
│   │   ├── globals.css
│   │   └── layout.jsx
│   ├── components/
│   │   ├── ui/
│   │   └── layout/
│   ├── features/
│   │   ├── auth/
│   │   └── issues/
│   ├── lib/
│   ├── providers/
│   ├── server/
│   │   ├── cache/redis.js
│   │   ├── config/env.js
│   │   ├── db/prisma.js
│   │   ├── http/
│   │   │   ├── errors.js
│   │   │   └── request.js
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.controller.js
│   │   │   │   ├── auth.service.js
│   │   │   │   ├── auth.repository.js
│   │   │   │   ├── password.js
│   │   │   │   └── session.js
│   │   │   └── issues/
│   │   │       ├── issue.controller.js
│   │   │       ├── issue.service.js
│   │   │       └── issue.repository.js
│   │   └── security/
│   │       ├── client-identity.js
│   │       ├── csrf.js
│   │       └── rate-limit.js
│   └── shared/
│       ├── constants/
│       └── schemas/
│           ├── auth.schema.js
│           └── issue.schema.js
├── tests/
│   ├── unit/
│   ├── integration/
│   │   ├── database.test.js
│   │   ├── rate-limit.test.js
│   │   ├── register.test.js
│   │   ├── login.test.js
│   │   ├── logout.test.js
│   │   └── create-issue.test.js
│   ├── component/
│   ├── e2e/
│   └── helpers/
│       ├── server-only.js
│       └── test-env.mjs
├── docs/
│   ├── decisions/
│   ├── acceptance.feature
│   └── test-first-log.md
├── .env.example
├── .gitignore
├── vitest.config.mjs
├── vitest.integration.config.mjs
├── vitest.component.config.mjs
├── package.json
├── package-lock.json
└── README.md
```

This is a high-level structure; some directories remain planned and will be populated incrementally. The latest local repository contents have not been independently inspected.

## Deployment (Planned)

The intended deployment is a single Next.js application on Vercel, with managed PostgreSQL (such as Neon) and Upstash Redis. Production database credentials, Redis credentials and the deployed `APP_URL` must be configured separately. Apply Prisma migrations to the intended production database and verify the production build before release. Local dummy records need not be transferred. Deployment has not yet been verified.
