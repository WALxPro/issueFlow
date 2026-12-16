import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { updateIssue } = vi.hoisted(() => ({
  updateIssue: vi.fn(),
}));

vi.mock(
  "@/server/modules/issues/issue.repository",
  () => ({
    createIssue: vi.fn(),
    listIssues: vi.fn(),
    findIssueById: vi.fn(),
    deleteIssue: vi.fn(),
    updateIssue,
  })
);

import {
  updateUserIssue,
} from "@/server/modules/issues/issue.service";

const issue = {
  id: "issue-123",
  title: "Updated issue",
  status: "RESOLVED",
  priority: "HIGH",
};

beforeEach(() => {
  vi.resetAllMocks();

  updateIssue.mockResolvedValue(issue);
});

describe("Update issue service", () => {
  it("returns the updated issue", async () => {
    expect(
      await updateUserIssue(
        "user-123",
        "issue-123",
        { status: "RESOLVED" }
      )
    ).toEqual(issue);
  });

  it("passes only provided fields to repository", async () => {
    await updateUserIssue(
      "user-123",
      "issue-123",
      { status: "RESOLVED" }
    );

    expect(
      updateIssue
    ).toHaveBeenCalledExactlyOnceWith(
      "user-123",
      "issue-123",
      { status: "RESOLVED" }
    );
  });

  it("normalizes empty descriptions to null", async () => {
    await updateUserIssue(
      "user-123",
      "issue-123",
      { description: "" }
    );

    expect(updateIssue).toHaveBeenCalledWith(
      "user-123",
      "issue-123",
      { description: null }
    );
  });

  it("trims a provided description", async () => {
    await updateUserIssue(
      "user-123",
      "issue-123",
      { description: "  Updated description  " }
    );

    expect(updateIssue).toHaveBeenCalledWith(
      "user-123",
      "issue-123",
      { description: "Updated description" }
    );
  });

  it("B03: returns 404 for inaccessible issues", async () => {
    updateIssue.mockResolvedValueOnce(null);

    await expect(
      updateUserIssue(
        "user-123",
        "issue-123",
        { status: "RESOLVED" }
      )
    ).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Issue not found",
    });
  });

  it("propagates unexpected repository failures", async () => {
    updateIssue.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      updateUserIssue(
        "user-123",
        "issue-123",
        { status: "RESOLVED" }
      )
    ).rejects.toThrow("Database unavailable");
  });
});