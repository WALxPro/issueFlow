import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(254)
  .pipe(z.email());

const passwordSchema = z
  .string()
  .min(1, "Password is required")
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "Password must not exceed 72 bytes"
  );

export const registerSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100),

  email: emailSchema,

  password: passwordSchema.refine(
    (value) => value.length >= 12,
    "Password must contain at least 12 characters"
  ),
});

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: passwordSchema,
});