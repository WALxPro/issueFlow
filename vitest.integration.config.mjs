import { randomUUID } from "node:crypto";
import { defineConfig } from "vitest/config";
import baseConfig from "./vitest.config.mjs";

process.env.ISSUEFLOW_INTEGRATION_TEST_RUN = "1";
process.env.ISSUEFLOW_TEST_RUN_ID = randomUUID();

export default defineConfig({
  ...baseConfig,

  test: {
    ...baseConfig.test,

    environment: "node",

    include: [
      "tests/integration/**/*.test.js",
    ],

    setupFiles: [
      "./tests/helpers/test-env.mjs",
    ],

    fileParallelism: false,

    testTimeout: 10000,
    hookTimeout: 10000,

    coverage: {
      ...baseConfig.test.coverage,
      reportsDirectory: "./coverage/integration",
    },
  },
});