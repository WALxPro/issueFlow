import { describe, it, expect, vi } from "vitest";
import { z } from "zod";

import {
  ApiError,
  handleError,
} from "@/server/http/errors";

describe("Centralized API error handling", () => {
  it.each([
    [400, "BAD_REQUEST"],
    [401, "UNAUTHORIZED"],
    [403, "FORBIDDEN"],
    [404, "NOT_FOUND"],
    [409, "CONFLICT"],
    [429, "RATE_LIMITED"],
  ])(
    "returns status %i for %s",
    async (status, code) => {
      const error = new ApiError(
        status,
        code,
        "Request failed"
      );

      const response = handleError(error);

      expect(response.status).toBe(status);

      expect(await response.json()).toEqual({
        error: {
          code,
          message: "Request failed",
        },
      });
    }
  );

  it("returns 400 for Zod validation errors", async () => {
    const schema = z.object({
      title: z.string().min(1),
    });

    const result = schema.safeParse({
      title: "",
    });

    const response = handleError(result.error);

    expect(response.status).toBe(400);

    const body = await response.json();

    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toBe("Invalid input");

    expect(body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "title",
        }),
      ])
    );
  });

  it("returns a safe response for unexpected errors", async () => {
    const logger = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      const error = new Error(
        "Sensitive database information"
      );

      const response = handleError(error);

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Something went wrong",
        },
      });
    } finally {
      logger.mockRestore();
    }
  });

  it("rethrows Next.js prerender control-flow errors", () => {
    const error = new Error(
      "Route needs to bail out of prerendering"
    );
    error.digest = "NEXT_PRERENDER_INTERRUPTED";

    expect(() => handleError(error)).toThrow(error);
  });
});
