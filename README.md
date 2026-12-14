# IssueFlow

IssueFlow is a private issue tracking application built with Next.js. It is designed to allow users to create, manage, track, and organize their own issues.

## Project Status

Under development — backend infrastructure implemented; authentication and issue API implementation is next. Full test-suite verification is required before marking this milestone complete.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend (planned) | Next.js App Router, JavaScript, React, Tailwind CSS, TanStack React Query, React Hook Form |
| Backend | Next.js Route Handlers, PostgreSQL, Prisma ORM 6.12.0, custom session-based authentication, bcryptjs, Zod |
| Rate limiting | Upstash Redis, `@upstash/redis`, `@upstash/ratelimit` |
| Testing and quality | Vitest, V8 coverage, ESLint, Prettier; React Testing Library and Playwright for frontend testing |

## Planned Features

- Registration, login, logout and current-user authentication.
- Private issue CRUD with ownership-based authorization.
- Issue status and priority management, search, filtering and pagination.
- Dashboard statistics and responsive, accessible UI.
- Shared validation and centralized API error handling.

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

Open http://localhost:3000. Authentication and issue functionality are not yet complete at this milestone.

## Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npm run test:integration` | Run integration tests |
| `npx vitest` | Unit test watch mode |
| `npx vitest run --coverage` | Generate unit coverage |

## Architecture

IssueFlow follows a feature-based modular monolith within one Next.js application. Frontend features, backend business modules, infrastructure, security and shared validation have separate responsibilities.

Intended application flow:

```text
Frontend → React Query → API Route Handler
                             ├── Authentication / authorization
                             ├── Validation / CSRF / rate limiting
                             └── Service Layer → Prisma → PostgreSQL
                                      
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

Business services and route handlers will compose these utilities. Shared Zod schemas in `src/shared/schemas/` provide a single source of truth for validation. Backend validation and authorization remain mandatory regardless of frontend checks.

### Rate Limiting

The reusable `enforceRateLimit({ key, namespace, points, duration })` utility uses Upstash's fixed-window algorithm. Duration is expressed in seconds. Namespaces separate API policies, and SHA-256 hashes pseudonymize identifiers in Redis keys. Policies are supplied by server-side callers, not by clients.

The utility rejects exceeded limits with HTTP 429 and Redis failures or SDK timeouts with HTTP 503 (fail closed). Fixed windows can permit bursts across window boundaries. Authentication route integration, trusted client identification and Retry-After handling remain pending. Redis is not the primary application database; dashboard caching is optional future work.

## Database Design

Target PostgreSQL models following removal of the obsolete RateLimit model:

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
```

Integration tests load the same local `.env` configuration. No separate `.env.test` or `issueflow_test` database is required. The PostgreSQL safety guard restricts the configured database to local `issueflow` with the public schema; database tests also verify the connected database name. Test records use unique identifiers and scoped cleanup. Redis tests use unique namespaces and expiring counters, without global flush operations.

**Trade-off:** Sharing the development database reduces test isolation. Run integration tests only against disposable local development data and development Redis credentials, never production services. The PostgreSQL guard does not independently distinguish development and production Upstash databases. Fixed-window boundary timing and network availability can affect Redis integration tests.

### Testing Strategy

- Unit: isolated utilities, validation and business logic.
- Integration: real PostgreSQL and Redis operations; API and authorization tests as routes are implemented.
- Component: React rendering and interactions (planned).
- End-to-end: complete user journeys with Playwright (planned).

Generated coverage and test reports are excluded from version control. Actual passing counts and coverage must be obtained by running the current test suites.

## Development Methodology

### Behavior-Driven Development (BDD)

Given-When-Then acceptance scenarios are documented in `docs/acceptance.feature` (B01–B16). Automated business-behavior tests reference corresponding identifiers as implemented. The feature file is an acceptance specification, not an executable Cucumber suite.

### Test-Driven Development (TDD)

Write tests, observe expected failures (RED), implement functionality (GREEN), verify and refactor. Preserve actual test evidence and meaningful RED/GREEN commits; do not manufacture historical results. See `docs/test-first-log.md`.

## Security

### Infrastructure implemented

- Server-only validated environment configuration and strict shared authentication schemas.
- Centralized error handling and generic unexpected-error responses.
- bcrypt password hashing and verification, with bcrypt-compatible password byte limits.
- Database-backed session utilities with hashed tokens, expiration, invalidation and HTTP-only cookies; secure cookies in production.
- Trusted-origin CSRF utility for state-changing requests.
- Redis-backed rate limiting utility with fail-closed handling.

### Pending integration and audit

- Wire validation, sessions, CSRF and rate limiting into actual authentication routes.
- Ownership checks on every protected issue operation.
- Trusted client identification, Retry-After handling and production Redis configuration.
- Private frontend cache clearing on logout and end-to-end security verification.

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
- [ ] Verify complete unit and integration suites and obsolete RateLimit model removal.

### Backend functionality

- [ ] Authentication service and register, login, logout, me APIs.
- [ ] Shared issue schemas and CRUD APIs.
- [ ] Ownership-based authorization.
- [ ] Search, filtering and pagination.
- [ ] Dashboard statistics.
- [ ] API integration tests and backend security audit.

### Frontend

- [ ] Design tokens and reusable accessible UI components.
- [ ] React Query provider and API client.
- [ ] Authentication forms and protected dashboard.
- [ ] Issue management interface, filters, pagination and statistics.
- [ ] Responsive UI, loading, empty and error states.

### Final Verification

- [ ] Component and E2E tests.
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
│   │   ├── layout.js
│   │   └── page.js
│   ├── components/ui/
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
│   │   │   │   ├── password.js
│   │   │   │   └── session.js
│   │   │   └── issues/
│   │   └── security/
│   │       ├── csrf.js
│   │       └── rate-limit.js
│   └── shared/
│       ├── constants/
│       └── schemas/auth.schema.js
├── tests/
│   ├── unit/
│   ├── integration/
│   │   ├── database.test.js
│   │   └── rate-limit.test.js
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
├── package.json
├── package-lock.json
└── README.md
```

Some directories are planned and will be populated incrementally.

## Deployment (Planned)

The intended deployment is a single Next.js application on Vercel, with managed PostgreSQL (such as Neon) and Upstash Redis. Production database credentials, Redis credentials and the deployed `APP_URL` must be configured separately. Apply Prisma migrations to the intended production database and verify the production build before release. Local dummy records need not be transferred. Deployment has not yet been verified.
