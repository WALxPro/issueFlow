import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const prisma = vi.hoisted(() => ({
  issue: {
    findFirst: vi.fn(),
  },
}));

vi.mock("@/server/db/prisma", () => ({
  default: prisma,
}));

import {
  findIssueById,
} from "@/server/modules/issues/issue.repository";

const issue = {
  id: "issue-123",
  title: "Login error",
  description: null,
  status: "OPEN",
  priority: "MEDIUM",
};

beforeEach(() => {
  vi.resetAllMocks();

  prisma.issue.findFirst.mockResolvedValue(issue);
});

describe("View issue repository", () => {
  it("returns the requested issue", async () => {
    expect(
      await findIssueById("user-123", "issue-123")
    ).toEqual(issue);
  });

  it("B03: enforces ownership in the database query", async () => {
    await findIssueById("user-123", "issue-123");

    expect(prisma.issue.findFirst).toHaveBeenCalledWith({
      where: {
        id: "issue-123",
        userId: "user-123",
      },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        priority: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  it("returns null when the owned issue does not exist", async () => {
    prisma.issue.findFirst.mockResolvedValueOnce(null);

    expect(
      await findIssueById("user-123", "issue-123")
    ).toBeNull();
  });

  it.each([undefined, null, "", " "])(
    "rejects invalid owner ID %s",
    async (userId) => {
      await expect(
        findIssueById(userId, "issue-123")
      ).rejects.toThrow("User ID is required");

      expect(prisma.issue.findFirst)
        .not.toHaveBeenCalled();
    }
  );

  it("rejects a missing issue ID", async () => {
    await expect(
      findIssueById("user-123", undefined)
    ).rejects.toThrow("Issue ID is required");

    expect(prisma.issue.findFirst)
      .not.toHaveBeenCalled();
  });

  it("propagates database errors", async () => {
    prisma.issue.findFirst.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      findIssueById("user-123", "issue-123")
    ).rejects.toThrow("Database unavailable");
  });
});