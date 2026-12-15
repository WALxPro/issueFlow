import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

const {
  registerUser,
  authenticateUser,
  createSession,
  enforceRateLimit,
  getEnv,
  getClientIdentity,
} = vi.hoisted(() => ({
  registerUser: vi.fn(),
  authenticateUser: vi.fn(),
  createSession: vi.fn(),
  enforceRateLimit: vi.fn(),
  getEnv: vi.fn(),
  getClientIdentity: vi.fn(),
}));

vi.mock("@/server/modules/auth/auth.service", () => ({
  registerUser,
  authenticateUser,
}));

vi.mock("@/server/modules/auth/session", () => ({
  createSession,
}));

vi.mock("@/server/security/rate-limit", () => ({
  enforceRateLimit,
}));

vi.mock("@/server/config/env", () => ({
  getEnv,
}));

vi.mock("@/server/security/client-identity", () => ({
  getClientIdentity,
}));

import { ApiError } from "@/server/http/errors";

import {
  registerController,
  loginController,
} from "@/server/modules/auth/auth.controller";

const APP_URL = "http://localhost:3000";

const registrationData = {
  name: "Ali Khan",
  email: "ali@example.com",
  password: "SecurePassword123",
};

const safeUser = {
  id: "user-123",
  name: registrationData.name,
  email: registrationData.email,
};

