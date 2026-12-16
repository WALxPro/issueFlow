import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const {
  requireUser,
  assertTrustedOrigin,
  updateUserIssue,
} = vi.hoisted(() => ({
  requireUser: vi.fn(),
  assertTrustedOrigin: vi.fn(),
  updateUserIssue: vi.fn(),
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
    deleteUserIssue: vi.fn(),
    updateUserIssue,
  })
);

import { ApiError } from "@/server/http/errors";

import {
  updateIssueController,
} from "@/server/modules/issues/issue.controller";

const issue = {
  id: "issue-123",
  title: "Updated issue",
  status: "RESOLVED",
  priority: "HIGH",
};

function callController(
  body = { status: "RESOLVED" },
  id = "issue-123"
) {
  return updateIssueController(
    new Request(
      `http://localhost:3000/api/issues/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:3000",
        },
        body: JSON.stringify(body),
      }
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

  updateUserIssue.mockResolvedValue(issue);
});

describe("Update issue controller", () => {
  it("returns 200 with the updated issue", async () => {
    const response = await callController();

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      issue,
    });
  });

  it("passes validated data and authenticated ownership", async () => {
    await callController({
      title: "  Updated title  ",
    });

    expect(
      updateUserIssue
    ).toHaveBeenCalledExactlyOnceWith(
      "user-123",
      "issue-123",
      { title: "Updated title" }
    );
  });

  it("B14: rejects untrusted origins", async () => {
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

    expect(updateUserIssue)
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

    expect(updateUserIssue)
      .not.toHaveBeenCalled();
  });

  it("B03: returns 404 for inaccessible issues", async () => {
    updateUserIssue.mockRejectedValueOnce(
      new ApiError(
        404,
        "NOT_FOUND",
        "Issue not found"
      )
    );

    const response = await callController();

    expect(response.status).toBe(404);
  });

  it.each([
    {},
    { title: "" },
    { status: "INVALID" },
    { priority: "URGENT" },
    { userId: "another-user" },
    { title: "a".repeat(121) },
  ])("rejects invalid update data", async (body) => {
    const response = await callController(body);

    expect(response.status).toBe(400);

    expect(updateUserIssue)
      .not.toHaveBeenCalled();
  });

  it("rejects invalid issue identifiers", async () => {
    const response = await callController(
      { status: "RESOLVED" },
      "invalid!id"
    );

    expect(response.status).toBe(400);

    expect(updateUserIssue)
      .not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const response = await updateIssueController(
      new Request(
        "http://localhost:3000/api/issues/issue-123",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Origin: "http://localhost:3000",
          },
          body: "{invalid-json",
        }
      ),
      {
        params: Promise.resolve({
          id: "issue-123",
        }),
      }
    );

    expect(response.status).toBe(400);

    expect(updateUserIssue)
      .not.toHaveBeenCalled();
  });

  it("returns no-store for successful responses", async () => {
    const response = await callController();

    expect(
      response.headers.get("Cache-Control")
    ).toBe("no-store");
  });

  it("returns no-store for error responses", async () => {
    const response = await callController({});

    expect(
      response.headers.get("Cache-Control")
    ).toBe("no-store");
  });

  it("returns generic unexpected errors", async () => {
    updateUserIssue.mockRejectedValueOnce(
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