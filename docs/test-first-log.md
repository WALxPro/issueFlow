
# Test-First Development Log

## Purpose

This document records the Test-Driven Development
process followed during IssueFlow implementation.

The project follows the Red-Green-Refactor cycle.

## Development Workflow

1. Identify the relevant BDD acceptance scenario.
2. Write an automated test for the expected behavior.
3. Run the test and observe the expected failure.
4. Commit the failing test (Red).
5. Implement the minimum required code.
6. Run the test and verify that it passes.
7. Commit the implementation (Green).
8. Refactor the code where necessary.
9. Rerun the tests to verify existing behavior.
10. Commit the refactoring if performed.

## Testing Strategy

- Unit tests: Validation and isolated business logic.
- Integration tests: Database operations, APIs,
  authentication and authorization.
- Component tests: React components and user interactions.
- End-to-end tests: Complete user journeys.

## Traceability

Business-behavior tests reference their corresponding
BDD scenario IDs in their test descriptions.

Infrastructure tests that do not map to a business
scenario use N/A as their BDD ID.

## Test Naming Convention

Test descriptions should clearly explain the expected
behavior and include the relevant BDD identifier.

Example:

B02: rejects an empty issue title

## Test-First Evidence

| Feature | BDD ID | Test Case | Test File | Red Commit | Green Commit | Refactor Commit |
|---------|--------|-----------|-----------|------------|--------------|-----------------|

Entries will be recorded during implementation using
actual Git commit hashes.

Related tests may share the same Red and Green commits
when implemented within a single logical TDD cycle.

If refactoring is not required, it will be marked N/A.

No test results or commit hashes will be recorded
before the corresponding development work is completed.
