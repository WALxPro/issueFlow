import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { findIssueById } = vi.hoisted(() => ({
  findIssueById: vi.fn(),
}));

vi.mock(
  "@/server/modules/issues/issue.repository",
  () => ({
    createIssue: vi.fn(),
    listIssues: vi.fn(),
    findIssueById,
  })
);

import {
  getUserIssue,
} from "@/server/modules/issues/issue.service";

import { ApiError } from "@/server/http/errors";

const issue = {
  id: "issue-123",
  title: "Login error",
  status: "OPEN",
  priority: "MEDIUM",
};

beforeEach(() => {
  vi.resetAllMocks();

  findIssueById.mockResolvedValue(issue);
});

describe("View issue service", () => {
  it("returns the owned issue", async () => {
    expect(
      await getUserIssue("user-123", "issue-123")
    ).toEqual(issue);
  });

  it("passes ownership and issue ID to repository", async () => {
    await getUserIssue("user-123", "issue-123");

    expect(findIssueById)
      .toHaveBeenCalledExactlyOnceWith(
        "user-123",
        "issue-123"
      );
  });

  it("B03: returns 404 for inaccessible issues", async () => {
    findIssueById.mockResolvedValueOnce(null);

    const result = getUserIssue(
      "user-123",
      "issue-123"
    );

    await expect(result).rejects.toBeInstanceOf(
      ApiError
    );

    await expect(result).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Issue not found",
    });
  });

  it("propagates repository failures", async () => {
    findIssueById.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      getUserIssue("user-123", "issue-123")
    ).rejects.toThrow("Database unavailable");
  });
});