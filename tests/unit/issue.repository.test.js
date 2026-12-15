import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { prisma } = vi.hoisted(() => ({
  prisma: {
    issue: {
      create: vi.fn(),
    },
  },
}));

vi.mock("@/server/db/prisma", () => ({
  default: prisma,
}));

import {
  createIssue,
} from "@/server/modules/issues/issue.repository";

const userId = "user-123";

const issueData = {
  title: "Login button not working",
  description: "Button becomes unresponsive.",
  priority: "HIGH",
};

const createdIssue = {
  id: "issue-123",
  title: issueData.title,
  description: issueData.description,
  status: "OPEN",
  priority: issueData.priority,
  createdAt: new Date("2026-12-15"),
  updatedAt: new Date("2026-12-15"),
};

beforeEach(() => {
  vi.resetAllMocks();

  prisma.issue.create.mockResolvedValue(
    createdIssue
  );
});

describe("Create issue repository", () => {
  it("B01: creates an issue for the supplied owner", async () => {
    await createIssue(userId, issueData);

    expect(prisma.issue.create)
      .toHaveBeenCalledExactlyOnceWith({
        data: {
          userId,
          title: issueData.title,
          description: issueData.description,
          priority: "HIGH",
          status: "OPEN",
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

  it("B01: returns the created issue", async () => {
    const result = await createIssue(
      userId,
      issueData
    );

    expect(result).toEqual(createdIssue);
  });

  it("B01: creates an issue without a description", async () => {
    await createIssue(userId, {
      title: "Login bug",
      priority: "MEDIUM",
    });

    expect(prisma.issue.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            userId,
            title: "Login bug",
            description: null,
            priority: "MEDIUM",
            status: "OPEN",
          },
        })
      );
  });

  it("B01: creates new issues with OPEN status", async () => {
    await createIssue(userId, issueData);

    expect(prisma.issue.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: "OPEN",
          }),
        })
      );
  });

  it("B03: does not allow supplied issue data to override ownership", async () => {
    await createIssue(userId, {
      ...issueData,
      userId: "another-user",
    });

    expect(prisma.issue.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId,
          }),
        })
      );
  });

  it("does not accept unauthorized status overrides", async () => {
    await createIssue(userId, {
      ...issueData,
      status: "RESOLVED",
    });

    expect(prisma.issue.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: "OPEN",
          }),
        })
      );
  });

  it("propagates unexpected database errors", async () => {
    const error = new Error(
      "Database unavailable"
    );

    prisma.issue.create.mockRejectedValueOnce(
      error
    );

    await expect(
      createIssue(userId, issueData)
    ).rejects.toBe(error);
  });
});