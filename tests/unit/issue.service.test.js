import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { createIssue } = vi.hoisted(() => ({
  createIssue: vi.fn(),
}));

vi.mock(
  "@/server/modules/issues/issue.repository",
  () => ({
    createIssue,
  })
);

import {
  createUserIssue,
} from "@/server/modules/issues/issue.service";

const userId = "user-123";

const issueData = {
  title: "Login button not working",
  description: "Button becomes unresponsive.",
  priority: "HIGH",
};

const createdIssue = {
  id: "issue-123",
  ...issueData,
  status: "OPEN",
  createdAt: new Date("2026-12-15"),
  updatedAt: new Date("2026-12-15"),
};

beforeEach(() => {
  vi.resetAllMocks();

  createIssue.mockResolvedValue(createdIssue);
});

describe("Create issue service", () => {
  it("B01: creates an issue for the authenticated owner", async () => {
    await createUserIssue(userId, issueData);

    expect(createIssue)
      .toHaveBeenCalledExactlyOnceWith(
        userId,
        issueData
      );
  });

  it("B01: returns the created issue", async () => {
    const result = await createUserIssue(
      userId,
      issueData
    );

    expect(result).toEqual(createdIssue);
  });

  it("B01: uses MEDIUM as the default priority", async () => {
    await createUserIssue(userId, {
      title: "Login bug",
    });

    expect(createIssue).toHaveBeenCalledWith(
      userId,
      {
        title: "Login bug",
        description: null,
        priority: "MEDIUM",
      }
    );
  });

  it.each([
    undefined,
    "",
    "   ",
  ])("normalizes an empty description to null: %j", async (description) => {
    await createUserIssue(userId, {
      title: "Login bug",
      description,
      priority: "HIGH",
    });

    expect(createIssue).toHaveBeenCalledWith(
      userId,
      {
        title: "Login bug",
        description: null,
        priority: "HIGH",
      }
    );
  });

  it("preserves a valid description", async () => {
    await createUserIssue(userId, issueData);

    expect(createIssue).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({
        description: issueData.description,
      })
    );
  });

  it("B03: prevents ownership overrides", async () => {
    await createUserIssue(userId, {
      ...issueData,
      userId: "another-user",
    });

    expect(createIssue)
      .toHaveBeenCalledExactlyOnceWith(
        userId,
        issueData
      );
  });

  it("does not forward unauthorized fields", async () => {
    await createUserIssue(userId, {
      ...issueData,
      status: "RESOLVED",
      id: "custom-id",
      createdAt: "2026-12-15",
    });

    expect(createIssue)
      .toHaveBeenCalledExactlyOnceWith(
        userId,
        issueData
      );
  });

  it("propagates unexpected repository errors", async () => {
    const error = new Error(
      "Database unavailable"
    );

    createIssue.mockRejectedValueOnce(error);

    await expect(
      createUserIssue(userId, issueData)
    ).rejects.toBe(error);
  });
});