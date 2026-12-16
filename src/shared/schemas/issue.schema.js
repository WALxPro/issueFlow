import { z } from "zod";

export const issueStatusSchema = z.enum([
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
]);

export const issuePrioritySchema = z.enum([
  "LOW",
  "MEDIUM",
  "HIGH",
]);

const titleSchema = z
  .string({
    error: "Title is required",
  })
  .trim()
  .min(1, "Title is required")
  .max(120, "Title must not exceed 120 characters");

const descriptionSchema = z
  .string()
  .trim()
  .max(
    2000,
    "Description must not exceed 2000 characters"
  )
  .optional();

export const createIssueSchema = z.strictObject({
  title: titleSchema,

  description: descriptionSchema,

  priority: issuePrioritySchema.default("MEDIUM"),
});

const pageSchema = z
  .string()
  .regex(
    /^[1-9]\d*$/,
    "Page must be a positive integer"
  )
  .transform(Number)
  .pipe(
    z.number()
      .int()
      .min(1)
      .max(1_000_000, "Page must not exceed 1000000")
  )
  .default(1);

const limitSchema = z
  .string()
  .regex(
    /^[1-9]\d*$/,
    "Limit must be a positive integer"
  )
  .transform(Number)
  .pipe(
    z.number()
      .int()
      .min(1)
      .max(50, "Limit must not exceed 50")
  )
  .default(10);

export const listIssuesSchema = z.strictObject({
  search: z
    .string()
    .trim()
    .max(
      120,
      "Search must not exceed 120 characters"
    )
    .default(""),

  status: issueStatusSchema.optional(),

  priority: issuePrioritySchema.optional(),

  page: pageSchema,

  limit: limitSchema,
});

export const issueIdSchema = z
  .string()
  .min(1, "Issue ID is required")
  .max(100, "Invalid issue ID")
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    "Invalid issue ID"
  );

  export const updateIssueSchema = z
  .strictObject({
    title: titleSchema.optional(),

    description: descriptionSchema,

    status: issueStatusSchema.optional(),

    priority: issuePrioritySchema.optional(),
  })
  .refine(
    (data) =>
      Object.values(data).some(
        (value) => value !== undefined
      ),
    {
      message:
        "At least one field must be provided",
    }
  );