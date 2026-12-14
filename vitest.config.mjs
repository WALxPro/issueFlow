import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(
        new URL("./src", import.meta.url)
      ),
      "server-only": fileURLToPath(
        new URL(
          "./tests/helpers/server-only.js",
          import.meta.url
        )
      ),
    },
  },

  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.js"],

   coverage: {
  provider: "v8",
  reporter: ["text", "html"],
  include: ["src/server/**/*.js", "src/shared/**/*.js"],
},
  },
});