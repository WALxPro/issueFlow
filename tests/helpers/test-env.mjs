import { loadEnvFile } from "node:process";

delete process.env.DATABASE_URL;
delete process.env.APP_URL;

loadEnvFile(".env.test");

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is missing from .env.test"
  );
}

const databaseName = new URL(databaseUrl).pathname;

if (databaseName !== "/issueflow_test") {
  throw new Error(
    "Integration tests must use the issueflow_test database"
  );
}