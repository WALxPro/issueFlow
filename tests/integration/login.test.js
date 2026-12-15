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
  createHash,
} from "node:crypto";

import prisma from "@/server/db/prisma";

import { getEnv } from "@/server/config/env";

import { hashPassword } from "@/server/modules/auth/password";

const { cookieStore } = vi.hoisted(() => ({
  cookieStore: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => cookieStore),
}));

vi.mock("@/server/security/client-identity", () => ({
  getClientIdentity: vi.fn(),
}));

import { getClientIdentity } from "@/server/security/client-identity";

import { POST } from "@/app/api/auth/login/route";

const { APP_URL } = getEnv();

const TEST_PASSWORD = "SecurePassword123";

const testEmails = new Set();

function generateEmail() {
  const email =
    `login-${randomUUID()}@example.com`;

  testEmails.add(email);

  return email;
}

async function createTestUser() {
  const email = generateEmail();

  const passwordHash = await hashPassword(
    TEST_PASSWORD
  );

  return prisma.user.create({
    data: {
      name: "Login Test User",
      email,
      passwordHash,
    },
  });
}

function createRequest(
  body,
  { origin = APP_URL, rawBody } = {}
) {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  return new Request(
    `${APP_URL}/api/auth/login`,
    {
      method: "POST",
      headers,
      body: rawBody ?? JSON.stringify(body),
    }
  );
}

function getCredentials(user) {
  return {
    email: user.email,
    password: TEST_PASSWORD,
  };
}

beforeEach(() => {
  cookieStore.get.mockReset();
  cookieStore.set.mockReset();

  getClientIdentity.mockReturnValue(
    `integration:login:${randomUUID()}`
  );
});

