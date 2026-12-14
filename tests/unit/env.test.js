import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from "vitest";

import {
  validateEnv,
  getEnv,
} from "@/server/config/env";

const validEnv = {
  DATABASE_URL:
    "postgresql://postgres:testpass@localhost:5432/issueflow",

  APP_URL: "http://localhost:3000",

  UPSTASH_REDIS_REST_URL:
    "https://example.upstash.io",

  UPSTASH_REDIS_REST_TOKEN:
    "mock-test-token",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Environment validation", () => {
  it("ENV01: accepts valid configuration", () => {
    expect(validateEnv(validEnv)).toEqual(validEnv);
  });

  it("ENV02: rejects missing DATABASE_URL", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        DATABASE_URL: undefined,
      })
    ).toThrow(/DATABASE_URL/);
  });

  it("ENV03: rejects placeholder password", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        DATABASE_URL:
          "postgresql://postgres:YOUR_PASSWORD@localhost:5432/issueflow",
      })
    ).toThrow(/DATABASE_URL/);
  });

  it("ENV04: rejects malformed database URL", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        DATABASE_URL: "invalid-url",
      })
    ).toThrow(/DATABASE_URL/);
  });

  it("ENV05: rejects unsupported database protocol", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        DATABASE_URL: "https://example.com",
      })
    ).toThrow(/DATABASE_URL/);
  });

  it("ENV06: rejects missing APP_URL", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        APP_URL: undefined,
      })
    ).toThrow(/APP_URL/);
  });

  it("ENV07: rejects malformed APP_URL", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        APP_URL: "invalid-url",
      })
    ).toThrow(/APP_URL/);
  });

  it("ENV08: rejects unsupported application protocol", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        APP_URL: "ftp://localhost",
      })
    ).toThrow(/APP_URL/);
  });

  it("ENV09: normalizes application origin", () => {
    const result = validateEnv({
      ...validEnv,
      APP_URL: "http://localhost:3000/",
    });

    expect(result.APP_URL).toBe(
      "http://localhost:3000"
    );
  });

  it("ENV10: reads runtime environment variables", () => {
    for (const [key, value] of Object.entries(validEnv)) {
      vi.stubEnv(key, value);
    }

    expect(getEnv()).toEqual(validEnv);
  });

  it("ENV11: accepts a valid Upstash REST URL", () => {
    expect(
      validateEnv(validEnv).UPSTASH_REDIS_REST_URL
    ).toBe(validEnv.UPSTASH_REDIS_REST_URL);
  });

  it.each([
    undefined,
    "",
    "invalid-url",
    "http://example.upstash.io",
    "redis://localhost:6379",
  ])("ENV12: rejects invalid Upstash URL %s", (value) => {
    expect(() =>
      validateEnv({
        ...validEnv,
        UPSTASH_REDIS_REST_URL: value,
      })
    ).toThrow(/UPSTASH_REDIS_REST_URL/);
  });

  it("ENV13: accepts a valid Upstash token", () => {
    expect(
      validateEnv(validEnv).UPSTASH_REDIS_REST_TOKEN
    ).toBe(validEnv.UPSTASH_REDIS_REST_TOKEN);
  });

  it.each([
    undefined,
    "",
    "   ",
    "YOUR_REST_TOKEN",
  ])("ENV14: rejects invalid Upstash token %s", (value) => {
    expect(() =>
      validateEnv({
        ...validEnv,
        UPSTASH_REDIS_REST_TOKEN: value,
      })
    ).toThrow(/UPSTASH_REDIS_REST_TOKEN/);
  });
});