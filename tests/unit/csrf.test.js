import { describe, it, expect, vi } from "vitest";

vi.mock("@/server/config/env", () => ({
  getEnv: () => ({
    APP_URL: "http://localhost:3000",
  }),
}));

import { assertTrustedOrigin } from "@/server/security/csrf";
import { ApiError } from "@/server/http/errors";

const TRUSTED_ORIGIN = "http://localhost:3000";

function createRequest(method, origin) {
  return new Request(`${TRUSTED_ORIGIN}/api/issues`, {
    method,
    headers:
      origin === undefined
        ? {}
        : { Origin: origin },
  });
}

describe("B14: CSRF protection", () => {
  it.each(["POST", "PUT", "PATCH", "DELETE"])(
    "allows trusted origin for %s requests",
    (method) => {
      const request = createRequest(
        method,
        TRUSTED_ORIGIN
      );

      expect(() =>
        assertTrustedOrigin(request)
      ).not.toThrow();
    }
  );

  it.each([
    ["external website", "https://example.com"],
    ["different port", "http://localhost:4000"],
    ["different protocol", "https://localhost:3000"],
    ["missing origin", undefined],
    ["null origin", "null"],
    ["malformed origin", "invalid-origin"],
    ["deceptive hostname", "http://localhost.example.com:3000"],
  ])("rejects %s", (_, origin) => {
    const request = createRequest("POST", origin);

    expect(() =>
      assertTrustedOrigin(request)
    ).toThrow(ApiError);

    expect(() =>
      assertTrustedOrigin(request)
    ).toThrow(
      expect.objectContaining({
        status: 403,
        code: "FORBIDDEN",
      })
    );
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])(
    "rejects untrusted origin for %s requests",
    (method) => {
      const request = createRequest(
        method,
        "https://example.com"
      );

      expect(() =>
        assertTrustedOrigin(request)
      ).toThrow(ApiError);
    }
  );

  it.each(["GET", "HEAD", "OPTIONS"])(
    "allows safe HTTP method %s without Origin",
    (method) => {
      const request = createRequest(method);

      expect(() =>
        assertTrustedOrigin(request)
      ).not.toThrow();
    }
  );
});