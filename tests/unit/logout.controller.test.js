import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

const { destroySession, getEnv } =
  vi.hoisted(() => ({
    destroySession: vi.fn(),
    getEnv: vi.fn(),
  }));

vi.mock("@/server/modules/auth/session", () => ({
  createSession: vi.fn(),
  requireUser: vi.fn(),
  destroySession,
}));

vi.mock("@/server/config/env", () => ({
  getEnv,
}));

vi.mock("@/server/modules/auth/auth.service", () => ({
  registerUser: vi.fn(),
  authenticateUser: vi.fn(),
}));

vi.mock("@/server/security/rate-limit", () => ({
  enforceRateLimit: vi.fn(),
}));

vi.mock("@/server/security/client-identity", () => ({
  getClientIdentity: vi.fn(),
}));

import {
  logoutController,
} from "@/server/modules/auth/auth.controller";

const APP_URL = "http://localhost:3000";

function createRequest({
  origin = APP_URL,
} = {}) {
  const headers = new Headers();

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  return new Request(
    `${APP_URL}/api/auth/logout`,
    {
      method: "POST",
      headers,
    }
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  getEnv.mockReturnValue({
    APP_URL,
  });

  destroySession.mockResolvedValue(undefined);

  vi.spyOn(console, "error").mockImplementation(
    () => {}
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Logout controller", () => {
  it("B11: returns 204 after successful logout", async () => {
    const response = await logoutController(
      createRequest()
    );

    expect(response.status).toBe(204);
  });

  it("B11: destroys the current session", async () => {
    await logoutController(createRequest());

    expect(destroySession).toHaveBeenCalledOnce();
  });

  it("returns an empty response body", async () => {
    const response = await logoutController(
      createRequest()
    );

    expect(await response.text()).toBe("");
  });

  it("prevents caching of logout responses", async () => {
    const response = await logoutController(
      createRequest()
    );

    expect(
      response.headers.get("cache-control")
    ).toBe("no-store");
  });

  it("B14: rejects requests from untrusted origins", async () => {
    const response = await logoutController(
      createRequest({
        origin: "https://untrusted.example.com",
      })
    );

    expect(response.status).toBe(403);

    expect(destroySession).not.toHaveBeenCalled();
  });

  it("B14: rejects requests with missing origin", async () => {
    const response = await logoutController(
      createRequest({
        origin: null,
      })
    );

    expect(response.status).toBe(403);

    expect(destroySession).not.toHaveBeenCalled();
  });

  it("allows repeated logout requests", async () => {
    const firstResponse = await logoutController(
      createRequest()
    );

    const secondResponse = await logoutController(
      createRequest()
    );

    expect(firstResponse.status).toBe(204);

    expect(secondResponse.status).toBe(204);

    expect(destroySession).toHaveBeenCalledTimes(2);
  });

  it("returns a generic 500 when session deletion fails", async () => {
    destroySession.mockRejectedValueOnce(
      new Error("Internal database details")
    );

    const response = await logoutController(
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

  it("prevents caching of error responses", async () => {
    destroySession.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    const response = await logoutController(
      createRequest()
    );

    expect(
      response.headers.get("cache-control")
    ).toBe("no-store");
  });
});