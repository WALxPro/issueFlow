import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      "@": fileURLToPath(
        new URL("./src", import.meta.url)
      ),
    },
  },

  test: {
    environment: "jsdom",

    include: [
      "tests/component/**/*.test.{js,jsx}",
    ],

    setupFiles: [
      "./tests/helpers/component-setup.js",
    ],

    coverage: {
      provider: "v8",
      reporter: ["text", "html"],

      reportsDirectory: "./coverage/component",

      include: [
        "src/components/**/*.{js,jsx}",
        "src/features/**/*.{js,jsx}",
        "src/providers/**/*.{js,jsx}",
        "src/lib/**/*.js",
      ],
    },
  },
});