import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { requireUser, getUserIssue } = vi.hoisted(
  () => ({
    requireUser: vi.fn(),
    getUserIssue: vi.fn(),
  })
);

vi.mock("@/server/modules/auth/session", () => ({
  requireUser,
}));

vi.mock(
  "@/server/modules/issues/issue.service",
  () => ({
    createUserIssue: vi.fn(),
    listUserIssues: vi.fn(),
    getUserIssue,
  })
);

vi.mock("@/server/config/env", () => ({
  getEnv: () => ({
    APP_URL: "http://localhost:3000",
  }),
}));

import { ApiError } from "@/server/http/errors";

import {
  getIssueController,
} from "@/server/modules/issues/issue.controller";

const issue = {
  id: "issue-123",
  title: "Login error",
  status: "OPEN",
  priority: "MEDIUM",
};

function callController(id = "issue-123") {
  return getIssueController(
    new Request(
      `http://localhost:3000/api/issues/${id}`
    ),
    {
      params: Promise.resolve({ id }),
    }
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  requireUser.mockResolvedValue({
    id: "user-123",
  });

  getUserIssue.mockResolvedValue(issue);
});

describe("View issue controller", () => {
  it("returns HTTP 200 and the issue", async () => {
    const response = await callController();

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      issue,
    });
  });

  it("passes authenticated ownership to service", async () => {
    await callController();

    expect(getUserIssue)
      .toHaveBeenCalledExactlyOnceWith(
        "user-123",
        "issue-123"
      );
  });

  it("B06: rejects unauthenticated requests", async () => {
    requireUser.mockRejectedValueOnce(
      new ApiError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      )
    );

    const response = await callController();

    expect(response.status).toBe(401);

    expect(getUserIssue).not.toHaveBeenCalled();
  });

  it("B03: returns 404 for inaccessible issues", async () => {
    getUserIssue.mockRejectedValueOnce(
      new ApiError(
        404,
        "NOT_FOUND",
        "Issue not found"
      )
    );

    const response = await callController();

    expect(response.status).toBe(404);

    expect(await response.json()).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Issue not found",
      },
    });
  });

  it.each([
    "",
    " ",
    "a".repeat(101),
    "invalid/id",
  ])("rejects invalid issue ID %s", async (id) => {
    const response = await callController(id);

    expect(response.status).toBe(400);

    expect(getUserIssue).not.toHaveBeenCalled();
  });

  it("prevents caching of private data", async () => {
    const response = await callController();

    expect(
      response.headers.get("Cache-Control")
    ).toBe("no-store");
  });

  it("prevents caching of error responses", async () => {
    const response = await callController("");

    expect(
      response.headers.get("Cache-Control")
    ).toBe("no-store");
  });

  it("returns a generic unexpected-error response", async () => {
    getUserIssue.mockRejectedValueOnce(
      new Error("Private database error")
    );

    const response = await callController();

    expect(response.status).toBe(500);

    const body = await response.json();

    expect(body.error.code).toBe(
      "INTERNAL_SERVER_ERROR"
    );

    expect(body.error.message).toBe(
      "Something went wrong"
    );

    expect(JSON.stringify(body)).not.toContain(
      "Private database error"
    );
  });
});