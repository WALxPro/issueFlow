import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const {
  requireUser,
  deleteUserIssue,
  assertTrustedOrigin,
} = vi.hoisted(() => ({
  requireUser: vi.fn(),
  deleteUserIssue: vi.fn(),
  assertTrustedOrigin: vi.fn(),
}));

vi.mock("@/server/modules/auth/session", () => ({
  requireUser,
}));

vi.mock("@/server/security/csrf", () => ({
  assertTrustedOrigin,
}));

vi.mock(
  "@/server/modules/issues/issue.service",
  () => ({
    createUserIssue: vi.fn(),
    listUserIssues: vi.fn(),
    getUserIssue: vi.fn(),
    deleteUserIssue,
  })
);

import { ApiError } from "@/server/http/errors";

import {
  deleteIssueController,
} from "@/server/modules/issues/issue.controller";

function createRequest(id = "issue-123") {
  return new Request(
    `http://localhost:3000/api/issues/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: {
        Origin: "http://localhost:3000",
      },
    }
  );
}

function callController(id = "issue-123") {
  return deleteIssueController(
    createRequest(id),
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

  deleteUserIssue.mockResolvedValue(undefined);
});

describe("Delete issue controller", () => {
  it("returns HTTP 204 with no response body", async () => {
    const response = await callController();

    expect(response.status).toBe(204);

    expect(await response.text()).toBe("");
  });

  it("validates the trusted request origin", async () => {
    await callController();

    expect(
      assertTrustedOrigin
    ).toHaveBeenCalledWith(
      expect.any(Request)
    );
  });

  it("B14: rejects untrusted origins before authentication", async () => {
    assertTrustedOrigin.mockImplementationOnce(() => {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Untrusted request origin"
      );
    });

    const response = await callController();

    expect(response.status).toBe(403);

    expect(requireUser)
      .not.toHaveBeenCalled();

    expect(deleteUserIssue)
      .not.toHaveBeenCalled();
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

    expect(deleteUserIssue)
      .not.toHaveBeenCalled();
  });

  it("passes authenticated ownership and issue ID", async () => {
    await callController();

    expect(
      deleteUserIssue
    ).toHaveBeenCalledExactlyOnceWith(
      "user-123",
      "issue-123"
    );
  });

  it("B03: returns 404 for inaccessible issues", async () => {
    deleteUserIssue.mockRejectedValueOnce(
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

  it.each(["", " ", "invalid!id", "a".repeat(101)])(
    "rejects invalid issue ID %s",
    async (id) => {
      const response = await callController(id);

      expect(response.status).toBe(400);

      expect(deleteUserIssue)
        .not.toHaveBeenCalled();
    }
  );

  it("prevents caching of successful responses", async () => {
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

  it("returns generic errors without exposing database details", async () => {
    deleteUserIssue.mockRejectedValueOnce(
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