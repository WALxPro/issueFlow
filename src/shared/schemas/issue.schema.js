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
  .string({ error: "Title is required" })
  .trim()
  .min(1, "Title is required")
  .max(120, "Title must not exceed 120 characters");

const descriptionSchema = z
  .string()
  .trim()
  .max(2000, "Description must not exceed 2000 characters")
  .optional();

export const createIssueSchema = z.strictObject({
  title: titleSchema,
  description: descriptionSchema,
  priority: issuePrioritySchema.default("MEDIUM"),
});

export const listIssuesSchema = z.strictObject({});