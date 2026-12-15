import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

const {
  createUserIssue,
  requireUser,
  getEnv,
} = vi.hoisted(() => ({
  createUserIssue: vi.fn(),
  requireUser: vi.fn(),
  getEnv: vi.fn(),
}));

vi.mock(
  "@/server/modules/issues/issue.service",
  () => ({
    createUserIssue,
  })
);

vi.mock("@/server/modules/auth/session", () => ({
  requireUser,
}));

vi.mock("@/server/config/env", () => ({
  getEnv,
}));

import { ApiError } from "@/server/http/errors";

import {
  createIssueController,
} from "@/server/modules/issues/issue.controller";

const APP_URL = "http://localhost:3000";

const authenticatedUser = {
  id: "user-123",
  name: "Ali Khan",
  email: "ali@example.com",
};

const issueData = {
  title: "Login button not working",
  description: "Button becomes unresponsive.",
  priority: "HIGH",
};

const createdIssue = {
  id: "issue-123",
  ...issueData,
  status: "OPEN",
  createdAt: "2026-12-15T12:00:00.000Z",
  updatedAt: "2026-12-15T12:00:00.000Z",
};

function createRequest({
  body = issueData,
  origin = APP_URL,
  rawBody,
} = {}) {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  return new Request(`${APP_URL}/api/issues`, {
    method: "POST",
    headers,
    body: rawBody ?? JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();

  getEnv.mockReturnValue({
    APP_URL,
  });

  requireUser.mockResolvedValue(
    authenticatedUser
  );

  createUserIssue.mockResolvedValue(
    createdIssue
  );

  vi.spyOn(console, "error").mockImplementation(
    () => {}
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Create issue controller", () => {
  it("B01: returns status 201 for successful issue creation", async () => {
    const response = await createIssueController(
      createRequest()
    );

    expect(response.status).toBe(201);

    expect(await response.json()).toEqual({
      issue: createdIssue,
    });
  });

  it("B01: creates an issue for the authenticated owner", async () => {
    await createIssueController(createRequest());

    expect(createUserIssue)
      .toHaveBeenCalledExactlyOnceWith(
        authenticatedUser.id,
        issueData
      );
  });

  it("B01: assigns default MEDIUM priority", async () => {
    const response = await createIssueController(
      createRequest({
        body: {
          title: "Login bug",
        },
      })
    );

    expect(response.status).toBe(201);

    expect(createUserIssue).toHaveBeenCalledWith(
      authenticatedUser.id,
      {
        title: "Login bug",
        priority: "MEDIUM",
      }
    );
  });

  it("normalizes title and description before calling service", async () => {
    const response = await createIssueController(
      createRequest({
        body: {
          title: "  Login button not working  ",
          description: "  Button becomes unresponsive.  ",
          priority: "HIGH",
        },
      })
    );

    expect(response.status).toBe(201);

    expect(createUserIssue).toHaveBeenCalledWith(
      authenticatedUser.id,
      issueData
    );
  });

  it.each([
    "",
    "   ",
    "a".repeat(121),
  ])("B02: rejects invalid issue title: %j", async (title) => {
    const response = await createIssueController(
      createRequest({
        body: {
          ...issueData,
          title,
        },
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
      },
    });

    expect(createUserIssue).not.toHaveBeenCalled();
  });

  it.each([
    { priority: "URGENT" },
    { description: "a".repeat(2001) },
  ])("rejects invalid issue data: %j", async (invalidData) => {
    const response = await createIssueController(
      createRequest({
        body: {
          ...issueData,
          ...invalidData,
        },
      })
    );

    expect(response.status).toBe(400);

    expect(createUserIssue).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const response = await createIssueController(
      createRequest({
        rawBody: '{"title":',
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "BAD_REQUEST",
      },
    });

    expect(createUserIssue).not.toHaveBeenCalled();
  });

  it("rejects attempts to override issue ownership", async () => {
    const response = await createIssueController(
      createRequest({
        body: {
          ...issueData,
          userId: "another-user",
        },
      })
    );

    expect(response.status).toBe(400);

    expect(createUserIssue).not.toHaveBeenCalled();
  });

  it("rejects unauthorized status overrides", async () => {
    const response = await createIssueController(
      createRequest({
        body: {
          ...issueData,
          status: "RESOLVED",
        },
      })
    );

    expect(response.status).toBe(400);

    expect(createUserIssue).not.toHaveBeenCalled();
  });

  it("B06: rejects unauthenticated requests", async () => {
    requireUser.mockRejectedValueOnce(
      new ApiError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      )
    );

    const response = await createIssueController(
      createRequest()
    );

    expect(response.status).toBe(401);

    expect(await response.json()).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });

    expect(createUserIssue).not.toHaveBeenCalled();
  });

  it.each([
    "https://untrusted.example.com",
    null,
  ])("B14: rejects untrusted or missing origin: %s", async (origin) => {
    const response = await createIssueController(
      createRequest({ origin })
    );

    expect(response.status).toBe(403);

    expect(requireUser).not.toHaveBeenCalled();

    expect(createUserIssue).not.toHaveBeenCalled();
  });

  it("authenticates the user before creating an issue", async () => {
    await createIssueController(createRequest());

    expect(requireUser).toHaveBeenCalledBefore(
      createUserIssue
    );
  });

  it("prevents caching of private issue data", async () => {
    const response = await createIssueController(
      createRequest()
    );

    expect(
      response.headers.get("cache-control")
    ).toBe("no-store");
  });

  it("returns a generic 500 for unexpected service errors", async () => {
    createUserIssue.mockRejectedValueOnce(
      new Error("Internal database details")
    );

    const response = await createIssueController(
      createRequest()
    );

    expect(response.status).toBe(500);

    expect(await response.json()).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong",
      },
    });
  });
});