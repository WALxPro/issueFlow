import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import { getClientIdentity } from "@/server/security/client-identity";

function createRequest(headers = {}) {
  return new Request("http://localhost:3000", {
    headers,
  });
}

beforeEach(() => {
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("NODE_ENV", "development");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Client identity", () => {
  it("returns a shared fallback in local development", () => {
    expect(
      getClientIdentity(createRequest())
    ).toBe("unknown-client");
  });

  it("ignores untrusted forwarded IP headers", () => {
    const request = createRequest({
      "x-forwarded-for": "192.0.2.10",
      "x-real-ip": "192.0.2.20",
      "x-vercel-forwarded-for": "192.0.2.30",
    });

    expect(getClientIdentity(request)).toBe(
      "unknown-client"
    );
  });

  it("accepts a valid Vercel IPv4 address", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NODE_ENV", "production");

    const request = createRequest({
      "x-vercel-forwarded-for": "192.0.2.10",
    });

    expect(getClientIdentity(request)).toBe(
      "192.0.2.10"
    );
  });

  it("accepts a valid Vercel IPv6 address", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NODE_ENV", "production");

    const request = createRequest({
      "x-vercel-forwarded-for": "2001:db8::1",
    });

    expect(getClientIdentity(request)).toBe(
      "2001:db8::1"
    );
  });

  it.each([
    "",
    "invalid-ip",
    "999.999.999.999",
    "192.0.2.10, 192.0.2.20",
  ])("rejects invalid IP value: %s", (ip) => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NODE_ENV", "production");

    const request = createRequest({
      "x-vercel-forwarded-for": ip,
    });

    expect(getClientIdentity(request)).toBe(
      "unknown-client"
    );
  });

  it("uses the fallback when the trusted header is missing", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NODE_ENV", "production");

    expect(
      getClientIdentity(createRequest())
    ).toBe("unknown-client");
  });

  it("does not trust Vercel headers during local development", () => {
    vi.stubEnv("VERCEL", "1");

    const request = createRequest({
      "x-vercel-forwarded-for": "192.0.2.10",
    });

    expect(getClientIdentity(request)).toBe(
      "unknown-client"
    );
  });
});