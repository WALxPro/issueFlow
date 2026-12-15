import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { listIssues } = vi.hoisted(() => ({
  listIssues: vi.fn(),
}));

vi.mock(
  "@/server/modules/issues/issue.repository",
  () => ({
    createIssue: vi.fn(),
    listIssues,
  })
);

import {
  listUserIssues,
} from "@/server/modules/issues/issue.service";

const userId = "user-123";

const defaultQuery = {
  search: "",
  page: 1,
  limit: 10,
};

const issue = {
  id: "issue-123",
  title: "Login error",
  status: "OPEN",
  priority: "MEDIUM",
};

beforeEach(() => {
  vi.resetAllMocks();

  listIssues.mockResolvedValue({
    issues: [issue],
    total: 25,
  });
});

describe("List issues service", () => {
  it("returns issues and pagination metadata", async () => {
    const result = await listUserIssues(
      userId,
      defaultQuery
    );

    expect(result).toEqual({
      issues: [issue],
      pagination: {
        page: 1,
        limit: 10,
        total: 25,
        totalPages: 3,
      },
    });
  });

  it("passes authenticated ownership to repository", async () => {
    await listUserIssues(userId, defaultQuery);

    expect(listIssues).toHaveBeenCalledWith(
      userId,
      expect.any(Object)
    );
  });

  it("calculates correct pagination offset", async () => {
    await listUserIssues(userId, {
      ...defaultQuery,
      page: 3,
      limit: 5,
    });

    expect(listIssues).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({
        skip: 10,
        take: 5,
      })
    );
  });

  it("B04: forwards search and filters", async () => {
    await listUserIssues(userId, {
      ...defaultQuery,
      search: "login",
      status: "OPEN",
      priority: "HIGH",
    });

    expect(listIssues).toHaveBeenCalledWith(
      userId,
      {
        search: "login",
        status: "OPEN",
        priority: "HIGH",
        skip: 0,
        take: 10,
      }
    );
  });

  it("returns zero total pages for empty results", async () => {
    listIssues.mockResolvedValueOnce({
      issues: [],
      total: 0,
    });

    const result = await listUserIssues(
      userId,
      defaultQuery
    );

    expect(result).toEqual({
      issues: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
    });
  });

  it("calculates exact total pages", async () => {
    listIssues.mockResolvedValueOnce({
      issues: [issue],
      total: 20,
    });

    const result = await listUserIssues(
      userId,
      defaultQuery
    );

    expect(result.pagination.totalPages).toBe(2);
  });

  it("preserves requested page when it is out of range", async () => {
    listIssues.mockResolvedValueOnce({
      issues: [],
      total: 15,
    });

    const result = await listUserIssues(userId, {
      ...defaultQuery,
      page: 5,
    });

    expect(result).toEqual({
      issues: [],
      pagination: {
        page: 5,
        limit: 10,
        total: 15,
        totalPages: 2,
      },
    });
  });

  it("propagates repository errors", async () => {
    listIssues.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      listUserIssues(userId, defaultQuery)
    ).rejects.toThrow("Database unavailable");
  });
});