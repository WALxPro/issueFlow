import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  afterAll,
} from "vitest";

import {
  randomUUID,
  randomBytes,
  createHash,
} from "node:crypto";

import prisma from "@/server/db/prisma";

import { getEnv } from "@/server/config/env";

const { cookieStore } = vi.hoisted(() => ({
  cookieStore: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => cookieStore),
}));

import { POST } from "@/app/api/auth/logout/route";

import { GET } from "@/app/api/auth/current-user/route";

const { APP_URL } = getEnv();

const testUserIds = new Set();

// ========================================
// TEST HELPERS
// ========================================

async function createTestUser() {
  const user = await prisma.user.create({
    data: {
      name: "Logout Test User",
      email: `logout-${randomUUID()}@example.com`,
      passwordHash: "unused-test-password-hash",
    },
  });

  testUserIds.add(user.id);

  return user;
}

async function createTestSession(
  userId,
  {
    expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ),
  } = {}
) {
  const token = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const session = await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return {
    token,
    session,
  };
}

function setSessionCookie(token) {
  cookieStore.get.mockImplementation((name) => {
    if (name === "issueflow_session") {
      return {
        name,
        value: token,
      };
    }

    return undefined;
  });
}

function createRequest({
  origin = APP_URL,
} = {}) {
  const headers = new Headers();

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  return new Request(
    `${APP_URL}/api/auth/logout`,
    {
      method: "POST",
      headers,
    }
  );
}

async function findSession(id) {
  return prisma.session.findUnique({
    where: {
      id,
    },
  });
}

let user;
let currentSession;

beforeEach(async () => {
  cookieStore.get.mockReset();
  cookieStore.set.mockReset();

  user = await createTestUser();

  currentSession = await createTestSession(
    user.id
  );

  setSessionCookie(currentSession.token);
});

afterEach(async () => {
  if (testUserIds.size > 0) {
    await prisma.user.deleteMany({
      where: {
        id: {
          in: [...testUserIds],
        },
      },
    });

    testUserIds.clear();
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

// ========================================
// LOGOUT INTEGRATION TESTS
// ========================================

describe("Logout API integration", () => {
  it("B11: successfully logs out an authenticated user", async () => {
    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(await response.text()).toBe("");
  });

  it("B11: deletes the current database session", async () => {
    const existingSession = await findSession(
      currentSession.session.id
    );

    expect(existingSession).not.toBeNull();

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    const deletedSession = await findSession(
      currentSession.session.id
    );

    expect(deletedSession).toBeNull();
  });

  it("B11: clears the authentication cookie", async () => {
    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(cookieStore.set)
      .toHaveBeenCalledExactlyOnceWith(
        "issueflow_session",
        "",
        expect.objectContaining({
          httpOnly: true,
          sameSite: "lax",
          secure:
            process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 0,
        })
      );
  });

  it("B11: rejects reuse of a logged-out session token", async () => {
    const beforeLogout = await GET(
      new Request(
        `${APP_URL}/api/auth/current-user`
      )
    );

    expect(beforeLogout.status).toBe(200);

    const logoutResponse = await POST(
      createRequest()
    );

    expect(logoutResponse.status).toBe(204);

    // Deliberately reuse the old session token.

    setSessionCookie(currentSession.token);

    const response = await GET(
      new Request(
        `${APP_URL}/api/auth/current-user`
      )
    );

    expect(response.status).toBe(401);

    expect(await response.json()).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    });
  });

  it("allows repeated logout requests", async () => {
    const firstResponse = await POST(
      createRequest()
    );

    expect(firstResponse.status).toBe(204);

    const secondResponse = await POST(
      createRequest()
    );

    expect(secondResponse.status).toBe(204);

    expect(
      await findSession(
        currentSession.session.id
      )
    ).toBeNull();
  });

  it("allows logout without a session cookie", async () => {
    cookieStore.get.mockReset();

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(cookieStore.set).toHaveBeenCalledWith(
      "issueflow_session",
      "",
      expect.objectContaining({
        maxAge: 0,
      })
    );

    expect(
      await findSession(
        currentSession.session.id
      )
    ).not.toBeNull();
  });

  it("allows logout with a malformed session token", async () => {
    setSessionCookie("invalid-session-token");

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(
      await findSession(
        currentSession.session.id
      )
    ).not.toBeNull();

    expect(cookieStore.set).toHaveBeenCalledWith(
      "issueflow_session",
      "",
      expect.objectContaining({
        maxAge: 0,
      })
    );
  });

  it("allows logout with an unknown session token", async () => {
    const unknownToken =
      randomBytes(32).toString("hex");

    setSessionCookie(unknownToken);

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(
      await findSession(
        currentSession.session.id
      )
    ).not.toBeNull();
  });

  it("does not delete other sessions belonging to the same user", async () => {
    const anotherSession =
      await createTestSession(user.id);

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(
      await findSession(
        currentSession.session.id
      )
    ).toBeNull();

    expect(
      await findSession(
        anotherSession.session.id
      )
    ).not.toBeNull();
  });

  it("does not delete another user's session", async () => {
    const anotherUser = await createTestUser();

    const anotherSession =
      await createTestSession(
        anotherUser.id
      );

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(
      await findSession(
        anotherSession.session.id
      )
    ).not.toBeNull();

    expect(
      await findSession(
        currentSession.session.id
      )
    ).toBeNull();
  });

  it.each([
    "https://untrusted.example.com",
    null,
  ])("B14: rejects untrusted or missing origin: %s", async (origin) => {
    const response = await POST(
      createRequest({ origin })
    );

    expect(response.status).toBe(403);

    expect(
      await findSession(
        currentSession.session.id
      )
    ).not.toBeNull();

    expect(cookieStore.set)
      .not.toHaveBeenCalled();
  });

  it("allows logout of an expired session", async () => {
    const expiredSession =
      await createTestSession(user.id, {
        expiresAt: new Date(
          Date.now() - 60 * 1000
        ),
      });

    setSessionCookie(expiredSession.token);

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(
      await findSession(
        expiredSession.session.id
      )
    ).toBeNull();

    expect(cookieStore.set).toHaveBeenCalledWith(
      "issueflow_session",
      "",
      expect.objectContaining({
        maxAge: 0,
      })
    );
  });

  it("prevents caching of logout responses", async () => {
    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(204);

    expect(
      response.headers.get("cache-control")
    ).toBe("no-store");
  });
});