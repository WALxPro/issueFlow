import { describe, it, expect } from "vitest";

import {
  listIssuesSchema,
} from "@/shared/schemas/issue.schema";

describe("List issues query validation", () => {
  it("provides default query values", () => {
    expect(listIssuesSchema.parse({})).toEqual({
      search: "",
      page: 1,
      limit: 10,
    });
  });

  it("accepts valid query parameters", () => {
    const result = listIssuesSchema.parse({
      search: "login",
      status: "OPEN",
      priority: "HIGH",
      page: "2",
      limit: "20",
    });

    expect(result).toEqual({
      search: "login",
      status: "OPEN",
      priority: "HIGH",
      page: 2,
      limit: 20,
    });
  });

  it("trims the search query", () => {
    const result = listIssuesSchema.parse({
      search: "  login button  ",
    });

    expect(result.search).toBe("login button");
  });

  it("normalizes whitespace-only search to an empty string", () => {
    const result = listIssuesSchema.parse({
      search: "   ",
    });

    expect(result.search).toBe("");
  });

  it("accepts an empty search query", () => {
    const result = listIssuesSchema.parse({
      search: "",
    });

    expect(result.search).toBe("");
  });

  it("accepts a search query of 120 characters", () => {
    const result = listIssuesSchema.safeParse({
      search: "a".repeat(120),
    });

    expect(result.success).toBe(true);
  });

  it("rejects a search query exceeding 120 characters", () => {
    const result = listIssuesSchema.safeParse({
      search: "a".repeat(121),
    });

    expect(result.success).toBe(false);
  });

  it.each([
    "OPEN",
    "IN_PROGRESS",
    "RESOLVED",
  ])("accepts status %s", (status) => {
    const result = listIssuesSchema.parse({
      status,
    });

    expect(result.status).toBe(status);
  });

  it("rejects an invalid status", () => {
    const result = listIssuesSchema.safeParse({
      status: "CLOSED",
    });

    expect(result.success).toBe(false);
  });

  it.each([
    "LOW",
    "MEDIUM",
    "HIGH",
  ])("accepts priority %s", (priority) => {
    const result = listIssuesSchema.parse({
      priority,
    });

    expect(result.priority).toBe(priority);
  });

  it("rejects an invalid priority", () => {
    const result = listIssuesSchema.safeParse({
      priority: "CRITICAL",
    });

    expect(result.success).toBe(false);
  });

  it.each([
    "0",
    "-1",
    "1.5",
    "abc",
    "",
    "1e2",
    "Infinity",
    "1000001",
  ])("rejects invalid page value %s", (page) => {
    const result = listIssuesSchema.safeParse({
      page,
    });

    expect(result.success).toBe(false);
  });

  it.each([
    "0",
    "-1",
    "1.5",
    "51",
    "abc",
    "",
    "1e2",
    "Infinity",
  ])("rejects invalid limit value %s", (limit) => {
    const result = listIssuesSchema.safeParse({
      limit,
    });

    expect(result.success).toBe(false);
  });

  it("accepts the minimum page and limit", () => {
    const result = listIssuesSchema.parse({
      page: "1",
      limit: "1",
    });

    expect(result.page).toBe(1);
    expect(result.limit).toBe(1);
  });

  it("accepts the maximum page and limit", () => {
    const result = listIssuesSchema.parse({
      page: "1000000",
      limit: "50",
    });

    expect(result.page).toBe(1000000);
    expect(result.limit).toBe(50);
  });

  it("rejects unknown query parameters", () => {
    const result = listIssuesSchema.safeParse({
      sortBy: "title",
    });

    expect(result.success).toBe(false);
  });

  it("rejects client-controlled ownership", () => {
    const result = listIssuesSchema.safeParse({
      userId: "another-user-id",
    });

    expect(result.success).toBe(false);
  });

  it("rejects non-string search values", () => {
    const result = listIssuesSchema.safeParse({
      search: 123,
    });

    expect(result.success).toBe(false);
  });

  it("rejects multiple search values", () => {
    const result = listIssuesSchema.safeParse({
      search: ["login", "dashboard"],
    });

    expect(result.success).toBe(false);
  });
});