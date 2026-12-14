import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import { createHash } from "node:crypto";

vi.mock("@/server/db/prisma", () => ({
  default: {
    session: {
      create: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

import prisma from "@/server/db/prisma";
import { cookies } from "next/headers";

import {
  createSession,
  getCurrentUser,
  requireUser,
  destroySession,
} from "@/server/modules/auth/session";

const USER = {
  id: "user-1",
  name: "Test User",
  email: "user@example.com",
};

const TOKEN = "a".repeat(64);

const TOKEN_HASH = createHash("sha256")
  .update(TOKEN)
  .digest("hex");

const cookieStore = {
  get: vi.fn(),
  set: vi.fn(),
};

beforeEach(() => {
  vi.resetAllMocks();

  cookies.mockResolvedValue(cookieStore);
  cookieStore.get.mockReturnValue({ value: TOKEN });

  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  vi.stubEnv("NODE_ENV", "test");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("B09: Session creation", () => {
  it("stores a hashed token and sets a secure cookie", async () => {
    await createSession(USER.id);

    const [name, token, options] =
      cookieStore.set.mock.calls[0];

    expect(name).toBe("issueflow_session");
    expect(token).toMatch(/^[a-f0-9]{64}$/);

    const hash = createHash("sha256")
      .update(token)
      .digest("hex");

    const expiresAt = new Date(
      "2026-01-08T00:00:00Z"
    );

    expect(prisma.session.create).toHaveBeenCalledWith({
      data: {
        userId: USER.id,
        tokenHash: hash,
        expiresAt,
      },
    });

    expect(hash).not.toBe(token);

    expect(options).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });
  });

  it("generates a different token for every session", async () => {
    await createSession(USER.id);
    await createSession(USER.id);

    const firstToken =
      cookieStore.set.mock.calls[0][1];

    const secondToken =
      cookieStore.set.mock.calls[1][1];

    expect(firstToken).not.toBe(secondToken);
  });

  it("enables the secure cookie flag in production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await createSession(USER.id);

    expect(cookieStore.set).toHaveBeenCalledWith(
      "issueflow_session",
      expect.any(String),
      expect.objectContaining({
        secure: true,
      })
    );
  });

  it("does not set a cookie if database creation fails", async () => {
    prisma.session.create.mockRejectedValue(
      new Error("Database unavailable")
    );

    await expect(
      createSession(USER.id)
    ).rejects.toThrow("Database unavailable");

    expect(cookieStore.set).not.toHaveBeenCalled();
  });
});

describe("B06/B12: Session verification", () => {
  it("returns the user for a valid session", async () => {
    prisma.session.findUnique.mockResolvedValue({
      expiresAt: new Date("2026-01-08T00:00:00Z"),
      user: USER,
    });

    await expect(getCurrentUser()).resolves.toEqual(USER);

    expect(prisma.session.findUnique).toHaveBeenCalledWith({
      where: {
        tokenHash: TOKEN_HASH,
      },
      select: {
        expiresAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  });

  it("returns null when no cookie exists", async () => {
    cookieStore.get.mockReturnValue(undefined);

    await expect(getCurrentUser()).resolves.toBeNull();

    expect(prisma.session.findUnique)
      .not.toHaveBeenCalled();
  });

  it("rejects malformed session tokens", async () => {
    cookieStore.get.mockReturnValue({
      value: "invalid-token",
    });

    await expect(getCurrentUser()).resolves.toBeNull();

    expect(prisma.session.findUnique)
      .not.toHaveBeenCalled();
  });

  it("returns null when the session does not exist", async () => {
    prisma.session.findUnique.mockResolvedValue(null);

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it.each([
    "2025-12-31T00:00:00Z",
    "2026-01-01T00:00:00Z",
  ])("rejects an expired session: %s", async (expiry) => {
    prisma.session.findUnique.mockResolvedValue({
      expiresAt: new Date(expiry),
      user: USER,
    });

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it("returns the authenticated user from requireUser", async () => {
    prisma.session.findUnique.mockResolvedValue({
      expiresAt: new Date("2026-01-08T00:00:00Z"),
      user: USER,
    });

    await expect(requireUser()).resolves.toEqual(USER);
  });

  it("throws 401 when authentication is required", async () => {
    cookieStore.get.mockReturnValue(undefined);

    await expect(requireUser()).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHORIZED",
    });
  });
});

describe("B11: Session destruction", () => {
  it("deletes the database session and clears the cookie", async () => {
    await destroySession();

    expect(prisma.session.deleteMany).toHaveBeenCalledWith({
      where: {
        tokenHash: TOKEN_HASH,
      },
    });

    expect(cookieStore.set).toHaveBeenCalledWith(
      "issueflow_session",
      "",
      expect.objectContaining({
        maxAge: 0,
        path: "/",
        httpOnly: true,
      })
    );
  });

  it("handles logout without an existing session", async () => {
    cookieStore.get.mockReturnValue(undefined);

    await destroySession();

    expect(prisma.session.deleteMany)
      .not.toHaveBeenCalled();

    expect(cookieStore.set).toHaveBeenCalledWith(
      "issueflow_session",
      "",
      expect.objectContaining({
        maxAge: 0,
      })
    );
  });

  it("does not query the database for malformed tokens", async () => {
    cookieStore.get.mockReturnValue({
      value: "invalid-token",
    });

    await destroySession();

    expect(prisma.session.deleteMany)
      .not.toHaveBeenCalled();
  });
});