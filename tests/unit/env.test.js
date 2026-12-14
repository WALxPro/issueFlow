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
} from "@/server/http/env";

const validEnv = {
  DATABASE_URL:
    "postgresql://postgres:testpass@localhost:5432/issueflow_test",
  APP_URL: "http://localhost:3100",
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
      APP_URL: "http://localhost:3100/",
    });

    expect(result.APP_URL).toBe(
      "http://localhost:3100"
    );
  });

  it("ENV10: reads runtime environment variables", () => {
    vi.stubEnv("DATABASE_URL", validEnv.DATABASE_URL);
    vi.stubEnv("APP_URL", validEnv.APP_URL);

    expect(getEnv()).toEqual(validEnv);
  });
});