# IssueFlow

IssueFlow is a private issue-tracking application built with Next.js. Authenticated users can create, find, update, and delete only their own issues.

## Features

- Account registration, login, logout, and protected routes.
- Database-backed, HTTP-only sessions.
- Private issue CRUD: create, view, edit, and delete.
- Issue status (`OPEN`, `IN_PROGRESS`, `RESOLVED`) and priority (`LOW`, `MEDIUM`, `HIGH`).
- Search, status and priority filters, and pagination.
- Client-side data fetching and cache invalidation with TanStack React Query.
- Server-side validation, trusted-origin checks for mutations, ownership enforcement, and rate limiting for authentication endpoints.
- Unit, integration, component, and Playwright end-to-end test suites.

## Tech Stack

| Area | Technologies |
| --- | --- |
| Application | Next.js 16, React 19, JavaScript, Tailwind CSS |
| Data | PostgreSQL, Prisma ORM |
| Forms and client state | React Hook Form, Zod, TanStack React Query |
| Authentication and security | bcryptjs, database sessions, Upstash Redis rate limiting |
| Testing | Vitest, React Testing Library, Playwright, axe-core/playwright |

## Prerequisites

- Node.js 22 LTS and npm
- PostgreSQL running locally
- An Upstash Redis database with read/write REST credentials

## Getting Started

### 1. Install dependencies

```bash
git clone https://github.com/WALxPro/issueFlow.git
cd issueFlow
npm ci
```

### 2. Create the database

```sql
CREATE DATABASE issueflow;
```

### 3. Configure the environment

Copy `.env.example` to `.env`, then provide your PostgreSQL and Upstash credentials.

```env
APP_URL="http://localhost:3000"
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/issueflow?schema=public"
UPSTASH_REDIS_REST_URL="https://YOUR_ENDPOINT.upstash.io"
UPSTASH_REDIS_REST_TOKEN="YOUR_REST_TOKEN"
```

Use `copy .env.example .env` on Windows Command Prompt, or `cp .env.example .env` on Linux/macOS. Never commit `.env` or expose secrets through `NEXT_PUBLIC_` variables.

### Test Redis isolation

Integration and E2E tests use the Redis credentials in `.env` and a unique
rate-limit key prefix per test run. The prefix is enabled only by the test
configs; production retains the `issueflow:<policy>` prefix. Test namespaces
isolate counters, not Redis databases, so first verify that `DATABASE_URL`
and the Upstash endpoint in `.env` are non-production resources. The test
setup enforces the local `issueflow` database and requires
`ISSUEFLOW_TEST_REDIS_NON_PRODUCTION=1` in `.env` as an explicit confirmation
before running integration or E2E tests. Tests never flush Redis.

### 4. Apply migrations and run the app

```bash
npx prisma migrate deploy
npx prisma generate
npm run dev
```

