import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

const {
  limit,
  fixedWindow,
  getRedis,
  Ratelimit,
} = vi.hoisted(() => {
  const limit = vi.fn();
  const fixedWindow = vi.fn();
  const getRedis = vi.fn();

  const Ratelimit = vi.fn(function () {
    return { limit };
  });

  Ratelimit.fixedWindow = fixedWindow;

  return {
    limit,
    fixedWindow,
    getRedis,
    Ratelimit,
  };
});

vi.mock("@upstash/ratelimit", () => ({
  Ratelimit,
}));

vi.mock("@/server/cache/redis", () => ({
  getRedis,
}));

import { enforceRateLimit } from "@/server/security/rate-limit";

const policy = {
  key: "test-user",
  namespace: "auth:login",
  points: 5,
  duration: 900,
};

const testRunId =
  "4e3454c0-f024-4db4-b781-5b1017acbd48";

beforeEach(() => {
  vi.resetAllMocks();

  getRedis.mockResolvedValue({});

  fixedWindow.mockReturnValue("mock-algorithm");

  Ratelimit.mockImplementation(function () {
    return { limit };
  });

  limit.mockResolvedValue({
    success: true,
    remaining: 4,
    limit: 5,
    reset: Date.now() + 900000,
    pending: Promise.resolve(),
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("B13: Upstash reusable rate limiting", () => {
  it("allows requests within the limit", async () => {
    await expect(
      enforceRateLimit(policy)
    ).resolves.toBeUndefined();
  });

  it("configures the fixed window algorithm", async () => {
    await enforceRateLimit(policy);

    expect(fixedWindow).toHaveBeenCalledWith(
      5,
      "900 s"
    );
  });

  it("configures the rate limiter correctly", async () => {
    await enforceRateLimit(policy);

    expect(Ratelimit).toHaveBeenCalledWith(
      expect.objectContaining({
        prefix: "issueflow:auth:login",
        limiter: "mock-algorithm",
        analytics: false,
        ephemeralCache: false,
        timeout: 3000,
      })
    );
  });

  it("uses a run-specific namespace for integration tests", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv(
      "ISSUEFLOW_INTEGRATION_TEST_RUN",
      "1"
    );
    vi.stubEnv("ISSUEFLOW_TEST_RUN_ID", testRunId);

    await enforceRateLimit(policy);

    expect(Ratelimit).toHaveBeenCalledWith(
      expect.objectContaining({
        prefix: `issueflow:test:${testRunId}:auth:login`,
      })
    );
  });

  it("uses a run-specific namespace for local E2E tests", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_URL", "http://localhost:3000");
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("ISSUEFLOW_E2E_TEST_RUN", "1");
    vi.stubEnv("ISSUEFLOW_TEST_RUN_ID", testRunId);

    await enforceRateLimit(policy);

    expect(Ratelimit).toHaveBeenCalledWith(
      expect.objectContaining({
        prefix: `issueflow:test:${testRunId}:auth:login`,
      })
    );
  });

  it("does not apply test namespaces in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_URL", "https://issueflow.example");
    vi.stubEnv("ISSUEFLOW_TEST_RUN_ID", testRunId);
    vi.stubEnv("ISSUEFLOW_E2E_TEST_RUN", "");
    vi.stubEnv("ISSUEFLOW_INTEGRATION_TEST_RUN", "");

    await enforceRateLimit(policy);

    expect(Ratelimit).toHaveBeenCalledWith(
      expect.objectContaining({
        prefix: "issueflow:auth:login",
      })
    );
  });

  it("fails closed for an invalid test runtime", async () => {
    const logger = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv(
      "ISSUEFLOW_INTEGRATION_TEST_RUN",
      "1"
    );
    vi.stubEnv("ISSUEFLOW_TEST_RUN_ID", testRunId);

    try {
      await expect(
        enforceRateLimit(policy)
      ).rejects.toMatchObject({
        status: 503,
        code: "SERVICE_UNAVAILABLE",
      });

      expect(Ratelimit).not.toHaveBeenCalled();
      expect(limit).not.toHaveBeenCalled();
    } finally {
      logger.mockRestore();
    }
  });

  it("hashes identifiers before accessing Redis", async () => {
    await enforceRateLimit({
      ...policy,
      key: "ali@example.com",
    });

    const [identifier] = limit.mock.calls[0];

    expect(identifier).not.toBe("ali@example.com");
    expect(identifier).toMatch(/^[a-f0-9]{64}$/);
  });

  it("rejects requests exceeding the limit", async () => {
    limit.mockResolvedValueOnce({
      success: false,
      remaining: 0,
      limit: 5,
      reset: Date.now() + 60000,
      pending: Promise.resolve(),
    });

    await expect(
      enforceRateLimit(policy)
    ).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
    });
  });

  it("returns 503 when the Redis command fails", async () => {
    limit.mockRejectedValueOnce(
      new Error("Redis unavailable")
    );

    await expect(
      enforceRateLimit(policy)
    ).rejects.toMatchObject({
      status: 503,
      code: "SERVICE_UNAVAILABLE",
    });
  });

  it("logs safe diagnostics when the Redis command fails", async () => {
    const logger = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const error = new Error(
      "token=secret ali@example.com"
    );
    error.code = "ECONNRESET";
    error.status = 503;
    error.cause = Object.assign(
      new Error("redis endpoint details"),
      { code: "ETIMEDOUT" }
    );

    limit.mockRejectedValueOnce(error);

    try {
      await expect(
        enforceRateLimit(policy)
      ).rejects.toMatchObject({
        status: 503,
        code: "SERVICE_UNAVAILABLE",
      });

      expect(logger).toHaveBeenCalledWith(
        "Rate limiting service unavailable",
        {
          stage: "limit",
          errorName: "Error",
          errorCode: "ECONNRESET",
          httpStatus: 503,
          causeCode: "ETIMEDOUT",
        }
      );

      const logOutput = JSON.stringify(
        logger.mock.calls
      );
      expect(logOutput).not.toContain("secret");
      expect(logOutput).not.toContain(
        "ali@example.com"
      );
      expect(logOutput).not.toContain(
        "redis endpoint details"
      );
    } finally {
      logger.mockRestore();
    }
  });

  it("returns 503 when Redis initialization fails", async () => {
    getRedis.mockRejectedValueOnce(
      new Error("Invalid configuration")
    );

    await expect(
      enforceRateLimit(policy)
    ).rejects.toMatchObject({
      status: 503,
      code: "SERVICE_UNAVAILABLE",
    });
  });

  it("fails closed when Upstash times out", async () => {
    limit.mockResolvedValueOnce({
      success: true,
      reason: "timeout",
      pending: Promise.resolve(),
    });

    await expect(
      enforceRateLimit(policy)
    ).rejects.toMatchObject({
      status: 503,
      code: "SERVICE_UNAVAILABLE",
    });
  });

  it("supports different API policies", async () => {
    await enforceRateLimit({
      key: "user-123",
      namespace: "issues:create",
      points: 30,
      duration: 60,
    });

    expect(fixedWindow).toHaveBeenCalledWith(
      30,
      "60 s"
    );

    expect(Ratelimit).toHaveBeenCalledWith(
      expect.objectContaining({
        prefix: "issueflow:issues:create",
      })
    );
  });

  it.each([
    { key: "" },
    { key: null },
    { namespace: "" },
    { namespace: null },
    { points: 0 },
    { points: -1 },
    { points: 1.5 },
    { duration: 0 },
    { duration: -1 },
    { duration: 1.5 },
  ])("rejects invalid policy %j", async (changes) => {
    await expect(
      enforceRateLimit({
        ...policy,
        ...changes,
      })
    ).rejects.toThrow(TypeError);

    expect(getRedis).not.toHaveBeenCalled();
  });
});