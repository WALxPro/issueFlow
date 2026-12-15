import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  afterAll,
} from "vitest";

import { randomUUID } from "node:crypto";

import prisma from "@/server/db/prisma";

import { getEnv } from "@/server/config/env";

import { verifyPassword } from "@/server/modules/auth/password";

vi.mock("@/server/security/client-identity", () => ({
  getClientIdentity: vi.fn(),
}));

import { getClientIdentity } from "@/server/security/client-identity";

import { POST } from "@/app/api/auth/register/route";

const { APP_URL } = getEnv();

const testEmails = new Set();

function generateEmail() {
  const email = `register-${randomUUID()}@example.com`;

  testEmails.add(email);

  return email;
}

function createRegistrationData(overrides = {}) {
  return {
    name: "Integration Test User",
    email: generateEmail(),
    password: "SecurePassword123",
    ...overrides,
  };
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

  return new Request(`${APP_URL}/api/auth/register`, {
    method: "POST",
    headers,
    body: rawBody ?? JSON.stringify(body),
  });
}

beforeEach(() => {
  getClientIdentity.mockReturnValue(
    `integration:register:${randomUUID()}`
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

describe("Registration API integration", () => {
  it("B07: creates a user in PostgreSQL", async () => {
    const data = createRegistrationData();

    const response = await POST(
      createRequest(data)
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    const savedUser = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    expect(savedUser).not.toBeNull();

    expect(savedUser.name).toBe(data.name);

    expect(savedUser.email).toBe(data.email);

    expect(body.user.id).toBe(savedUser.id);
  });

  it("B07: stores a valid bcrypt password hash", async () => {
    const data = createRegistrationData();

    const response = await POST(
      createRequest(data)
    );

    expect(response.status).toBe(201);

    const savedUser = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    expect(savedUser).not.toBeNull();

    expect(savedUser.passwordHash).not.toBe(
      data.password
    );

    expect(savedUser.passwordHash).toMatch(
      /^\$2[aby]\$12\$/
    );

    expect(
      await verifyPassword(
        data.password,
        savedUser.passwordHash
      )
    ).toBe(true);
  });

  it("B07: returns only safe user information", async () => {
    const data = createRegistrationData();

    const response = await POST(
      createRequest(data)
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    expect(body).toEqual({
      user: {
        id: expect.any(String),
        name: data.name,
        email: data.email,
      },
    });
  });

  it("B07: normalizes name and email before storage", async () => {
    const email = generateEmail();

    const data = createRegistrationData({
      name: "  Integration Test User  ",
      email: `  ${email.toUpperCase()}  `,
    });

    const response = await POST(
      createRequest(data)
    );

    expect(response.status).toBe(201);

    const savedUser = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    expect(savedUser).not.toBeNull();

    expect(savedUser.name).toBe(
      "Integration Test User"
    );

    expect(savedUser.email).toBe(email);
  });

  it("B07: does not create a login session", async () => {
    const data = createRegistrationData();

    const response = await POST(
      createRequest(data)
    );

    expect(response.status).toBe(201);

    const { user } = await response.json();

    const sessionCount = await prisma.session.count({
      where: {
        userId: user.id,
      },
    });

    expect(sessionCount).toBe(0);

    expect(
      response.headers.get("set-cookie")
    ).toBeNull();
  });

  it("B08: prevents duplicate registration", async () => {
    const data = createRegistrationData();

    const firstResponse = await POST(
      createRequest(data)
    );

    expect(firstResponse.status).toBe(201);

    const secondResponse = await POST(
      createRequest(data)
    );

    expect(secondResponse.status).toBe(409);

    expect(await secondResponse.json()).toMatchObject({
      error: {
        code: "EMAIL_ALREADY_EXISTS",
      },
    });

    const userCount = await prisma.user.count({
      where: {
        email: data.email,
      },
    });

    expect(userCount).toBe(1);
  });

  it("B08: prevents duplicate registration with normalized email", async () => {
    const data = createRegistrationData();

    const firstResponse = await POST(
      createRequest(data)
    );

    expect(firstResponse.status).toBe(201);

    const secondResponse = await POST(
      createRequest({
        ...data,
        email: `  ${data.email.toUpperCase()}  `,
      })
    );

    expect(secondResponse.status).toBe(409);

    const userCount = await prisma.user.count({
      where: {
        email: data.email,
      },
    });

    expect(userCount).toBe(1);
  });

  it("B08: prevents concurrent duplicate registration", async () => {
    const data = createRegistrationData();

    const responses = await Promise.all([
      POST(createRequest(data)),
      POST(createRequest(data)),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const userCount = await prisma.user.count({
      where: {
        email: data.email,
      },
    });

    expect(userCount).toBe(1);
  });

  it("rejects invalid registration details without creating a user", async () => {
    const data = createRegistrationData({
      password: "short",
    });

    const response = await POST(
      createRequest(data)
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
      },
    });

    const savedUser = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    expect(savedUser).toBeNull();
  });

  it("rejects malformed JSON", async () => {
    const response = await POST(
      createRequest(null, {
        rawBody: '{"name":',
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "BAD_REQUEST",
      },
    });
  });

  it("B14: rejects an untrusted origin without creating a user", async () => {
    const data = createRegistrationData();

    const response = await POST(
      createRequest(data, {
        origin: "https://untrusted.example.com",
      })
    );

    expect(response.status).toBe(403);

    const savedUser = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    expect(savedUser).toBeNull();
  });

  it("B14: rejects a missing origin", async () => {
    const data = createRegistrationData();

    const response = await POST(
      createRequest(data, {
        origin: null,
      })
    );

    expect(response.status).toBe(403);

    const savedUser = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    expect(savedUser).toBeNull();
  });

  it("B13: enforces registration rate limiting using Redis", async () => {
    for (let index = 0; index < 5; index++) {
      const response = await POST(
        createRequest(
          createRegistrationData({
            password: "short",
          })
        )
      );

      expect(response.status).toBe(400);
    }

    const data = createRegistrationData();

    const response = await POST(
      createRequest(data)
    );

    expect(response.status).toBe(429);

    expect(await response.json()).toMatchObject({
      error: {
        code: "RATE_LIMITED",
      },
    });

    const savedUser = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    expect(savedUser).toBeNull();
  });
});