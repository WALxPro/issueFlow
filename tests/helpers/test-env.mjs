import { loadEnvFile } from "node:process";

delete process.env.DATABASE_URL;
delete process.env.APP_URL;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

loadEnvFile(".env");

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is missing from .env"
  );
}

const url = new URL(databaseUrl);

const allowedHosts = [
  "localhost",
  "127.0.0.1",
  "[::1]",
];

if (
  !["postgresql:", "postgres:"].includes(url.protocol) ||
  !allowedHosts.includes(url.hostname) ||
  url.pathname !== "/issueflow" ||
  (url.searchParams.get("schema") ?? "public") !== "public"
) {
  throw new Error(
    "Integration tests must use the local issueflow database"
  );
}