Visit [http://localhost:3000/register](http://localhost:3000/register) to create an account. After login, the issue workspace is available at `/issues`.

## Available Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npm run test:coverage` | Run unit tests with V8 coverage |
| `npm run test:integration` | Run integration tests |
| `npm run test:component` | Run component tests |
| `npm run test:component:coverage` | Run component tests with coverage |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run test:e2e:headed` | Run E2E tests in a visible browser |
| `npm run test:e2e:ui` | Open the Playwright test UI |
| `npm run test:e2e:report` | Open the latest Playwright HTML report |

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register an account |
| `POST` | `/api/auth/login` | Create a session |
| `POST` | `/api/auth/logout` | Revoke the current session |
| `GET` | `/api/auth/current-user` | Return the authenticated user |
| `GET` | `/api/issues` | List the current user's issues |
| `POST` | `/api/issues` | Create an issue |
| `GET` | `/api/issues/:id` | Get an owned issue |
| `PATCH` | `/api/issues/:id` | Update an owned issue |
| `DELETE` | `/api/issues/:id` | Delete an owned issue |

`GET /api/issues` accepts `search`, `status`, `priority`, `page`, and `limit` query parameters. Results are ordered newest first and include pagination metadata. All issue operations require authentication; mutations also require a trusted origin.

## Architecture

IssueFlow is a feature-based modular monolith. The UI is organized under `src/features`, reusable components under `src/components`, and route handlers under `src/app/api`. Server code separates controllers, services, repositories, HTTP utilities, security controls, and infrastructure.

```text
UI -> React Query -> API client -> Route handler -> Controller
                                              -> Service -> Repository -> Prisma -> PostgreSQL
                                              -> Validation / session / CSRF checks

Authentication rate limiting -> Upstash Redis
```

The PostgreSQL schema contains `User`, `Session`, and `Issue` models. Every issue query is scoped by the authenticated user's ID, so one user cannot read or modify another user's records.

## Testing

```bash
npm test
npm run test:integration
npm run test:component
npm run build
npm run test:e2e
```

Integration and E2E tests use the local `issueflow` database configured in `.env`; run them only with disposable development data. E2E tests start the production server through `npm run start`, so create a production build first with `npm run build`.

The E2E suite covers registration, login, logout, access protection, issue CRUD, filtering, search, pagination, ownership isolation, expired sessions, CSRF protection, and private-data isolation after logout.

## Project Structure

```text
src/
  app/                 # App Router pages and API route handlers
  components/          # Shared UI and layout components
  features/            # Auth and issue feature modules
  server/              # Controllers, services, repositories, and security
  shared/              # Shared validation schemas
prisma/                # Prisma schema and migrations
tests/
  unit/
  integration/
  component/
  e2e/
docs/                  # Acceptance scenarios and development notes
```

## Development Notes

The project follows test-first development. Acceptance scenarios are documented in `docs/acceptance.feature`, and the development log is in `docs/test-first-log.md`. See the Prisma CLI for database inspection and schema work:

```bash
npx prisma validate
npx prisma studio
npx prisma migrate status
```

## Deployment

The intended deployment is Vercel for the Next.js app, a managed PostgreSQL provider, and Upstash Redis. Set production values for `APP_URL`, `DATABASE_URL`, and the Upstash credentials, apply migrations to the target database, and run the production build and test suites before release.

### Trusted Client Identity and Rate Limiting

#### Local development

Local requests use the shared `unknown-client` identity. Registration allows 5 requests per 15 minutes; login allows 20 requests per 15 minutes for that client identity, plus an independent 5-attempt limit per 15 minutes for each normalized email. Local browsers and clients share the client counter, so HTTP 429 responses after a limit is reached are expected.

The account limit is checked before password verification. Each schema-valid login request that passes the client limit consumes a count whether authentication succeeds or fails, and a successful login does not reset the counter. Once the limit is reached, further attempts for that email return HTTP 429 until the 15-minute window expires. This short account lockout is the trade-off for limiting guessing across different client identities.

#### Vercel deployment

Vercel is the intended production host. The app trusts `x-vercel-forwarded-for` only when `NODE_ENV=production` and `VERCEL=1`, and accepts only a valid IPv4 or IPv6 address. Other IP headers are ignored. If the trusted header is missing or invalid, requests use the shared `unknown-client` fallback.

When the production fallback is used, unrelated clients share the same client counter and may receive HTTP 429 responses. Enable Vercel system environment variables, verify the trusted header is available at runtime and that traffic follows the expected Vercel ingress, and verify client identification before production release. Use separate Redis resources for Preview and Production.

Rate-limit identifiers are hashed with SHA-256, and Redis failures remain fail-closed. Integration and E2E tests use isolated, run-specific namespaces; see [Test Redis isolation](#test-redis-isolation). Arbitrary self-hosted and reverse-proxy environments are outside the current project scope.

Vercel Firewall rate limiting may be considered as optional future defense in depth. It is not a deployment requirement and does not replace application-level account rate limiting.

### Session Maintenance

Sessions expire after a fixed seven days. The server rejects expired sessions, but does not automatically remove their database rows; logout removes the corresponding row. No dedicated cleanup command or automatic scheduler currently exists, so expired records may accumulate over time. The existing `expiresAt` index supports efficient expiration-based cleanup.

If cleanup is needed, controlled manual maintenance can use Prisma `deleteMany` with `expiresAt: { lte: cutoff }`. Verify the target database before running cleanup and ensure the cutoff leaves active sessions untouched. Consider automatic cleanup only when measured database growth justifies it.

### HTTP security headers

Next.js applies `X-Content-Type-Options`, `X-Frame-Options`,
`Referrer-Policy`, and `Permissions-Policy` to application and API responses.
HSTS is not set by the app because the deployed HTTPS edge and its HSTS policy
have not been verified; confirm the hosting configuration before enabling it.

A strict nonce-based CSP is deferred: Next.js requires dynamic rendering for
nonces, which conflicts with the app's Cache Components and Partial
Prerendering static shell. A weaker inline-script policy would not provide
meaningful protection.
