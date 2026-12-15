import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { requireUser, listUserIssues } = vi.hoisted(
  () => ({
    requireUser: vi.fn(),
    listUserIssues: vi.fn(),
  })
);

vi.mock("@/server/modules/auth/session", () => ({
  requireUser,
}));

vi.mock(
  "@/server/modules/issues/issue.service",
  () => ({
    createUserIssue: vi.fn(),
    listUserIssues,
  })
);

vi.mock("@/server/config/env", () => ({
  getEnv: () => ({
    APP_URL: "http://localhost:3000",
  }),
}));

import { ApiError } from "@/server/http/errors";

import {
  listIssuesController,
} from "@/server/modules/issues/issue.controller";

const user = {
  id: "user-123",
  name: "Test User",
  email: "test@example.com",
};

const result = {
  issues: [],
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
};

function makeRequest(query = "") {
  return new Request(
    `http://localhost:3000/api/issues${query}`
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  requireUser.mockResolvedValue(user);
  listUserIssues.mockResolvedValue(result);
});

describe("List issues controller", () => {
  it("returns HTTP 200 and issue data", async () => {
    const response = await listIssuesController(
      makeRequest()
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(result);
  });

  it("authenticates the request", async () => {
    await listIssuesController(makeRequest());

    expect(requireUser).toHaveBeenCalledOnce();
  });

  it("passes authenticated user ID and default query", async () => {
    await listIssuesController(makeRequest());

    expect(listUserIssues).toHaveBeenCalledWith(
      user.id,
      {
        search: "",
        page: 1,
        limit: 10,
      }
    );
  });

  it("B04: parses search filters and pagination", async () => {
    await listIssuesController(
      makeRequest(
        "?search=login&status=OPEN&priority=HIGH&page=2&limit=5"
      )
    );

    expect(listUserIssues).toHaveBeenCalledWith(
      user.id,
      {
        search: "login",
        status: "OPEN",
        priority: "HIGH",
        page: 2,
        limit: 5,
      }
    );
  });

  it("B06: returns 401 for unauthenticated requests", async () => {
    requireUser.mockRejectedValueOnce(
      new ApiError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      )
    );

    const response = await listIssuesController(
      makeRequest()
    );

    expect(response.status).toBe(401);
    expect(listUserIssues).not.toHaveBeenCalled();
  });

  it.each([
    "?page=0",
    "?limit=51",
    "?status=CLOSED",
    "?priority=INVALID",
    "?unknown=value",
    "?userId=another-user",
  ])("returns 400 for invalid query %s", async (query) => {
    const response = await listIssuesController(
      makeRequest(query)
    );

    expect(response.status).toBe(400);
    expect(listUserIssues).not.toHaveBeenCalled();
  });

  it.each([
    "?page=1&page=2",
    "?search=login&search=dashboard",
    "?status=OPEN&status=RESOLVED",
  ])("rejects duplicate query parameters %s", async (query) => {
    const response = await listIssuesController(
      makeRequest(query)
    );

    expect(response.status).toBe(400);
    expect(listUserIssues).not.toHaveBeenCalled();
  });

  it("authenticates before validating query parameters", async () => {
    requireUser.mockRejectedValueOnce(
      new ApiError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      )
    );

    const response = await listIssuesController(
      makeRequest("?page=invalid")
    );

    expect(response.status).toBe(401);
  });

  it("does not cache successful private responses", async () => {
    const response = await listIssuesController(
      makeRequest()
    );

    expect(
      response.headers.get("Cache-Control")
    ).toBe("no-store");
  });

  it("does not cache error responses", async () => {
    const response = await listIssuesController(
      makeRequest("?page=0")
    );

    expect(
      response.headers.get("Cache-Control")
    ).toBe("no-store");
  });

  it("returns a generic 500 response for unexpected failures", async () => {
    listUserIssues.mockRejectedValueOnce(
      new Error("Database connection failed")
    );

    const response = await listIssuesController(
      makeRequest()
    );

    const body = await response.json();

    expect(response.status).toBe(500);

    expect(body.error.code).toBe(
      "INTERNAL_SERVER_ERROR"
    );

    expect(body.error.message).toBe(
      "Something went wrong"
    );

    expect(JSON.stringify(body)).not.toContain(
      "Database connection failed"
    );
  });
});