afterEach(async () => {
  if (testEmails.size > 0) {
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [...testEmails],
        },
      },
    });

    testEmails.clear();
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Login API integration", () => {
  it("B09: successfully authenticates a registered user", async () => {
    const user = await createTestUser();

    const response = await POST(
      createRequest(getCredentials(user))
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toEqual({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });

    expect(
      response.headers.get("cache-control")
    ).toBe("no-store");
  });

  it("B09: creates a database session", async () => {
    const user = await createTestUser();

    const response = await POST(
      createRequest(getCredentials(user))
    );

    expect(response.status).toBe(200);

    const sessions = await prisma.session.findMany({
      where: {
        userId: user.id,
      },
    });

    expect(sessions).toHaveLength(1);

    expect(sessions[0].userId).toBe(user.id);
  });

  it("B09: stores the hashed session token instead of the raw token", async () => {
    const user = await createTestUser();

    const response = await POST(
      createRequest(getCredentials(user))
    );

    expect(response.status).toBe(200);

    expect(cookieStore.set).toHaveBeenCalledOnce();

    const [, rawToken] =
      cookieStore.set.mock.calls[0];

    expect(rawToken).toMatch(
      /^[a-f0-9]{64}$/
    );

    const expectedHash = createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const session = await prisma.session.findUnique({
      where: {
        tokenHash: expectedHash,
      },
    });

    expect(session).not.toBeNull();

    expect(session.userId).toBe(user.id);

    expect(session.tokenHash).not.toBe(rawToken);
  });

  it("B09: configures secure session cookie attributes", async () => {
    const user = await createTestUser();

    const response = await POST(
      createRequest(getCredentials(user))
    );

    expect(response.status).toBe(200);

    expect(cookieStore.set).toHaveBeenCalledWith(
      "issueflow_session",
      expect.stringMatching(/^[a-f0-9]{64}$/),
      expect.objectContaining({
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        expires: expect.any(Date),
      })
    );
  });

  it("B09: creates a session that expires after seven days", async () => {
    const user = await createTestUser();

    const beforeLogin = Date.now();

    const response = await POST(
      createRequest(getCredentials(user))
    );

    const afterLogin = Date.now();

    expect(response.status).toBe(200);

    const session = await prisma.session.findFirst({
      where: {
        userId: user.id,
      },
    });

    expect(session).not.toBeNull();

    const duration = 7 * 24 * 60 * 60 * 1000;

    expect(
      session.expiresAt.getTime()
    ).toBeGreaterThanOrEqual(
      beforeLogin + duration
    );

    expect(
      session.expiresAt.getTime()
    ).toBeLessThanOrEqual(
      afterLogin + duration
    );

    const [, , cookieOptions] =
      cookieStore.set.mock.calls[0];

    expect(cookieOptions.expires).toEqual(
      session.expiresAt
    );
  });

  it("B09: normalizes the email before authentication", async () => {
    const user = await createTestUser();

    const response = await POST(
      createRequest({
        email: `  ${user.email.toUpperCase()}  `,
        password: TEST_PASSWORD,
      })
    );

    expect(response.status).toBe(200);

    const body = await response.json();

    expect(body.user.email).toBe(user.email);
  });

  it("B10: rejects incorrect passwords without creating a session", async () => {
    const user = await createTestUser();

    const response = await POST(
      createRequest({
        email: user.email,
        password: "IncorrectPassword123",
      })
    );

    expect(response.status).toBe(401);

    expect(await response.json()).toEqual({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      },
    });

    const sessionCount = await prisma.session.count({
      where: {
        userId: user.id,
      },
    });

    expect(sessionCount).toBe(0);

    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it("B10: rejects unknown emails with the same generic error", async () => {
    const response = await POST(
      createRequest({
        email: generateEmail(),
        password: TEST_PASSWORD,
      })
    );

    expect(response.status).toBe(401);

    expect(await response.json()).toEqual({
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password",
      },
    });

    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it.each([
    { email: "invalid-email" },
    { password: "" },
    { password: "a".repeat(73) },
    { role: "ADMIN" },
  ])("rejects invalid login input: %j", async (invalidData) => {
    const response = await POST(
      createRequest({
        email: generateEmail(),
        password: TEST_PASSWORD,
        ...invalidData,
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
      },
    });

    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const response = await POST(
      createRequest(null, {
        rawBody: '{"email":',
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "BAD_REQUEST",
      },
    });

    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it.each([
    "https://untrusted.example.com",
    null,
  ])("B14: rejects untrusted or missing origin: %s", async (origin) => {
    const user = await createTestUser();

    const response = await POST(
      createRequest(
        getCredentials(user),
        { origin }
      )
    );

    expect(response.status).toBe(403);

    const sessionCount = await prisma.session.count({
      where: {
        userId: user.id,
      },
    });

    expect(sessionCount).toBe(0);

    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it("B13: enforces account rate limiting across different clients", async () => {
    const user = await createTestUser();

    for (let index = 0; index < 5; index++) {
      getClientIdentity.mockReturnValue(
        `integration:login:${randomUUID()}`
      );

      const response = await POST(
        createRequest({
          email: user.email,
          password: "IncorrectPassword123",
        })
      );

      expect(response.status).toBe(401);
    }

    getClientIdentity.mockReturnValue(
      `integration:login:${randomUUID()}`
    );

    const response = await POST(
      createRequest(getCredentials(user))
    );

    expect(response.status).toBe(429);

    expect(await response.json()).toMatchObject({
      error: {
        code: "RATE_LIMITED",
      },
    });

    const sessionCount = await prisma.session.count({
      where: {
        userId: user.id,
      },
    });

    expect(sessionCount).toBe(0);

    expect(cookieStore.set).not.toHaveBeenCalled();
  }, 30000);

  it("B13: enforces client rate limiting", async () => {
    for (let index = 0; index < 20; index++) {
      const response = await POST(
        createRequest({
          email: generateEmail(),
          password: "",
        })
      );

      expect(response.status).toBe(400);
    }

    const user = await createTestUser();

    const response = await POST(
      createRequest(getCredentials(user))
    );

    expect(response.status).toBe(429);

    expect(await response.json()).toMatchObject({
      error: {
        code: "RATE_LIMITED",
      },
    });

    const sessionCount = await prisma.session.count({
      where: {
        userId: user.id,
      },
    });

    expect(sessionCount).toBe(0);

    expect(cookieStore.set).not.toHaveBeenCalled();
  }, 30000);
});