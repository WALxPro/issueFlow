import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const prisma = vi.hoisted(() => ({
  issue: {
    update: vi.fn(),
  },
}));

vi.mock("@/server/db/prisma", () => ({
  default: prisma,
}));

import {
  updateIssue,
} from "@/server/modules/issues/issue.repository";

const updatedIssue = {
  id: "issue-123",
  title: "Updated issue",
  description: null,
  status: "RESOLVED",
  priority: "HIGH",
};

beforeEach(() => {
  vi.resetAllMocks();

  prisma.issue.update.mockResolvedValue(
    updatedIssue
  );
});

describe("Update issue repository", () => {
  it("returns the updated issue", async () => {
    expect(
      await updateIssue(
        "user-123",
        "issue-123",
        { status: "RESOLVED" }
      )
    ).toEqual(updatedIssue);
  });

  it("B03: enforces ownership in the update operation", async () => {
    await updateIssue(
      "user-123",
      "issue-123",
      { status: "RESOLVED" }
    );

    expect(
      prisma.issue.update
    ).toHaveBeenCalledExactlyOnceWith({
      where: {
        id: "issue-123",
        userId: "user-123",
      },
      data: {
        status: "RESOLVED",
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
    prisma.issue.update.mockRejectedValueOnce(
      Object.assign(
        new Error("Record not found"),
        { code: "P2025" }
      )
    );

    expect(
      await updateIssue(
        "user-123",
        "issue-123",
        { status: "RESOLVED" }
      )
    ).toBeNull();
  });

  it.each([undefined, null, "", " "])(
    "rejects invalid user ID %s",
    async (userId) => {
      await expect(
        updateIssue(
          userId,
          "issue-123",
          { status: "RESOLVED" }
        )
      ).rejects.toThrow("User ID is required");

      expect(
        prisma.issue.update
      ).not.toHaveBeenCalled();
    }
  );

  it.each([undefined, null, "", " "])(
    "rejects invalid issue ID %s",
    async (issueId) => {
      await expect(
        updateIssue(
          "user-123",
          issueId,
          { status: "RESOLVED" }
        )
      ).rejects.toThrow("Issue ID is required");

      expect(
        prisma.issue.update
      ).not.toHaveBeenCalled();
    }
  );

  it("propagates unexpected database errors", async () => {
    prisma.issue.update.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      updateIssue(
        "user-123",
        "issue-123",
        { status: "RESOLVED" }
      )
    ).rejects.toThrow("Database unavailable");
  });
});