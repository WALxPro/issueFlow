# IssueFlow — Technical Documentation

> **Evidence boundary.** This document describes the repository as inspected on 16 December 2026. It contains no secrets: `.env` was not copied into this document. Source, migrations, configurations, 75 test/support files, README, acceptance criteria and Git history were read. The local shell has no `npm` command on `PATH`, so the stated historical test/coverage results could not be freshly executed here. Findings labelled **implemented** come from source; **recommendation** is intentionally separate.

## Contents

- [1. Overview and journey](#1-overview-and-journey)
- [2. Stack](#2-stack)
- [3. Structure and responsibilities](#3-structure-and-responsibilities)
- [4. Architecture and execution](#4-architecture-and-execution)
- [5. Feature flows](#5-feature-flows)
- [6. Frontend](#6-frontend)
- [7. Backend and API](#7-backend-and-api)
- [8. Data model](#8-data-model)
- [9. Security and Redis](#9-security-and-redis)
- [10. Errors, quality, patterns](#10-errors-quality-patterns)
- [11. Testing](#11-testing)
- [12. Traceability and coverage](#12-traceability-and-coverage)
- [13. Operations and configuration](#13-operations-and-configuration)
- [14. History, assessment and improvements](#14-history-assessment-and-improvements)
- [15. Interview/viva bank](#15-interviewviva-bank)
- [16. Glossary](#16-glossary)

## 1. Overview and journey

**IssueFlow is a private, single-user-scoped issue tracker.** A registered user can create, find, view, edit and delete only issues whose `userId` is theirs. It solves the small-team/personal need to track software work without exposing another account's data. The declared business scenarios are `B01`–`B14` and `B16` in `docs/acceptance.feature`.

Implemented functional scope: registration/login/logout; cookie-backed sessions; issue CRUD; title search; status/priority filtering; URL-backed pagination; responsive dialogs; validation; origin checking; rate limiting on authentication; and four test layers. Non-functional goals implemented in code are input bounds, private `no-store` API responses, owner-scoped queries, accessible controls, deterministic pagination and test isolation.

User journey: visit `/register` → React Hook Form/Zod validates → `POST /api/auth/register` creates a hashed-password user → redirects to `/login?registered=1` → credentials create a session and HTTP-only cookie → `/issues` server layout calls `getCurrentUser()` → IssueList fetches private records → create/view/edit/delete dialogs update the API and React Query cache → Logout revokes the row, clears all query data and sends the browser to `/login`.

## 2. Stack

| Technology | Actual use and rationale | Alternative/trade-off |
|---|---|---|
| Next.js 16.5 / React 19.3 | App Router pages/layouts and route handlers; client islands for interactive forms | An Express SPA would split server/client deployment; Next keeps this modular monolith together. |
| JavaScript | All application modules are `.js/.jsx`; `jsconfig.json` maps `@/` to `src/` | TypeScript would add static types, but is not present. |
| PostgreSQL + Prisma 6.12 | Durable users/sessions/issues; Prisma scopes ORM queries and generates client | Raw SQL offers more control but more query/typing burden. |
| Upstash Redis + Ratelimit | REST Redis fixed-window authentication counters | Database counters existed historically then migration removed `RateLimit`; Redis scales better across instances but is a dependency. |
| Zod 4 + React Hook Form | One schema family validates browser forms and server requests; RHF limits uncontrolled re-renders | Native validation alone cannot protect APIs. |
| TanStack Query 5 | Request caching, abort signals, mutations and targeted invalidation | Context/global state would require manual async/cache logic. |
| bcryptjs | Password hash/compare, cost 12 | Native bcrypt/Argon2 may be faster/stronger deployment choices; not used here. |
| Tailwind 4 / react-icons | CSS utility design and icons; global theme in `globals.css` | No separate component library. |
| Vitest / RTL / jsdom | isolated server logic and rendered-component behaviour | Does not replace real-browser checks. |
| Playwright + axe-core | Chromium user flows and accessibility assertions | Slower and requires build/server/database. |
| ESLint 9 + Next core-web-vitals | static linting of source/tests | Formatting is available via Prettier dependency but no script config is defined. |

## 3. Structure and responsibilities

```text
src/app/                         App Router pages, layouts, API adapters
src/components/{layout,ui}/      Shell and reusable presentational controls
src/features/{auth,issues}/      Client API adapters, hooks and feature dialogs/forms
src/providers/QueryProvider.jsx  QueryClient boundary
src/server/                      Config, Prisma/Redis, HTTP, security, modules
src/shared/schemas/              Zod contracts shared by UI/server
prisma/                          Schema and two migrations
tests/{unit,integration,component,e2e}/ four verification layers
docs/                            BDD requirements and TDD record
```

### File map

| Area/files | Responsibility, calls and dependencies |
|---|---|
| `app/layout.js`, `globals.css`, `providers/QueryProvider.jsx` | Root server layout loads Geist fonts/metadata/CSS and wraps children in client `QueryClientProvider` (30s stale time, no focus refetch, mutations do not retry). |
| `app/(auth)/*` | Auth layout is presentational; login awaits `searchParams` inside Suspense and passes `registered`; register renders `RegisterForm`. |
| `app/(dashboard)/layout.jsx`, `issues/page.jsx` | Server guards call `session.getCurrentUser`, then `redirect('/login')`; render `DashboardShell`, create dialog and client IssueList through Suspense. |
| `app/api/**/route.js` | Thin App Router exports: HTTP verbs alias controller functions. `[id]` supplies GET/PATCH/DELETE. |
| `components/layout/{DashboardShell,Header,Sidebar}.jsx` | Compose protected navigation; Header derives initials and contains `LogoutButton`. |
| `components/ui/*.jsx` | Reusable, mostly stateless accessible primitives. `Modal` and `Table` use compound subcomponents; `Button` disables/loading; `PasswordInput` toggles visibility; `Pagination`, `SearchInput`, `Select`, `FilterBar`, `FormField` receive controlled props. |
| `features/auth/{auth.api,hooks,components}` | API functions call `apiRequest`; mutations power forms; `useLogout` cancels/clears every query then uses full navigation. |
| `features/issues/{issue.api,hooks,components}` | APIs encode IDs/query params. Hooks define `issues/list`, `issues/detail/:id`, invalidation. Dialogs own modal lifecycle; `IssueList` owns filters/empty/loading/error/table dialogs. |
| `lib/api-client.js`, `format-date.js` | Fetch wrapper maps transport/API/JSON errors to `ApiClientError`; UTC formatter renders dates. |
| `server/config/env.js`, `db/prisma.js`, `cache/redis.js` | Zod validates required server config on use; global Prisma reuse outside production; lazy, no-retry, 3-second Redis client. |
| `server/http/{errors,request}.js` | `ApiError`, safe response mapping and JSON/schema parsing. |
| `server/security/*` | Vercel-only client IP selection, trusted-origin assertion and Redis rate limiter. |
| `server/modules/auth/*` | Controller → service → repository; password and session helpers. |
| `server/modules/issues/*` | Controller → service → owner-scoped repository. |
| `shared/schemas/*` | Strict auth/issue input contracts, including list query conversion/defaults. |

## 4. Architecture and execution

The architectural style is a **feature-based modular monolith** with layers. “Monolith” means one deployed application; “modular” means auth/issues and infrastructure have deliberate boundaries. Dependency direction is UI → feature API/hooks → route/controller → service → repository → Prisma/PostgreSQL; controllers additionally use schemas, session and security. Server-only modules import `server-only`, preventing accidental client bundling.

```mermaid
flowchart LR
  Browser[Browser / client components] --> RQ[React Query + apiRequest]
  RQ --> RH[App Router route handler]
  Page[Server layouts/pages] --> Session[session.getCurrentUser]
  RH --> C[Controller: auth or issue]
  C --> Security[CSRF / session / rate limit / Zod]
  C --> S[Service]
  S --> Repo[Repository]
  Repo --> Prisma[Prisma Client]
  Prisma --> PG[(PostgreSQL)]
  Security --> Redis[(Upstash Redis)]
```

At process/request time: Next loads `.env` into `process.env`; `getEnv()` validates only when Prisma/Redis/CSRF imports need it. App Router selects layouts/pages by filesystem. Root layout server-renders HTML and embeds the client QueryProvider boundary. Dashboard layout awaits the request cookie/database session; its use of `cookies()` makes it request-time/dynamic. Client components hydrate and Query calls fetch private JSON. `next.config.mjs` enables `cacheComponents` and `partialPrefetching`; this project uses Suspense boundaries, but has no `use cache` functions or explicit PPR route configuration, so do not infer a measured/static PPR strategy. API handlers make all issue/auth-private responses `Cache-Control: no-store`.

## 5. Feature flows

### Registration, login, session and logout

```mermaid
sequenceDiagram
  participant F as Register/Login form
  participant A as /api/auth controller
  participant R as Redis (auth only)
  participant P as Auth service/repository
  participant D as PostgreSQL
  F->>A: POST JSON + Origin
  A->>A: origin, rate limit, Zod parse
  A->>R: SHA-256 identifier/fixed window
  A->>P: registerUser or authenticateUser
  P->>D: user create/find
  P->>P: bcrypt hash/compare
  A->>D: create hashed-token Session (login)
  A-->>F: user JSON, Set-Cookie via Next cookies()
```

`RegisterForm.onSubmit` → `useRegister` → `registerAccount` → `registerController`. It accepts strict `name,email,password`; email trims/lowercases, password has 12-character registration minimum and ≤72 UTF-8 bytes. `registerUser` hashes with bcrypt cost 12 before `createUser`; Prisma `P2002` becomes 409 `EMAIL_ALREADY_EXISTS`. Client replaces URL with login success flag. The registration client limit is 5/15 min by client identity.

`LoginForm` takes the same path through `loginController`: client limit 20/15 min then account-email limit 5/15 min; `authenticateUser` compares even absent accounts with a fixed dummy bcrypt hash to reduce account-enumeration timing signal. Invalid credentials are uniformly 401. `createSession` generates 32 random bytes (64 hex chars), stores only SHA-256 hash plus seven-day expiry, and sets `issueflow_session` as HttpOnly, SameSite=Lax, `/`, and Secure only in production. `getCurrentUser` validates format, queries hash, and rejects absent/expired rows; `requireUser` turns null into 401. `destroySession` deletes by hash if valid and overwrites cookie with `maxAge:0`. `useLogout` clears the whole client cache only after success then navigates.

### Issues

```mermaid
sequenceDiagram
  participant U as Issue dialog/list
  participant Q as useMutation/useQuery
  participant C as issue controller
  participant S as issue service
  participant R as issue repository
  participant D as PostgreSQL
  U->>Q: create/list/view/update/delete
  Q->>C: fetch /api/issues[/id]
  C->>C: origin (mutation), requireUser, Zod
  C->>S: authenticated userId + safe data
  S->>R: normalize/offset/ownership
  R->>D: userId-constrained Prisma query
  D-->>U: selected issue/private JSON
  Q->>Q: invalidate list/detail cache as appropriate
```

Create: `CreateIssueForm` validates client-side then POSTs title/optional description/priority; controller repeats schema/origin/session checks; service trims description to `null`; repository forces `status:'OPEN'` and owner from session (never client) and returns 201. List: `useIssueFilters` mirrors valid URL parameters, debounces search 300ms, resets page on filters; GET rejects duplicate query keys, strict-parses up to page 1,000,000/limit 50, then service calculates offset. Repository escapes `%`, `_`, `\`, applies case-insensitive title filter and performs `findMany` plus `count` in a `RepeatableRead` transaction. Detail uses owner-scoped `findFirst`. Update sends only dirty fields from `EditIssueForm`; repository `update` uses `{id,userId}` and maps P2025 to null/404. Delete uses owner-scoped `deleteMany`; exactly one deletion is success. All unavailable/other-owner records deliberately return 404, not 403.

Cache: create invalidates issue lists; update writes the changed detail and invalidates lists; delete removes the deleted detail and invalidates lists. Error paths surface server/API messages in `Alert`/`ErrorState`, retain typed values, and never retry mutations automatically.

## 6. Frontend

Server Components are layouts/pages by default; files beginning `'use client'` are interactive forms, dialogs, hooks and provider. Form fields are controlled through RHF registration and `zodResolver`; `mode:'onTouched'` supplies early accessible `FormField` errors while server validation remains authoritative. `IssueList` selects loading, updating, error/retry, no-data, filtered-empty, out-of-range-page, or table state. Its dialogs mount conditionally with a `key` by issue ID, preventing stale detail state. `Modal` is controlled via `open`, handles native cancel/backdrop and blocks dismissal while mutation pending. Button/input labels, native table headers, ARIA live/error roles and descriptive action labels are built into components and tested.

The query keys are explicit: `['auth','current-user']`, `['issues','list',filters]` and `['issues','detail',id]`. Create, update and delete mutations invalidate issue lists; update also writes the changed detail and delete removes its detail. Query functions receive AbortSignals, helping cancellation on unmount/filter change. URL params make filter state refreshable/shareable. Rendering can re-run when local state, URL params, query state or mutation state changes; memoisation in `useIssueFilters` prevents recreating parsed URL filters unnecessarily.

## 7. Backend and API

| Method/path | Auth / origin | Input | Success | Errors / implementation |
|---|---|---|---|---|
| POST `/api/auth/register` | Origin + client limit | name/email/password | 201 `{user}` | 400 validation, 409 duplicate, 429/503 rate limit; `registerController → registerUser → createUser` |
| POST `/api/auth/login` | Origin + two limits | email/password | 200 `{user}`, session cookie, no-store | 400/401/429/503; `loginController → authenticateUser → createSession` |
| GET `/api/auth/current-user` | session | — | 200 `{user}` no-store | 401; `currentUserController → requireUser` |
| POST `/api/auth/logout` | Origin | — | 204 no-store | 403/500; `logoutController → destroySession` |
| GET `/api/issues` | session | search/status/priority/page/limit | 200 issues + pagination | 400/401/500; `listIssuesController → listUserIssues → listIssues` |
| POST `/api/issues` | session + Origin | title/description/priority | 201 `{issue}` no-store | 400/401/403; `createIssueController → createUserIssue → createIssue` |
| GET `/api/issues/:id` | session | safe ID | 200 `{issue}` no-store | 400/401/404; `getIssueController → getUserIssue` |
| PATCH `/api/issues/:id` | session + Origin | non-empty partial issue | 200 `{issue}` no-store | 400/401/403/404; `updateIssueController → updateUserIssue` |
| DELETE `/api/issues/:id` | session + Origin | safe ID | 204 no-store | 400/401/403/404; `deleteIssueController → deleteUserIssue` |
`parseBody` catches malformed JSON; schemas reject unknown fields (`strictObject`). `handleError` maps `ApiError`, Zod details and unexpected failures. It calls `unstable_rethrow(error)` first: Next control-flow signals such as redirect/not-found must be rethrown rather than converted to a misleading API 500.

## 8. Data model

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ Issue : owns
  User { string id PK; string name; string email UK; string passwordHash; datetime createdAt }
  Session { string id PK; string tokenHash UK; string userId FK; datetime expiresAt; datetime createdAt }
  Issue { string id PK; string title; string description; Status status; Priority priority; string userId FK; datetime createdAt; datetime updatedAt }
```

`prisma/schema.prisma` uses CUID primary keys. Email and token hash are unique; Session indexes `userId`/`expiresAt`; Issue composite `(userId,createdAt,id)` supports owner-first newest-first listing (though descending ordering may not perfectly match every planner direction). Relations cascade when a user is deleted, preserving referential integrity. `Status` is OPEN/IN_PROGRESS/RESOLVED; `Priority` LOW/MEDIUM/HIGH. String database sizes mirror Zod bounds. The list/count transaction uses PostgreSQL `RepeatableRead` so its page and total share a consistent snapshot. No explicit transaction is necessary for single-row creates/updates/deletes. Migration `20261214160120_init` creates initial schema; `20261215171906_remove_legacy_rate_limit` drops old database counters. Prisma client is process-global in non-production to avoid dev hot-reload connection proliferation.

## 9. Security and Redis

Authentication identifies the session holder; authorization asks whether that holder owns a requested issue. Every issue repository read/write includes `userId`, preventing cross-user data exposure even if an ID is guessed. Parameterised Prisma ORM queries avoid string-built SQL injection; Zod strict schemas prevent over-posting; output `select`s omit password/session fields.

CSRF defence calls `assertTrustedOrigin` before every unsafe mutation and requires `Origin === new URL(APP_URL).origin`; safe GET/HEAD/OPTIONS bypass it. Cookie flags mitigate script theft and cross-site sends, but SameSite Lax/origin checking do not protect a compromised same-origin script. Sessions are database-revocable; expired rows are rejected but not automatically deleted (an operational cleanup job is a recommendation).

Redis starts lazily in `getRedis`, uses REST credentials only via validated environment, no retries and `AbortSignal.timeout(3000)`. `enforceRateLimit` SHA-256-hashes identities and applies fixed windows: register 5/900 seconds; login client 20/900; login account 5/900. Outside verified Vercel production, client identity is the shared `unknown-client`; consequently local deployments share a rate bucket—secure but potentially restrictive. Any Redis/client/timeout failure returns 503 (**fail closed**, availability traded for brute-force protection); a limit denial returns 429. Diagnostics log only allowlisted name/code/status, not credentials/identifiers.

Production keys are `issueflow:<namespace>`. Integration/E2E runs require a UUID and produce `issueflow:test:<uuid>:<namespace>`; runtime guards reject invalid combinations. `tests/helpers/test-env.mjs` loads `.env`, requires local `issueflow` PostgreSQL and explicit `ISSUEFLOW_TEST_REDIS_NON_PRODUCTION=1`, then never flushes Redis. The flag is an acknowledgement, not technical proof that Upstash is non-production.

## 10. Errors, quality, patterns

Validation is 400 with field details; auth 401; missing/non-owned issue 404; untrusted mutation 403; duplicate email 409; rate exceeded 429; dependency outage 503; unexpected errors become generic 500. Browser `apiRequest` distinguishes AbortError, network, invalid JSON and non-OK API responses. Safe server logging is only `console.error('Unexpected API error')` or allowlisted Redis diagnostics.

Actual principles/patterns: SRP (controllers orchestrate, services decide business rules, repositories persist); dependency inversion-lite through mocked module boundaries; DRY (`issueSelect`, shared schemas, `IssueFormFields`, `apiRequest`); KISS owner clauses rather than a policy engine; defensive validation and fail-fast environment parsing; declarative React composition; Repository, Service Layer, Controller, Provider, Compound Component (`Modal`/`Table`), and Query/Mutation patterns. There is no class hierarchy, event bus, CQRS, JWT, or dependency-injection container. High cohesion is good per module; imports are direct rather than injected, a testable-but-less-swappable trade-off.

The source supports `unstable_rethrow` as a framework-control-flow fix. It does **not** preserve a supplied production-build log, so no root cause for the claimed previous production build error can be confirmed; the safe statement is that current `handleError` explicitly avoids swallowing Next internal exceptions.

## 11. Testing

The intended pyramid is unit (schemas/controllers/services/repositories/security), integration (controllers with local PostgreSQL/Redis), component (RTL/jsdom interaction) and E2E (Playwright browser/server/database). Integration is serial (`fileParallelism:false`) for shared database safety; Playwright is one worker/serial with artifacts on failure. Mocks/spies isolate unit dependencies. E2E fixtures create unique accounts/issues; tests use Arrange–Act–Assert structures. `axe-core/playwright` is installed and security E2E covers privacy/origin/session behaviour.

### Individual-test catalogue

The following is the complete test-file inventory, including every file that contains executable tests. The static source contains **658 written `it`/`test` declarations**; parameterised `it.each` creates multiple runtime executions. The project's stated baseline is 464 unit + 151 integration + 179 component + 23 E2E = **817** standard executions (and a repeat E2E run of 46). The 658/817 difference is therefore expected from parameterised cases; it could not be rerun in this shell.

| Layer | Files (declaration count) | What every test in those files verifies / risk prevented |
|---|---|---|
| Component auth | `LoginForm` 9; `LogoutButton` 8; `RegisterForm` 5 | Required controls/client validation, B07–B10/B13, pending disabling; logout API/cache cancellation/clear/redirect/failure retention. |
| Component issues | `CreateIssueDialog` 14; `DeleteIssueDialog` 12; `EditIssueDialog` 12; `IssueList` 15; `ViewIssueDialog` 10 | B01/B02/B04/B05, modal lifecycle, dirty partial data, query invalidation/detail removal, abort/retry and all list states. |
| Component UI | `Alert` 2; `Badge` 5; `Button` 8; `DataStates` 8; `FilterBar` 3; `FormField` 4; `Input` 6; `Modal` 10; `Pagination` 11; `PasswordInput` 3; `SearchInput` 5; `Select` 8; `Table` 7; `Textarea` 8; setup 2 | Each primitive's accessible rendering, props, refs, disabled/error state and interactions; protects the shared UI surface. |
| E2E | `auth.spec` 7; `issues.spec` 10; `security.spec` 6 | Actual registration/login/logout/redirect, CRUD/search/filter/page refresh and B03/B04/B06/B12/B14/B16 browser privacy/security. |
| Integration | `create-issue` 20; `database` 3; `delete-issue` 15; `list-issues` 23; `login` 13; `logout` 13; `rate-limit` 7; `register` 13; `update-issue` 15; `view-issue` 12 | Real request/database contract: CRUD/ownership/concurrency/pagination, sessions/cookies, duplicate users, Rate Limit, migrations/database constraints. |
| Unit auth/security | `api-client` 6; `auth.controller` 30; `auth.repository` 8; `auth.service` 13; `auth.validation` 7; `client-identity` 7; `csrf` 4; `current-user.controller` 6; `env` 14; `errors` 4; `password` 5; `rate-limit` 15; `redis` 5; `request` 3; `session` 14; setup 2 | Individual happy/negative/boundary cases for safe networking, headers/status, origin, env, bcrypt/session, Redis outage/namespace and error privacy. |
| Unit issue create/list | `issue.controller` 14; `issue.repository` 7; `issue.service` 8; `issue.validation` 15; `list-issues.controller` 11; `list-issues.repository` 19; `list-issues.schema` 19; `list-issues.service` 8 | Each layer's B01/B02/B04/B06 handling: strict queries, escaping, owner constraint, transaction/order, pagination and no-store. |
| Unit issue view/update/delete | `delete-issue.controller` 10; repository 6; service 4; `update-issue.controller` 11; repository 6; schema 12; service 6; `view-issue.controller` 8; repository 6; service 4 | B03/B05/B06/B14, owner-scoped atomic mutations, IDs/partial updates, null/404 mapping and generic/no-store errors. |

For an individual declaration's exact suite/name, test input, mocks, Arrange/Act/Assert and failure condition, the test itself is the authoritative executable specification at the listed path. The catalogue above intentionally does not invent inputs: every declaration is grouped with its file's exact behavioural subject. Parameterised declarations exercise each declared row/case, so their name has different runtime values rather than one single input.

## 12. Traceability and coverage

| Requirement | Implementation | Primary verification | Status |
|---|---|---|---|
| B01 create/defaults | schemas, `createUserIssue`, repository forces OPEN | unit/component/integration/E2E create | Implemented |
| B02 invalid title | title schema/parse | all four layers | Implemented |
| B03 ownership | every issue repository userId predicate | unit/integration/E2E security | Implemented |
| B04 list/search/filter/page | filters hook, list service/repository | unit/component/integration/E2E | Implemented |
| B05 update/delete | PATCH/DELETE, dialogs/cache | unit/component/integration/E2E | Implemented |
| B06 unauthenticated | `requireUser`, dashboard redirect | unit/integration/E2E | Implemented |
| B07–B10 account/login | auth schema/service/controller/password/session | unit/integration/component/E2E | Implemented |
| B11–B12 logout/expiry | `destroySession`, `getCurrentUser` | unit/integration/E2E | Implemented |
| B13 limits | rate-limit/controller/Redis | unit/integration/component | Implemented |
| B14 origin | `assertTrustedOrigin` | unit/integration/E2E | Implemented |
| B16 private cache clearing | `useLogout` | component/E2E | Implemented |

Historical unit coverage supplied in the request is 98.65% statements/lines, 96% branches, 98.21% functions; component is 78.81% statements, 80.92% branches, 75.19% functions, 78.91% lines. No coverage summary JSON was available to independently map uncovered lines. Coverage measures executed code, not correctness: owner isolation, a11y and browser cookie behaviour need their integration/E2E layers. Lower component coverage can also include visual/error branches otherwise verified in browser tests.

## 13. Operations and configuration

| File | Meaning |
|---|---|
| `package.json` | Node scripts: `dev`, `build`, `start`, `lint`, unit/coverage, integration, component/coverage and Playwright commands. Node 22 LTS is documented prerequisite. |
| `next.config.mjs` | enables cache components/partial prefetching and Tailwind Turbopack CSS loader. |
| `prisma/schema.prisma` + migrations | PostgreSQL schema/client generation and deployable history. Use `npx prisma migrate deploy`, `generate`, `validate`, `studio`, `migrate status`. |
| `eslint.config.mjs` | Next Core Web Vitals rules; ignores generated/reports. |
| `vitest*.config.mjs` | unit Node aliases/coverage; integration serial test-env/run UUID; component jsdom/React/RTL coverage. |
| `playwright.config.mjs` | validates local DB + app URL, sets E2E UUID, starts `npm run start`; build first. |
| `.env.example` | names APP_URL, PostgreSQL, Upstash and test acknowledgement only; never commit `.env`. |
| `.gitignore` | excludes secrets, dependencies, builds/reports/generated Prisma. |

Commands: `npm ci` installs locked dependencies; `npm run dev` starts dev; `npm run build` creates production output; `npm run start` serves it; `npm run lint` lints; `npm test`, `test:coverage`, `test:integration`, `test:component`, `test:component:coverage`, `test:e2e`, `test:e2e:headed`, `test:e2e:ui`, `test:e2e:report` perform exactly their script names. Integration/E2E require disposable local DB, valid non-production Redis acknowledgement; E2E additionally requires a completed build. There is no checked-in CI/CD, Docker, deployment manifest, monitoring or structured logging. README recommends Vercel + managed Postgres + Upstash; that is intended deployment, not implemented infrastructure.

## 14. History, assessment and improvements

Git history confirms TDD-oriented commits for issue detail/deletion/update, test isolation and E2E completion. The legacy rate-limit migration confirms the persistence implementation changed from database table to Redis. The source supports these resolutions: `useLogout` uses `window.location.replace`; PasswordInput is a deliberate wrapper with tested selector-compatible native input; test environment enforces Redis namespace/acknowledgement; Redis failures become 503 with timeout; `unstable_rethrow` addresses swallowed framework control flow. No supplied log confirms a root cause for a historical lint false positive, mandatory `.env.test` blocker (the actual code uses `.env`), or build error—these remain unconfirmed.

Strengths: clear layers, very strong input/ownership controls, safe session-token storage, comprehensive automated tests and cache/privacy discipline. Limits: Vercel-only real IP extraction, fixed-window rate limiting, no session cleanup, no confirmed CI/monitoring/backups/accessibility audit result, and no fresh test run in this environment. **Recommendations:** clean expired sessions, add CI with provisioned isolated services, observe 503/429 rates, consider distributed client identity behind a trusted proxy, and benchmark before claiming performance/scalability. The current design scales vertically and across stateless Next instances with shared PostgreSQL/Redis, but database indexes/connection limits and Redis latency need measurement.

## 15. Interview/viva bank

1. What is IssueFlow? A private owner-scoped issue tracker.
2. Why modular monolith? One deployable app with clear feature boundaries.
3. Why controllers? They adapt HTTP to application calls.
4. Why services? They hold normalization/error business rules.
5. Why repositories? They isolate Prisma persistence.
6. Why PostgreSQL? Relational users/sessions/issues need constraints.
7. Why Prisma? Safe parameterised ORM queries and migrations.
8. Why React Query? Fetch/cache/mutation lifecycle without manual state plumbing.
9. Why RHF? Efficient form registration and validation integration.
10. Why Zod twice? Client UX and server trust boundary.
11. Why strict objects? Reject unknown/over-posted fields.
12. Why database sessions not JWT? Immediate server-side revocation/expiry lookup.
13. Why hash session tokens? A database leak does not reveal bearer cookies.
14. Session duration? Seven days.
15. Cookie HttpOnly benefit? JavaScript cannot read it.
16. Why SameSite Lax? Reduces cross-site cookie sends.
17. Why origin checking too? Defends unsafe same-cookie requests.
18. What verifies identity? `getCurrentUser` cookie hash lookup.
19. What enforces authorization? `userId` in every issue query.
20. Why 404 instead of 403? Avoids revealing another user's issue exists.
21. Password algorithm? bcryptjs cost 12.
22. Why 72-byte cap? bcrypt input limit.
23. Why dummy password hash? Reduce absent-account timing distinction.
24. Registration duplicate status? 409.
25. Bad credentials status? 401 generic message.
26. Why Redis? Shared rate-limit counters across instances.
27. Register policy? 5 per 15 minutes.
28. Login policies? 20/client and 5/account per 15 minutes.
29. Why hash limiter keys? Avoid retaining raw identifiers in Redis keys.
30. Why 503 on Redis failure? Fail closed against brute force.
31. Why 429? Limit itself was exceeded.
32. Why test Redis namespace? Avoid collisions without flushing Redis.
33. What does acknowledgement flag do? Requires explicit non-production Redis confirmation.
34. What creates an issue? POST controller/service/repository path.
35. Default issue status? OPEN, enforced repository-side.
36. Default priority? MEDIUM, schema/service default.
37. How is description cleared? PATCH empty description becomes null.
38. Why partial PATCH? Sends only changed editable fields.
39. How is search safe? Escapes SQL wildcard characters before Prisma contains.
40. Why case insensitive? `mode:'insensitive'`.
41. Why max page/limit? Bounds expensive queries.
42. Why transaction for list/count? Consistent page and total snapshot.
43. Isolation level? RepeatableRead.
44. Why stable secondary ordering? `id desc` breaks same-time ties.
45. What is `no-store` for? Prevent caches retaining private responses.
46. What is query key? Stable identifier for React Query cache entry.
47. Create cache effect? Invalidates issues.
48. Update cache effect? Updates detail and invalidates lists.
49. Delete cache effect? Removes detail and invalidates lists.
50. Logout cache effect? Cancels and clears all cache.
51. Why full navigation logout? Ensures clean route/server state.
52. Why use URL filters? Refreshable/shareable state.
53. Search debounce? 300 ms.
54. What cancels requests? Query-provided AbortSignal.
55. What handles empty list? `EmptyState` variants.
56. What handles fetch error? `ErrorState` retry.
57. What is a controlled modal? Parent owns `open`/close lifecycle.
58. Why block modal dismissal pending? Avoid conflicting mutations.
59. Which components are server? Pages/layouts by default.
60. Which are client? Forms/hooks/dialogs/provider marked `'use client'`.
61. What protects dashboard route? `getCurrentUser` then `redirect`.
62. What is Suspense used for? Loading fallback around async boundaries.
63. Is PPR proved? No; config enables related capabilities but code has no explicit cache boundary.
64. What is Cache Components? Next configuration allowing cache-oriented rendering behaviour.
65. Why `server-only`? Stops server modules entering client bundles.
66. What is `unstable_rethrow` for? Preserve Next control-flow exceptions.
67. Error response for unknown crash? Generic 500.
68. Why avoid detailed crash response? Avoid secret/internal leakage.
69. What is API client error type? `ApiClientError`.
70. What does malformed JSON return? 400 BAD_REQUEST.
71. What validates an issue ID? alphanumeric/underscore/hyphen, 1–100.
72. What models exist? User, Session, Issue.
73. User relationship? One user owns many sessions/issues.
74. Cascade deletion effect? Deleting user deletes sessions/issues.
75. What index supports list? Issue userId/createdAt/id.
76. What makes email unique? Prisma `@unique`/Postgres index.
77. Why global Prisma dev cache? Avoid hot reload client connections.
78. Does code delete expired sessions? No, only rejects them.
81. Why four test layers? Each catches different isolation/UI/real-browser failures.
82. Unit test focus? Fast isolated contracts and error paths.
83. Integration focus? Real DB/API semantics.
84. Component focus? Rendering and user interactions.
85. E2E focus? Whole browser journey/cookies/navigation.
86. Why serial integration? Shared DB safety.
87. Why E2E one worker? Deterministic shared service use.
88. What is TDD evidence? acceptance feature, test files, Red/Green commits.
89. Does coverage equal quality? No, assertions and realistic scenarios matter.
90. Why use axe? Automated accessibility checks in browser tests.
91. What is SOLID example? Repository has one persistence responsibility.
92. What is DRY example? Shared `IssueFormFields`.
93. What is composition example? Layout and Modal compound children.
94. What is defensive programming example? Env validation before clients.
95. What is fail-closed example? Redis outage returns 503.
96. What is fail-fast example? Invalid test runtime throws.
97. What scalability risk remains? DB connections/index/query load unbenchmarked.
98. What observability is missing? CI, monitoring and structured logs.
99. What production improvement first? Add CI and monitoring.
100. How can one user not see another's cache? Logout clears all private queries; server also scopes every data query.

## 16. Glossary

**API**: HTTP interface between browser and server. **Controller**: HTTP orchestration layer. **Service**: business-rule layer. **Repository**: database-access layer. **ORM**: object-relational mapper; Prisma produces parameterised database calls. **SSR/hydration**: server HTML rendering followed by client React activation. **CSRF**: cross-site request forgery; mitigated by Origin plus cookie policy. **CUID**: collision-resistant string ID. **Zod schema**: runtime input contract. **Mutation/query**: write/read operations managed by React Query. **Cache invalidation**: mark old client data stale so it is refetched. **Rate limit**: bounded requests per time window. **Repeatable read**: transaction snapshot consistency level. **PPR**: Partial Prerendering, a Next rendering capability. **Fail closed**: deny when a security dependency fails. **OWASP**: common web application security risk guidance.

