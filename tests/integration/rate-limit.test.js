import {
  describe,
  it,
  expect,
  beforeAll,
} from "vitest";

import { randomUUID } from "node:crypto";

import { getRedis } from "@/server/cache/redis";
import { enforceRateLimit } from "@/server/security/rate-limit";

const testNamespace =
  `integration:rate-limit:${randomUUID()}`;

let redis;

function createPolicy(overrides = {}) {
  return {
    key: randomUUID(),
    namespace: testNamespace,
    points: 5,
    duration: 300,
    ...overrides,
  };
}

async function exhaustLimit(policy) {
  for (let i = 0; i < policy.points; i++) {
    await enforceRateLimit(policy);
  }
}

beforeAll(async () => {
  redis = await getRedis();
});

describe("B13: Upstash rate limiting integration", () => {
  it("connects to the Upstash Redis database", async () => {
    expect(await redis.ping()).toBe("PONG");
  });

  it("allows requests within the configured limit", async () => {
    const policy = createPolicy();

    for (let i = 0; i < policy.points; i++) {
      await expect(
        enforceRateLimit(policy)
      ).resolves.toBeUndefined();
    }
  });

  it("rejects requests exceeding the limit", async () => {
    const policy = createPolicy();

    await exhaustLimit(policy);

    await expect(
      enforceRateLimit(policy)
    ).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
    });
  });

  it("maintains independent counters for different users", async () => {
    const firstPolicy = createPolicy();
    const secondPolicy = createPolicy();

    await exhaustLimit(firstPolicy);

    await expect(
      enforceRateLimit(secondPolicy)
    ).resolves.toBeUndefined();
  });

  it("maintains independent counters for different APIs", async () => {
    const firstPolicy = createPolicy();

    const secondPolicy = createPolicy({
      key: firstPolicy.key,
      namespace: `${testNamespace}:another-api`,
    });

    await exhaustLimit(firstPolicy);

    await expect(
      enforceRateLimit(secondPolicy)
    ).resolves.toBeUndefined();
  });

  it("enforces limits during concurrent requests", async () => {
    const policy = createPolicy();

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () =>
        enforceRateLimit(policy)
      )
    );

    const allowed = results.filter(
      (result) => result.status === "fulfilled"
    );

    const rejected = results.filter(
      (result) => result.status === "rejected"
    );

    expect(allowed).toHaveLength(5);
    expect(rejected).toHaveLength(5);

    for (const result of rejected) {
      expect(result.reason).toMatchObject({
        status: 429,
        code: "RATE_LIMITED",
      });
    }
  });

  it("allows requests after the window resets", async () => {
    const policy = createPolicy({
      points: 1,
      duration: 3,
    });

    await enforceRateLimit(policy);

    await new Promise((resolve) =>
      setTimeout(resolve, 3200)
    );

    await expect(
      enforceRateLimit(policy)
    ).resolves.toBeUndefined();
  }, 15000);
});