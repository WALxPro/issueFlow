import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const prisma = vi.hoisted(() => ({
  issue: {
    findMany: vi.fn(),
    count: vi.fn(),
  },

  $transaction: vi.fn(),
}));

vi.mock("@/server/db/prisma", () => ({
  default: prisma,
}));

import {
  listIssues,
} from "@/server/modules/issues/issue.repository";

const userId = "user-123";

const defaultOptions = {
  search: "",
  skip: 0,
  take: 10,
};

const mockIssue = {
  id: "issue-123",
  title: "Login button not working",
  description: null,
  status: "OPEN",
  priority: "MEDIUM",
  createdAt: new Date("2026-12-16"),
  updatedAt: new Date("2026-12-16"),
};

beforeEach(() => {
  vi.resetAllMocks();

  prisma.issue.findMany.mockResolvedValue([
    mockIssue,
  ]);

  prisma.issue.count.mockResolvedValue(1);

  prisma.$transaction.mockImplementation(
    (queries) => Promise.all(queries)
  );
});

describe("List issues repository", () => {
  it("returns issues and their total count", async () => {
    const result = await listIssues(
      userId,
      defaultOptions
    );

    expect(result).toEqual({
      issues: [mockIssue],
      total: 1,
    });
  });

  it("B04: fetches only issues belonging to the authenticated user", async () => {
    await listIssues(userId, defaultOptions);

    expect(
      prisma.issue.findMany
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId,
        },
      })
    );
  });

  it("B04: counts only issues belonging to the authenticated user", async () => {
    await listIssues(userId, defaultOptions);

    expect(
      prisma.issue.count
    ).toHaveBeenCalledWith({
      where: {
        userId,
      },
    });
  });

  it("B04: applies case-insensitive title search", async () => {
    await listIssues(userId, {
      ...defaultOptions,
      search: "login",
    });

    expect(
      prisma.issue.findMany
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId,
          title: {
            contains: "login",
            mode: "insensitive",
          },
        },
      })
    );
  });

  it("does not add a title filter for empty search", async () => {
    await listIssues(userId, defaultOptions);

    const query =
      prisma.issue.findMany.mock.calls[0][0];

    expect(query.where).not.toHaveProperty(
      "title"
    );
  });

  it.each([
    ["100%", "100\\%"],
    ["user_name", "user\\_name"],
    ["path\\file", "path\\\\file"],
  ])(
    "escapes search wildcard characters in %s",
    async (search, escapedSearch) => {
      await listIssues(userId, {
        ...defaultOptions,
        search,
      });

      const query =
        prisma.issue.findMany.mock.calls[0][0];

      expect(query.where.title).toEqual({
        contains: escapedSearch,
        mode: "insensitive",
      });
    }
  );

  it("B04: filters issues by status", async () => {
    await listIssues(userId, {
      ...defaultOptions,
      status: "OPEN",
    });

    expect(
      prisma.issue.findMany
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId,
          status: "OPEN",
        },
      })
    );
  });

  it("B04: filters issues by priority", async () => {
    await listIssues(userId, {
      ...defaultOptions,
      priority: "HIGH",
    });

    expect(
      prisma.issue.findMany
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId,
          priority: "HIGH",
        },
      })
    );
  });

  it("B04: combines search, status and priority filters", async () => {
    await listIssues(userId, {
      ...defaultOptions,
      search: "login",
      status: "IN_PROGRESS",
      priority: "HIGH",
    });

    const query =
      prisma.issue.findMany.mock.calls[0][0];

    expect(query.where).toEqual({
      userId,

      title: {
        contains: "login",
        mode: "insensitive",
      },

      status: "IN_PROGRESS",
      priority: "HIGH",
    });
  });

  it("uses identical filters for listing and counting", async () => {
    await listIssues(userId, {
      ...defaultOptions,
      search: "login",
      status: "RESOLVED",
      priority: "LOW",
    });

    const listQuery =
      prisma.issue.findMany.mock.calls[0][0];

    const countQuery =
      prisma.issue.count.mock.calls[0][0];

    expect(countQuery.where).toEqual(
      listQuery.where
    );
  });

  it("B04: applies database-level pagination", async () => {
    await listIssues(userId, {
      ...defaultOptions,
      skip: 20,
      take: 10,
    });

    expect(
      prisma.issue.findMany
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 20,
        take: 10,
      })
    );
  });

  it("does not paginate the total count", async () => {
    await listIssues(userId, {
      ...defaultOptions,
      skip: 20,
      take: 10,
    });

    const query =
      prisma.issue.count.mock.calls[0][0];

    expect(query).not.toHaveProperty("skip");
    expect(query).not.toHaveProperty("take");
  });

  it("sorts newest issues first with a stable secondary order", async () => {
    await listIssues(userId, defaultOptions);

    expect(
      prisma.issue.findMany
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],
      })
    );
  });

  it("selects only public issue fields", async () => {
    await listIssues(userId, defaultOptions);

    const query =
      prisma.issue.findMany.mock.calls[0][0];

    expect(query.select).toEqual({
      id: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      createdAt: true,
      updatedAt: true,
    });
  });

  it("returns an empty array and zero count when no issues match", async () => {
    prisma.issue.findMany.mockResolvedValueOnce(
      []
    );

    prisma.issue.count.mockResolvedValueOnce(0);

    const result = await listIssues(
      userId,
      defaultOptions
    );

    expect(result).toEqual({
      issues: [],
      total: 0,
    });
  });

  it("preserves the total count for an out-of-range page", async () => {
    prisma.issue.findMany.mockResolvedValueOnce(
      []
    );

    prisma.issue.count.mockResolvedValueOnce(15);

    const result = await listIssues(userId, {
      ...defaultOptions,
      skip: 100,
    });

    expect(result).toEqual({
      issues: [],
      total: 15,
    });
  });

  it("executes listing and counting within a repeatable-read transaction", async () => {
    await listIssues(userId, defaultOptions);

    expect(
      prisma.$transaction
    ).toHaveBeenCalledExactlyOnceWith(
      expect.arrayContaining([
        expect.any(Promise),
        expect.any(Promise),
      ]),
      {
        isolationLevel: "RepeatableRead",
      }
    );
  });

  it("rejects a missing owner ID without querying the database", async () => {
    await expect(
      listIssues(undefined, defaultOptions)
    ).rejects.toThrow("User ID is required");

    expect(
      prisma.issue.findMany
    ).not.toHaveBeenCalled();

    expect(
      prisma.issue.count
    ).not.toHaveBeenCalled();
  });

  it("propagates database errors", async () => {
    prisma.$transaction.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      listIssues(userId, defaultOptions)
    ).rejects.toThrow("Database unavailable");
  });
});