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
      const error = new TypeError(
        "DATABASE_URL=postgres://secret"
      );
      error.code = "P1001";

      const response = handleError(error);

      expect(logger).toHaveBeenCalledExactlyOnceWith(
        "Unexpected API error",
        {
          errorName: "TypeError",
          errorCode: "P1001",
        }
      );

      expect(response.status).toBe(500);

      expect(await response.json()).toEqual({
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Something went wrong",
        },
      });

      expect(
        JSON.stringify(logger.mock.calls)
      ).not.toContain("postgres://secret");
    } finally {
      logger.mockRestore();
    }
  });

  it("replaces unrecognized error metadata with safe values", () => {
    const logger = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      const error = new Error(
        "password=do-not-log"
      );
      error.name = "password=unrecognized-name";
      error.code = "DATABASE_URL=unrecognized-code";

      handleError(error);

      expect(logger).toHaveBeenCalledExactlyOnceWith(
        "Unexpected API error",
        {
          errorName: "OtherError",
        }
      );

      expect(
        JSON.stringify(logger.mock.calls)
      ).not.toContain("password=");
      expect(
        JSON.stringify(logger.mock.calls)
      ).not.toContain("DATABASE_URL");
    } finally {
      logger.mockRestore();
    }
  });

  it("safely handles non-Error values and throwing metadata getters", () => {
    const logger = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const errorWithThrowingGetters = Object.defineProperties(
      {},
      {
        name: {
          get() {
            throw new Error("sensitive name");
          },
        },
        code: {
          get() {
            throw new Error("sensitive code");
          },
        },
      }
    );

    try {
      for (const error of [
        null,
        "password=do-not-log",
        errorWithThrowingGetters,
      ]) {
        expect(handleError(error).status).toBe(500);
      }

      expect(logger.mock.calls).toEqual(
        Array.from({ length: 3 }, () => [
          "Unexpected API error",
          { errorName: "OtherError" },
        ])
      );

      expect(
        JSON.stringify(logger.mock.calls)
      ).not.toContain("sensitive");
      expect(
        JSON.stringify(logger.mock.calls)
      ).not.toContain("password=");
    } finally {
      logger.mockRestore();
    }
  });

  it("does not log expected application errors", () => {
    const logger = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      handleError(new ApiError(400, "BAD_REQUEST", "Invalid request"));

      const result = z
        .object({ title: z.string().min(1) })
        .safeParse({ title: "" });
      handleError(result.error);

      expect(logger).not.toHaveBeenCalled();
    } finally {
      logger.mockRestore();
    }
  });

  it("rethrows Next.js prerender control-flow errors", () => {
    const logger = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const error = new Error(
      "Route needs to bail out of prerendering"
    );
    error.digest = "NEXT_PRERENDER_INTERRUPTED";

    try {
      expect(() => handleError(error)).toThrow(error);
      expect(logger).not.toHaveBeenCalled();
    } finally {
      logger.mockRestore();
    }
  });
});
