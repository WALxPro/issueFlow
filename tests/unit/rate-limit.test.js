import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { consume, getRedis, RateLimiterRedis } =
  vi.hoisted(() => {
    const consume = vi.fn();
    const getRedis = vi.fn();

    const RateLimiterRedis = vi.fn(function () {
      return { consume };
    });

    return {
      consume,
      getRedis,
      RateLimiterRedis,
    };
  });

vi.mock("@/server/cache/redis", () => ({
  getRedis,
}));

vi.mock("rate-limiter-flexible", () => ({
  RateLimiterRedis,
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

  RateLimiterRedis.mockImplementation(function () {
    return { consume };
  });

  consume.mockResolvedValue({
    remainingPoints: 4,
    msBeforeNext: 900000,
    consumedPoints: 1,
  });
});

describe("B13: Reusable rate limiting", () => {
  it("allows requests within the configured limit", async () => {
    await expect(
      enforceRateLimit(policy)
    ).resolves.toBeUndefined();
  });

  it("configures the limiter using the supplied policy", async () => {
    await enforceRateLimit(policy);

    expect(RateLimiterRedis).toHaveBeenCalledWith(
      expect.objectContaining({
        keyPrefix: "issueflow:auth:login",
        points: 5,
        duration: 900,
        useRedisPackage: true,
        rejectIfRedisNotReady: true,
      })
    );

    expect(consume).toHaveBeenCalledTimes(1);
  });

  it("hashes identifiers before using them as Redis keys", async () => {
    await enforceRateLimit({
      ...policy,
      key: "ali@example.com",
    });

    const [identifier] = consume.mock.calls[0];

    expect(identifier).not.toBe("ali@example.com");
    expect(identifier).toMatch(/^[a-f0-9]{64}$/);
  });

  it("rejects requests exceeding the limit", async () => {
    consume.mockRejectedValueOnce({
      remainingPoints: 0,
      consumedPoints: 6,
      msBeforeNext: 60000,
    });

    await expect(
      enforceRateLimit(policy)
    ).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
    });
  });

  it("returns 503 when a Redis command fails", async () => {
    consume.mockRejectedValueOnce(
      new Error("Redis connection lost")
    );

    await expect(
      enforceRateLimit(policy)
    ).rejects.toMatchObject({
      status: 503,
      code: "SERVICE_UNAVAILABLE",
    });
  });

  it("returns 503 when Redis cannot connect", async () => {
    getRedis.mockRejectedValueOnce(
      new Error("Redis unavailable")
    );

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

    expect(RateLimiterRedis).toHaveBeenCalledWith(
      expect.objectContaining({
        keyPrefix: "issueflow:issues:create",
        points: 30,
        duration: 60,
      })
    );
  });

  it.each([
    { key: "" },
    { namespace: "" },
    { points: 0 },
    { points: -1 },
    { points: 1.5 },
    { duration: 0 },
    { duration: -1 },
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