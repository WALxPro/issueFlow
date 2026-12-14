import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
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