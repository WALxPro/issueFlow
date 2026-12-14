import "server-only";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .url({
      protocol: /^(postgresql|postgres)$/,
    })
    .refine(
      (value) => !value.includes("YOUR_PASSWORD"),
      "Replace the placeholder database password"
    ),

  APP_URL: z
    .url({
      protocol: /^https?$/,
    })
    .transform((value) => new URL(value).origin),
});

export function validateEnv(input) {
  const result = envSchema.safeParse(input);

  if (!result.success) {
    const errors = result.error.issues
      .map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`
      )
      .join("; ");

    throw new Error(`Invalid environment configuration: ${errors}`);
  }

  return result.data;
}

export function getEnv() {
  return validateEnv(process.env);
}