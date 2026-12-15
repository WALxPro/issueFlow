import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

const { requireUser } = vi.hoisted(() => ({
  requireUser: vi.fn(),
}));

vi.mock("@/server/modules/auth/session", () => ({
  requireUser,
}));

import { ApiError } from "@/server/http/errors";

import {
  currentUserController,
} from "@/server/modules/auth/auth.controller";

const safeUser = {
  id: "user-123",
  name: "Ali Khan",
  email: "ali@example.com",
};

beforeEach(() => {
  vi.resetAllMocks();

  requireUser.mockResolvedValue(safeUser);

  vi.spyOn(console, "error").mockImplementation(
    () => {}
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Current user controller", () => {
  it("returns the authenticated user", async () => {
    const response = await currentUserController();

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      user: safeUser,
    });

    expect(requireUser).toHaveBeenCalledOnce();
  });

  it("does not expose sensitive information", async () => {
    const response = await currentUserController();

    const body = await response.json();

    expect(body.user).toEqual(safeUser);

    expect(body.user).not.toHaveProperty("password");

    expect(body.user).not.toHaveProperty("passwordHash");

    expect(body.user).not.toHaveProperty("tokenHash");
  });

  it("prevents caching of authenticated user data", async () => {
    const response = await currentUserController();

    expect(
      response.headers.get("cache-control")
    ).toBe("no-store");
  });

  it("B06: returns 401 for unauthenticated requests", async () => {
    requireUser.mockRejectedValueOnce(
      new ApiError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      )
    );

    const response = await currentUserController();

    expect(response.status).toBe(401);

    expect(await response.json()).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });
  });

  it("prevents caching of unauthorized responses", async () => {
    requireUser.mockRejectedValueOnce(
      new ApiError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      )
    );

    const response = await currentUserController();

    expect(
      response.headers.get("cache-control")
    ).toBe("no-store");
  });

  it("returns a generic 500 for unexpected errors", async () => {
    requireUser.mockRejectedValueOnce(
      new Error("Internal database details")
    );

    const response = await currentUserController();

    expect(response.status).toBe(500);

    expect(await response.json()).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong",
      },
    });
  });
});