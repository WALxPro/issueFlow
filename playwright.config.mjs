import { randomUUID } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";

import "./tests/helpers/test-env.mjs";

const databaseUrl = new URL(process.env.DATABASE_URL);

const localHosts = [
  "localhost",
  "127.0.0.1",
  "[::1]",
];

if (
  !localHosts.includes(databaseUrl.hostname) ||
  databaseUrl.pathname !== "/issueflow" ||
  (databaseUrl.searchParams.get("schema") ?? "public") !== "public"
) {
  throw new Error(
    "E2E tests must use the local IssueFlow database."
  );
}

const APP_URL = "http://localhost:3000";

if (process.env.APP_URL !== APP_URL) {
  throw new Error(
    "APP_URL must be http://localhost:3000 for E2E testing."
  );
}

process.env.ISSUEFLOW_E2E_TEST_RUN = "1";
process.env.ISSUEFLOW_TEST_RUN_ID = randomUUID();

export default defineConfig({
  testDir: "./tests/e2e",

  fullyParallel: false,

  workers: 1,

  retries: 0,

  timeout: 60_000,

  expect: {
    timeout: 10_000,
  },

  reporter: [
    ["list"],
    ["html", { open: "never" }],
  ],

  use: {
    baseURL: APP_URL,

    trace: "retain-on-failure",

    screenshot: "only-on-failure",

    video: "retain-on-failure",
  },

  projects: [
    {
      name: "chromium",

      use: {
        ...devices["Desktop Chrome"],
      },
    },
  ],

  webServer: {
    command: "npm run start",

    url: `${APP_URL}/login`,

    reuseExistingServer: false,

    timeout: 120_000,
  },
});