import {
  describe,
  it,
  expect,
} from "vitest";

import {
  createIssueSchema,
} from "@/shared/schemas/issue.schema";

describe("Create issue validation", () => {
  const validIssue = {
    title: "Login button not working",
    description: "Button becomes unresponsive.",
    priority: "HIGH",
  };

  it("B01: accepts valid issue data", () => {
    const result = createIssueSchema.parse(validIssue);

    expect(result).toEqual(validIssue);
  });

  it("B01: assigns MEDIUM as the default priority", () => {
    const result = createIssueSchema.parse({
      title: "Login bug",
    });

    expect(result.priority).toBe("MEDIUM");
  });

  it("B01: accepts an issue without a description", () => {
    const result = createIssueSchema.parse({
      title: "Login bug",
    });

    expect(result.description).toBeUndefined();
  });

  it("trims title and description", () => {
    const result = createIssueSchema.parse({
      title: "  Login bug  ",
      description: "  Button is broken.  ",
    });

    expect(result.title).toBe("Login bug");

    expect(result.description).toBe(
      "Button is broken."
    );
  });

  it("B02: rejects a missing title", () => {
    const result = createIssueSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it.each([
    "",
    "   ",
  ])("B02: rejects empty or whitespace titles: %j", (title) => {
    const result = createIssueSchema.safeParse({
      title,
    });

    expect(result.success).toBe(false);

    expect(result.error.issues[0].message)
      .toBe("Title is required");
  });

  it("accepts a title containing exactly 120 characters", () => {
    const result = createIssueSchema.safeParse({
      title: "a".repeat(120),
    });

    expect(result.success).toBe(true);
  });

  it("B02: rejects a title longer than 120 characters", () => {
    const result = createIssueSchema.safeParse({
      title: "a".repeat(121),
    });

    expect(result.success).toBe(false);

    expect(result.error.issues[0].message)
      .toBe("Title must not exceed 120 characters");
  });

  it("accepts a description containing exactly 2000 characters", () => {
    const result = createIssueSchema.safeParse({
      title: "Login bug",
      description: "a".repeat(2000),
    });

    expect(result.success).toBe(true);
  });

  it("rejects a description longer than 2000 characters", () => {
    const result = createIssueSchema.safeParse({
      title: "Login bug",
      description: "a".repeat(2001),
    });

    expect(result.success).toBe(false);

    expect(result.error.issues[0].message)
      .toBe(
        "Description must not exceed 2000 characters"
      );
  });

  it.each([
    "LOW",
    "MEDIUM",
    "HIGH",
  ])("accepts valid priority: %s", (priority) => {
    const result = createIssueSchema.parse({
      title: "Login bug",
      priority,
    });

    expect(result.priority).toBe(priority);
  });

  it.each([
    "URGENT",
    "high",
    "",
    null,
  ])("rejects invalid priority: %j", (priority) => {
    const result = createIssueSchema.safeParse({
      title: "Login bug",
      priority,
    });

    expect(result.success).toBe(false);
  });

  it.each([
    { userId: "another-user" },
    { status: "RESOLVED" },
    { id: "custom-id" },
    { createdAt: "2026-12-15" },
    { updatedAt: "2026-12-15" },
  ])("rejects unauthorized or unknown fields: %j", (extraFields) => {
    const result = createIssueSchema.safeParse({
      ...validIssue,
      ...extraFields,
    });

    expect(result.success).toBe(false);
  });

  it("rejects non-string titles", () => {
    const result = createIssueSchema.safeParse({
      title: 123,
    });

    expect(result.success).toBe(false);
  });

  it("rejects non-string descriptions", () => {
    const result = createIssueSchema.safeParse({
      title: "Login bug",
      description: 123,
    });

    expect(result.success).toBe(false);
  });
});