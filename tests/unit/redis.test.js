import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { Redis, client, getEnv } = vi.hoisted(() => {
  const client = {
    ping: vi.fn(),
  };

  return {
    client,
    Redis: vi.fn(function () {
      return client;
    }),
    getEnv: vi.fn(),
  };
});

vi.mock("@upstash/redis", () => ({
  Redis,
}));

vi.mock("@/server/config/env", () => ({
  getEnv,
}));

let getRedis;

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();

  getEnv.mockReturnValue({
    UPSTASH_REDIS_REST_URL:
      "https://example.upstash.io",
    UPSTASH_REDIS_REST_TOKEN:
      "mock-test-token",
  });

  ({ getRedis } = await import("@/server/cache/redis"));
});

describe("Upstash Redis client", () => {
  it("REDIS01: does not initialize Redis on module import", () => {
    expect(Redis).not.toHaveBeenCalled();
  });

  it("REDIS02: initializes Redis using validated configuration", async () => {
    expect(await getRedis()).toBe(client);

    expect(Redis).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "https://example.upstash.io",
        token: "mock-test-token",
      })
    );
  });

  it("REDIS03: reuses the existing Redis client", async () => {
    const first = await getRedis();
    const second = await getRedis();

    expect(first).toBe(second);
    expect(Redis).toHaveBeenCalledTimes(1);
  });

  it("REDIS04: propagates invalid environment configuration", async () => {
    getEnv.mockImplementationOnce(() => {
      throw new Error("Invalid environment configuration");
    });

    await expect(getRedis()).rejects.toThrow(
      "Invalid environment configuration"
    );

    expect(Redis).not.toHaveBeenCalled();
  });

  it("REDIS05: allows initialization after configuration failure", async () => {
    getEnv.mockImplementationOnce(() => {
      throw new Error("Invalid configuration");
    });

    await expect(getRedis()).rejects.toThrow();

    await expect(getRedis()).resolves.toBe(client);

    expect(Redis).toHaveBeenCalledTimes(1);
  });
});