function createRequest({
  body = registrationData,
  origin = APP_URL,
  rawBody,
} = {}) {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  return new Request(`${APP_URL}/api/auth/register`, {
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

  getClientIdentity.mockReturnValue(
    "unknown-client"
  );

  enforceRateLimit.mockResolvedValue(undefined);

  registerUser.mockResolvedValue(safeUser);

  authenticateUser.mockResolvedValue(safeUser);

  createSession.mockResolvedValue(undefined);

  vi.spyOn(console, "error").mockImplementation(
    () => {}
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ========================================
// REGISTRATION CONTROLLER
// ========================================

describe("Registration controller", () => {
  it("B07: returns status 201 for valid registration", async () => {
    const response = await registerController(
      createRequest()
    );

    expect(response.status).toBe(201);

    expect(await response.json()).toEqual({
      user: safeUser,
    });

    expect(registerUser).toHaveBeenCalledWith(
      registrationData
    );
  });

  it("B07: normalizes registration data before calling service", async () => {
    const response = await registerController(
      createRequest({
        body: {
          name: "  Ali Khan  ",
          email: "  ALI@EXAMPLE.COM  ",
          password: registrationData.password,
        },
      })
    );

    expect(response.status).toBe(201);

    expect(registerUser).toHaveBeenCalledWith(
      registrationData
    );
  });

  it("B07: does not expose sensitive password fields", async () => {
    const response = await registerController(
      createRequest()
    );

    const body = await response.json();

    expect(body.user).not.toHaveProperty("password");

    expect(body.user).not.toHaveProperty(
      "passwordHash"
    );
  });

  it("B07: does not set an authentication session cookie", async () => {
    const response = await registerController(
      createRequest()
    );

    expect(response.status).toBe(201);

    expect(
      response.headers.get("set-cookie")
    ).toBeNull();
  });

  it("B08: returns status 409 for duplicate email", async () => {
    registerUser.mockRejectedValueOnce(
      new ApiError(
        409,
        "EMAIL_ALREADY_EXISTS",
        "An account with this email already exists"
      )
    );

    const response = await registerController(
      createRequest()
    );

    expect(response.status).toBe(409);

    expect(await response.json()).toEqual({
      error: {
        code: "EMAIL_ALREADY_EXISTS",
        message: "An account with this email already exists",
      },
    });
  });

  it("B13: applies the registration rate limit policy", async () => {
    const request = createRequest();

    await registerController(request);

    expect(getClientIdentity).toHaveBeenCalledWith(
      request
    );

    expect(enforceRateLimit).toHaveBeenCalledWith({
      key: "unknown-client",
      namespace: "auth:register",
      points: 5,
      duration: 900,
    });
  });

  it("B13: returns 429 when rate limit is exceeded", async () => {
    enforceRateLimit.mockRejectedValueOnce(
      new ApiError(
        429,
        "RATE_LIMITED",
        "Too many requests. Please try again later."
      )
    );

    const response = await registerController(
      createRequest()
    );

    expect(response.status).toBe(429);

    expect(await response.json()).toMatchObject({
      error: {
        code: "RATE_LIMITED",
      },
    });

    expect(registerUser).not.toHaveBeenCalled();
  });

  it("B14: rejects requests from untrusted origins", async () => {
    const response = await registerController(
      createRequest({
        origin: "https://untrusted.example.com",
      })
    );

    expect(response.status).toBe(403);

    expect(getClientIdentity).not.toHaveBeenCalled();

    expect(enforceRateLimit).not.toHaveBeenCalled();

    expect(registerUser).not.toHaveBeenCalled();
  });

  it("B14: rejects requests with missing origin", async () => {
    const response = await registerController(
      createRequest({
        origin: null,
      })
    );

    expect(response.status).toBe(403);

    expect(enforceRateLimit).not.toHaveBeenCalled();

    expect(registerUser).not.toHaveBeenCalled();
  });

  it.each([
    { name: "" },
    { name: "   " },
    { email: "invalid-email" },
    { password: "short" },
    { role: "ADMIN" },
  ])("rejects invalid registration input: %j", async (invalidData) => {
    const response = await registerController(
      createRequest({
        body: {
          ...registrationData,
          ...invalidData,
        },
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
      },
    });

    expect(enforceRateLimit).toHaveBeenCalled();

    expect(registerUser).not.toHaveBeenCalled();
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await registerController(
      createRequest({
        rawBody: '{"name":',
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "BAD_REQUEST",
      },
    });

    expect(registerUser).not.toHaveBeenCalled();
  });

  it("returns 503 when rate limiting is unavailable", async () => {
    enforceRateLimit.mockRejectedValueOnce(
      new ApiError(
        503,
        "SERVICE_UNAVAILABLE",
        "Service temporarily unavailable"
      )
    );

    const response = await registerController(
      createRequest()
    );

    expect(response.status).toBe(503);

    expect(await response.json()).toMatchObject({
      error: {
        code: "SERVICE_UNAVAILABLE",
      },
    });

    expect(registerUser).not.toHaveBeenCalled();
  });

  it("returns a generic 500 for unexpected errors", async () => {
    registerUser.mockRejectedValueOnce(
      new Error("Internal database connection details")
    );

    const response = await registerController(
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

  it("enforces rate limiting before calling registration service", async () => {
    await registerController(createRequest());

    expect(enforceRateLimit).toHaveBeenCalledBefore(
      registerUser
    );
  });
});

// ========================================
// LOGIN CONTROLLER
// ========================================

const loginData = {
  email: registrationData.email,
  password: registrationData.password,
};

function createLoginRequest({
  body = loginData,
  origin = APP_URL,
  rawBody,
} = {}) {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  return new Request(`${APP_URL}/api/auth/login`, {
    method: "POST",
    headers,
    body: rawBody ?? JSON.stringify(body),
  });
}

describe("Login controller", () => {
  it("B09: returns status 200 for valid credentials", async () => {
    const response = await loginController(
      createLoginRequest()
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      user: safeUser,
    });

    expect(authenticateUser).toHaveBeenCalledWith(
      loginData
    );
  });

  it("B09: creates a session for the authenticated user", async () => {
    await loginController(createLoginRequest());

    expect(createSession)
      .toHaveBeenCalledExactlyOnceWith(safeUser.id);

    expect(authenticateUser).toHaveBeenCalledBefore(
      createSession
    );
  });

  it("B09: normalizes email before authentication", async () => {
    const response = await loginController(
      createLoginRequest({
        body: {
          ...loginData,
          email: "  ALI@EXAMPLE.COM  ",
        },
      })
    );

    expect(response.status).toBe(200);

    expect(authenticateUser).toHaveBeenCalledWith(
      loginData
    );
  });

  it("B09: returns only safe user information", async () => {
    const response = await loginController(
      createLoginRequest()
    );

    const body = await response.json();

    expect(body.user).toEqual(safeUser);

    expect(body.user).not.toHaveProperty("password");

    expect(body.user).not.toHaveProperty(
      "passwordHash"
    );
  });

  it("B10: returns generic 401 for invalid credentials", async () => {
    authenticateUser.mockRejectedValueOnce(
      new ApiError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password"
      )
    );

    const response = await loginController(
      createLoginRequest()
    );

    expect(response.status).toBe(401);

    expect(await response.json()).toEqual({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      },
    });

    expect(createSession).not.toHaveBeenCalled();
  });

  it("B13: applies independent client and account rate limits", async () => {
    const request = createLoginRequest();

    await loginController(request);

    expect(getClientIdentity).toHaveBeenCalledWith(
      request
    );

    expect(enforceRateLimit).toHaveBeenCalledTimes(2);

    expect(enforceRateLimit).toHaveBeenNthCalledWith(
      1,
      {
        key: "unknown-client",
        namespace: "auth:login:client",
        points: 20,
        duration: 900,
      }
    );

    expect(enforceRateLimit).toHaveBeenNthCalledWith(
      2,
      {
        key: loginData.email,
        namespace: "auth:login:account",
        points: 5,
        duration: 900,
      }
    );
  });

  it("B13: uses normalized email for account rate limiting", async () => {
    await loginController(
      createLoginRequest({
        body: {
          ...loginData,
          email: "  ALI@EXAMPLE.COM  ",
        },
      })
    );

    expect(enforceRateLimit).toHaveBeenNthCalledWith(
      2,
      {
        key: loginData.email,
        namespace: "auth:login:account",
        points: 5,
        duration: 900,
      }
    );
  });

  it("B13: rejects requests exceeding the client rate limit", async () => {
    enforceRateLimit.mockRejectedValueOnce(
      new ApiError(
        429,
        "RATE_LIMITED",
        "Too many requests. Please try again later."
      )
    );

    const response = await loginController(
      createLoginRequest()
    );

    expect(response.status).toBe(429);

    expect(enforceRateLimit).toHaveBeenCalledOnce();

    expect(authenticateUser).not.toHaveBeenCalled();

    expect(createSession).not.toHaveBeenCalled();
  });

  it("B13: rejects requests exceeding the account rate limit", async () => {
    enforceRateLimit
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(
        new ApiError(
          429,
          "RATE_LIMITED",
          "Too many requests. Please try again later."
        )
      );

    const response = await loginController(
      createLoginRequest()
    );

    expect(response.status).toBe(429);

    expect(enforceRateLimit).toHaveBeenCalledTimes(2);

    expect(authenticateUser).not.toHaveBeenCalled();

    expect(createSession).not.toHaveBeenCalled();
  });

  it.each([
    "https://untrusted.example.com",
    null,
  ])("B14: rejects untrusted or missing origin: %s", async (origin) => {
    const response = await loginController(
      createLoginRequest({ origin })
    );

    expect(response.status).toBe(403);

    expect(enforceRateLimit).not.toHaveBeenCalled();

    expect(authenticateUser).not.toHaveBeenCalled();

    expect(createSession).not.toHaveBeenCalled();
  });

  it.each([
    { email: "" },
    { email: "invalid-email" },
    { password: "" },
    { password: "a".repeat(73) },
    { role: "ADMIN" },
  ])("rejects invalid login input: %j", async (invalidData) => {
    const response = await loginController(
      createLoginRequest({
        body: {
          ...loginData,
          ...invalidData,
        },
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
      },
    });

    expect(enforceRateLimit).toHaveBeenCalledOnce();

    expect(authenticateUser).not.toHaveBeenCalled();

    expect(createSession).not.toHaveBeenCalled();
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await loginController(
      createLoginRequest({
        rawBody: '{"email":',
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "BAD_REQUEST",
      },
    });

    expect(authenticateUser).not.toHaveBeenCalled();

    expect(createSession).not.toHaveBeenCalled();
  });

  it("returns 503 when rate limiting is unavailable", async () => {
    enforceRateLimit.mockRejectedValueOnce(
      new ApiError(
        503,
        "SERVICE_UNAVAILABLE",
        "Service temporarily unavailable"
      )
    );

    const response = await loginController(
      createLoginRequest()
    );

    expect(response.status).toBe(503);

    expect(authenticateUser).not.toHaveBeenCalled();

    expect(createSession).not.toHaveBeenCalled();
  });

  it("returns a generic 500 when authentication fails unexpectedly", async () => {
    authenticateUser.mockRejectedValueOnce(
      new Error("Internal database details")
    );

    const response = await loginController(
      createLoginRequest()
    );

    expect(response.status).toBe(500);

    expect(await response.json()).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong",
      },
    });

    expect(createSession).not.toHaveBeenCalled();
  });

  it("returns a generic 500 when session creation fails", async () => {
    createSession.mockRejectedValueOnce(
      new Error("Session creation failed")
    );

    const response = await loginController(
      createLoginRequest()
    );

    expect(response.status).toBe(500);

    expect(await response.json()).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong",
      },
    });
  });

  it("enforces both rate limits before authentication", async () => {
    await loginController(createLoginRequest());

    expect(enforceRateLimit).toHaveBeenCalledTimes(2);

    const authenticationOrder =
      authenticateUser.mock.invocationCallOrder[0];

    for (const order of enforceRateLimit.mock.invocationCallOrder) {
      expect(order).toBeLessThan(authenticationOrder);
    }
  });
});