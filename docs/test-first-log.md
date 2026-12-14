
# Test-Driven Development

## Purpose

IssueFlow follows Test-Driven Development (TDD)
to ensure reliable, maintainable, and testable code.

## Development Workflow

The project follows the Red-Green-Refactor cycle:

1. Identify the expected behavior.
2. Write automated tests before implementation.
3. Verify expected test failures (Red).
4. Commit the failing tests.
5. Implement the required functionality (Green).
6. Verify that the tests pass.
7. Refactor where necessary.
8. Rerun tests and commit the verified changes.

## Testing Strategy

- Unit Testing: Validation and isolated business logic.
- Integration Testing: APIs, database operations,
  authentication, and authorization.
- Component Testing: React components and interactions.
- End-to-End Testing: Complete user journeys.

## Traceability

Business-behavior tests reference the corresponding
BDD scenario IDs defined in `acceptance.feature`.

Infrastructure tests use descriptive test identifiers.

## TDD Evidence

Test-driven development evidence is maintained through:

- Automated test files.
- Separate Red and Green Git commits.
- Test execution results.
- Code coverage reports.

Git history provides the chronological record of
test-first development.

## Verification

Run unit tests:

`npm test`

Generate code coverage:

`npx vitest run --coverage`

Inspect development history:

`git log --oneline`
