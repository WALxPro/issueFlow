# IssueFlow

IssueFlow is a private issue tracking application built with Next.js.
It allows users to create, manage, track, and organize their own issues.

## Project Status

Under Development

## Tech Stack

### Frontend
- Next.js (App Router)
- JavaScript
- React
- Tailwind CSS
- TanStack React Query
- React Hook Form

### Backend
- Next.js Route Handlers
- PostgreSQL
- Prisma ORM (6.12.0)
- Custom Session-Based Authentication
- bcryptjs
- Zod

### Testing and Code Quality
- Vitest
- React Testing Library
- Playwright
- ESLint
- Prettier

## Planned Features

- User registration and login
- Secure session-based authentication
- Create, view, update, and delete issues
- Issue status and priority management
- Search, filtering, and pagination
- Dashboard statistics
- User-specific issue management
- Input validation and centralized error handling

## Development Principles

- SOLID
- Clean Code
- DRY (Don't Repeat Yourself)
- KISS (Keep It Simple)
- YAGNI (You Aren't Gonna Need It)
- Separation of Concerns
- Test-Driven Development (TDD)
- Behavior-Driven Development (BDD)

## Prerequisites

Ensure the following are installed:

- Node.js 22 LTS
- npm
- PostgreSQL
- Git

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/WALxPro/issueFlow.git
cd issueFlow
```

### 2. Install Dependencies

```bash
npm ci
```

### 3. Create the PostgreSQL Database

Using pgAdmin or PostgreSQL's SQL shell, execute:

```sql
CREATE DATABASE issueflow;
```

### 4. Configure Environment Variables

Create a `.env` file by copying `.env.example`.

Windows CMD:

```cmd
copy .env.example .env
```

Linux/macOS:

```bash
cp .env.example .env
```

Update the following variables in `.env`:

```env
APP_URL="http://localhost:3000"
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/issueflow?schema=public"
```

Replace `YOUR_PASSWORD` with your PostgreSQL password.
Adjust the username, host, and port if required.

Percent-encode special characters in database credentials.

Never commit actual environment credentials.

### 5. Apply Database Migrations

```bash
npx prisma migrate deploy
npx prisma generate
```

### 6. Start the Application

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Available Scripts

| Command | Description |
|---------|-------------|
| npm run dev | Start development server |
| npm run build | Create production build |
| npm run start | Start production server |
| npm run lint | Check code quality |
| npm test | Run unit tests |

## Architecture

IssueFlow follows a feature-based modular architecture within
a single Next.js application, with clear separation between
frontend, backend, and shared responsibilities.

### Project Structure

```text
issueFlow/
├── prisma/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── (dashboard)/
│   │   └── api/
│   ├── features/
│   ├── server/
│   │   ├── auth/
│   │   ├── db/
│   │   ├── http/
│   │   ├── issues/
│   │   └── security/
│   ├── shared/
│   ├── components/
│   ├── providers/
│   └── lib/
├── tests/
├── docs/
├── .env.example
├── .gitignore
└── README.md
```

### Application Flow

Frontend → React Query → API Route Handler →
Validation → Service Layer → Prisma → PostgreSQL

## Database Design

The database consists of four models:

| Model | Responsibility |
|-------|----------------|
| User | Registered user accounts |
| Session | Authentication sessions |
| Issue | User-owned issues |
| RateLimit | Authentication rate limiting |

Each user can own multiple issues and sessions.

## Database Management

Validate the Prisma schema:

```bash
npx prisma validate
```

Inspect the database:

```bash
npx prisma studio
```

Check migration status:

```bash
npx prisma migrate status
```

Create a migration after modifying the database schema:

```bash
npx prisma migrate dev --name migration_name
```

Use `prisma migrate deploy` when setting up an existing
project and `prisma migrate dev` when developing schema changes.

## Testing Database

Create a separate PostgreSQL database:

```sql
CREATE DATABASE issueflow_test;
```

Create `.env.test` using `.env.example` as a template.

```env
APP_URL="http://localhost:3100"
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/issueflow_test?schema=public"
```

Apply the existing migrations to the testing database.

Windows CMD:

```cmd
set "DATABASE_URL="
node tests/helpers/test-env.mjs && node --env-file=.env.test node_modules/prisma/build/index.js migrate deploy
```

The testing database is isolated from the development
database to prevent accidental data modification.

A test environment guard is available to validate
the testing database configuration. It will be connected
to the integration test runner during its setup.

```sql
CREATE DATABASE issueflow_test;
```

Create `.env.test` using `.env.example` as a template.

```env
APP_URL="http://localhost:3100"
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/issueflow_test?schema=public"
```

The testing database is isolated from the development database
to prevent accidental modification or deletion of development data.

Automated testing configuration and test execution instructions
will be added during the testing setup phase.

## Testing

The project uses Vitest for unit and integration testing,
React Testing Library for component testing, and
Playwright for end-to-end testing.

### Run Unit Tests

```bash
npm test
```

### Watch Mode

```bash
npx vitest
```

### Generate Coverage

```bash
npx vitest run --coverage
```

### Verify Test Environment

```bash
node tests/helpers/test-env.mjs
```

### Testing Status

- Unit testing configuration: Completed
- Testing environment smoke tests: Passed (2/2)
- Test database safety helper: Verified
- Integration testing configuration: Pending
- Component testing configuration: Pending
- End-to-end testing configuration: Pending

## Development Methodology

### Behavior-Driven Development (BDD)

Application behavior is defined before implementation
using Given-When-Then acceptance scenarios.

Acceptance scenarios are documented in
`docs/acceptance.feature` with identifiers B01-B16.

### Test-Driven Development (TDD)

Implementation follows the Red-Green-Refactor cycle:

1. Write a failing automated test (Red).
2. Implement the minimum code required to pass (Green).
3. Refactor while keeping the tests passing.

Automated business-behavior tests reference their
corresponding BDD scenario IDs.

Test-first development evidence and actual Git commit
references are maintained in `docs/test-first-log.md`.

### BDD

Define expected application behavior using Given, When,
and Then acceptance scenarios before implementing features.

### TDD

Follow the Red-Green-Refactor cycle:

1. Write a failing test.
2. Implement the minimum code required to pass the test.
3. Refactor while keeping the tests passing.

## Version Control

Git and GitHub are used for version control.

Development currently takes place on the main branch using
small, meaningful commits and conventional commit messages.

## Security

The application will implement:

- Password hashing
- Database-based session management
- HTTP-only session cookies
- Server-side input validation
- Ownership-based authorization
- CSRF protection
- Authentication rate limiting
- Secure environment variable management

## Development Progress

- [x] Initialize Next.js application
- [x] Install project dependencies
- [x] Set up project structure
- [x] Complete database configuration and verification
- [x] Define BDD acceptance scenarios
- [x] Prepare TDD documentation
- [x] Configure Vitest testing environment
- [x] Verify testing environment smoke tests
- [x] Create and verify test database safety helper
- [ ] Configure integration testing
- [ ] Implement environment validation using TDD
- [ ] Implement shared validation and utilities using TDD
- [ ] Implement custom authentication
- [ ] Implement issue management APIs
- [ ] Implement search, filtering, and pagination
- [ ] Integrate React Query
- [ ] Implement frontend
- [ ] Complete automated testing
- [ ] Final documentation