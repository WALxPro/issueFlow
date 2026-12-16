import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const prisma = vi.hoisted(() => ({
  issue: {
    deleteMany: vi.fn(),
  },
}));

vi.mock("@/server/db/prisma", () => ({
  default: prisma,
}));

import {
  deleteIssue,
} from "@/server/modules/issues/issue.repository";

beforeEach(() => {
  vi.resetAllMocks();

  prisma.issue.deleteMany.mockResolvedValue({
    count: 1,
  });
});

describe("Delete issue repository", () => {
  it("returns true when an issue is deleted", async () => {
    expect(
      await deleteIssue("user-123", "issue-123")
    ).toBe(true);
  });

  it("B03: enforces ownership during deletion", async () => {
    await deleteIssue("user-123", "issue-123");

    expect(
      prisma.issue.deleteMany
    ).toHaveBeenCalledExactlyOnceWith({
      where: {
        id: "issue-123",
        userId: "user-123",
      },
    });
  });

  it("returns false when no owned issue exists", async () => {
    prisma.issue.deleteMany.mockResolvedValueOnce({
      count: 0,
    });

    expect(
      await deleteIssue("user-123", "issue-123")
    ).toBe(false);
  });

  it.each([undefined, null, "", " "])(
    "rejects invalid owner ID %s",
    async (userId) => {
      await expect(
        deleteIssue(userId, "issue-123")
      ).rejects.toThrow("User ID is required");

      expect(
        prisma.issue.deleteMany
      ).not.toHaveBeenCalled();
    }
  );

  it.each([undefined, null, "", " "])(
    "rejects invalid issue ID %s",
    async (issueId) => {
      await expect(
        deleteIssue("user-123", issueId)
      ).rejects.toThrow("Issue ID is required");

      expect(
        prisma.issue.deleteMany
      ).not.toHaveBeenCalled();
    }
  );

  it("propagates database errors", async () => {
    prisma.issue.deleteMany.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      deleteIssue("user-123", "issue-123")
    ).rejects.toThrow("Database unavailable");
  });
});