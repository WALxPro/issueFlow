# IssueFlow

IssueFlow is a private issue tracking application built
with Next.js. It is designed to allow users to create,
manage, track, and organize their own issues.

## Project Status

Under Development

## Tech Stack

- Next.js (App Router)
- JavaScript
- React
- Tailwind CSS
- PostgreSQL
- Prisma ORM
- TanStack React Query
- React Hook Form
- Zod
- Custom Authentication
- Vitest
- Playwright

## Planned Features

- User registration and login
- Secure session-based authentication
- Create, view, update, and delete issues
- Issue status and priority management
- Search, filtering, and pagination
- Dashboard statistics
- User-specific issue management
- Input validation and error handling

## Development Principles

- SOLID Principles
- Clean Code
- DRY
- KISS
- YAGNI
- Separation of Concerns
- Test-Driven Development (TDD)
- Behavior-Driven Development (BDD)

## Getting Started

Install the project dependencies:

```bash
npm install
```

Run the development server:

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

## Architecture

The project follows a feature-based modular architecture
within a single Next.js application, with clear separation
between frontend, backend, and shared responsibilities.

## Version Control

Git is used for version control with feature-based branches
and conventional commits.

## Prerequisites

- Node.js 22 LTS
- npm
- PostgreSQL
- Git

## Local Setup

Clone the repository:

```bash
git clone https://github.com/WALxPro/issueFlow
cd issueflow-app
npm ci
```

Create a PostgreSQL database named `issueflow`.

Copy `.env.example` to `.env`.

Update DATABASE_URL with your local PostgreSQL
credentials.

Apply the existing database migrations:

```bash
npx prisma migrate deploy
npx prisma generate
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

## Database Management

To inspect the database:

```bash
npx prisma studio
```

For developers making schema changes:

```bash
npx prisma migrate dev --name migration_name
```

## Testing Database

Create a separate PostgreSQL database named
`issueflow_test`.

Create `.env.test` using `.env.example` and change
the database name to `issueflow_test`.

## Development Progress

- [x] Initialize Next.js application
- [x] Install project dependencies
- [x] Set up project structure
- [] Configure database
- [ ] Configure testing environment
- [ ] Implement custom authentication
- [ ] Implement issue management APIs
- [ ] Implement frontend
- [ ] Complete testing
- [ ] Final documentation