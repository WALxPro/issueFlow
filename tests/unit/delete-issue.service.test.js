import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { deleteIssue } = vi.hoisted(() => ({
  deleteIssue: vi.fn(),
}));

vi.mock(
  "@/server/modules/issues/issue.repository",
  () => ({
    createIssue: vi.fn(),
    listIssues: vi.fn(),
    findIssueById: vi.fn(),
    deleteIssue,
  })
);

import {
  deleteUserIssue,
} from "@/server/modules/issues/issue.service";

import { ApiError } from "@/server/http/errors";

beforeEach(() => {
  vi.resetAllMocks();

  deleteIssue.mockResolvedValue(true);
});

describe("Delete issue service", () => {
  it("successfully deletes an owned issue", async () => {
    await expect(
      deleteUserIssue("user-123", "issue-123")
    ).resolves.toBeUndefined();
  });

  it("passes authenticated ownership to repository", async () => {
    await deleteUserIssue(
      "user-123",
      "issue-123"
    );

    expect(
      deleteIssue
    ).toHaveBeenCalledExactlyOnceWith(
      "user-123",
      "issue-123"
    );
  });

  it("B03: returns 404 for missing or inaccessible issues", async () => {
    deleteIssue.mockResolvedValueOnce(false);

    const result = deleteUserIssue(
      "user-123",
      "issue-123"
    );

    await expect(result)
      .rejects.toBeInstanceOf(ApiError);

    await expect(result).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Issue not found",
    });
  });

  it("propagates repository failures", async () => {
    deleteIssue.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      deleteUserIssue("user-123", "issue-123")
    ).rejects.toThrow("Database unavailable");
  });
});