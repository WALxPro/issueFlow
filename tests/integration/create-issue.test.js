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

import { POST } from "@/app/api/issues/route";

const { APP_URL } = getEnv();

const testUserIds = new Set();

const validIssueData = {
  title: "Login button not working",
  description: "Button becomes unresponsive.",
  priority: "HIGH",
};

// ========================================
// TEST HELPERS
// ========================================

async function createTestUser() {
  const user = await prisma.user.create({
    data: {
      name: "Issue Test User",
      email: `issue-${randomUUID()}@example.com`,
      passwordHash: "unused-test-password-hash",
    },
  });

  testUserIds.add(user.id);

  return user;
}

async function authenticateTestUser(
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

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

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
  body = validIssueData,
  origin = APP_URL,
  rawBody,
} = {}) {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  return new Request(`${APP_URL}/api/issues`, {
    method: "POST",
    headers,
    body: rawBody ?? JSON.stringify(body),
  });
}

async function countUserIssues(userId) {
  return prisma.issue.count({
    where: {
      userId,
    },
  });
}

let user;

beforeEach(async () => {
  cookieStore.get.mockReset();
  cookieStore.set.mockReset();

  user = await createTestUser();

  await authenticateTestUser(user.id);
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
// CREATE ISSUE INTEGRATION TESTS
// ========================================

describe("Create issue API integration", () => {
  it("B01: successfully creates an issue", async () => {
    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    expect(body.issue).toMatchObject({
      title: validIssueData.title,
      description: validIssueData.description,
      priority: "HIGH",
      status: "OPEN",
    });

    expect(body.issue.id).toEqual(
      expect.any(String)
    );

    const storedIssue = await prisma.issue.findUnique({
      where: {
        id: body.issue.id,
      },
    });

    expect(storedIssue).not.toBeNull();

    expect(storedIssue).toMatchObject({
      userId: user.id,
      title: validIssueData.title,
      description: validIssueData.description,
      priority: "HIGH",
      status: "OPEN",
    });

    expect(await countUserIssues(user.id)).toBe(1);
  });

  it("B01: assigns OPEN as the default status", async () => {
    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    const storedIssue = await prisma.issue.findUnique({
      where: {
        id: body.issue.id,
      },
    });

    expect(storedIssue.status).toBe("OPEN");
  });

  it("B01: assigns MEDIUM as the default priority", async () => {
    const response = await POST(
      createRequest({
        body: {
          title: "Dashboard bug",
        },
      })
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    expect(body.issue.priority).toBe("MEDIUM");

    const storedIssue = await prisma.issue.findUnique({
      where: {
        id: body.issue.id,
      },
    });

    expect(storedIssue.priority).toBe("MEDIUM");
  });

  it("B01: stores null when description is omitted", async () => {
    const response = await POST(
      createRequest({
        body: {
          title: "Dashboard bug",
        },
      })
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    const storedIssue = await prisma.issue.findUnique({
      where: {
        id: body.issue.id,
      },
    });

    expect(storedIssue.description).toBeNull();
  });

  it("normalizes whitespace-only descriptions to null", async () => {
    const response = await POST(
      createRequest({
        body: {
          title: "Dashboard bug",
          description: "   ",
        },
      })
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    expect(body.issue.description).toBeNull();

    const storedIssue = await prisma.issue.findUnique({
      where: {
        id: body.issue.id,
      },
    });

    expect(storedIssue.description).toBeNull();
  });

  it("normalizes title and description before persistence", async () => {
    const response = await POST(
      createRequest({
        body: {
          title: "  Dashboard bug  ",
          description: "  Broken layout  ",
        },
      })
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    const storedIssue = await prisma.issue.findUnique({
      where: {
        id: body.issue.id,
      },
    });

    expect(storedIssue.title).toBe(
      "Dashboard bug"
    );

    expect(storedIssue.description).toBe(
      "Broken layout"
    );
  });

  it.each([
    "",
    "   ",
    "a".repeat(121),
  ])("B02: rejects invalid titles: %j", async (title) => {
    const response = await POST(
      createRequest({
        body: {
          ...validIssueData,
          title,
        },
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
      },
    });

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("B02: rejects a missing title", async () => {
    const response = await POST(
      createRequest({
        body: {
          priority: "HIGH",
        },
      })
    );

    expect(response.status).toBe(400);

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("accepts a title containing exactly 120 characters", async () => {
    const response = await POST(
      createRequest({
        body: {
          title: "a".repeat(120),
        },
      })
    );

    expect(response.status).toBe(201);

    const body = await response.json();

    expect(body.issue.title).toHaveLength(120);

    expect(await countUserIssues(user.id)).toBe(1);
  });

  it.each([
    { priority: "URGENT" },
    { description: "a".repeat(2001) },
  ])("rejects invalid issue data: %j", async (invalidData) => {
    const response = await POST(
      createRequest({
        body: {
          ...validIssueData,
          ...invalidData,
        },
      })
    );

    expect(response.status).toBe(400);

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("rejects malformed JSON without creating an issue", async () => {
    const response = await POST(
      createRequest({
        rawBody: '{"title":',
      })
    );

    expect(response.status).toBe(400);

    expect(await response.json()).toMatchObject({
      error: {
        code: "BAD_REQUEST",
      },
    });

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("B03: prevents ownership manipulation", async () => {
    const anotherUser = await createTestUser();

    const response = await POST(
      createRequest({
        body: {
          ...validIssueData,
          userId: anotherUser.id,
        },
      })
    );

    expect(response.status).toBe(400);

    expect(await countUserIssues(user.id)).toBe(0);

    expect(
      await countUserIssues(anotherUser.id)
    ).toBe(0);
  });

  it("rejects unauthorized status overrides", async () => {
    const response = await POST(
      createRequest({
        body: {
          ...validIssueData,
          status: "RESOLVED",
        },
      })
    );

    expect(response.status).toBe(400);

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("B06: rejects requests without a session cookie", async () => {
    cookieStore.get.mockReset();

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(401);

    expect(await response.json()).toMatchObject({
      error: {
        code: "UNAUTHORIZED",
      },
    });

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("B06: rejects invalid session tokens", async () => {
    cookieStore.get.mockReturnValue({
      name: "issueflow_session",
      value: "invalid-session-token",
    });

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(401);

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("B06: rejects unknown but correctly formatted session tokens", async () => {
    cookieStore.get.mockReturnValue({
      name: "issueflow_session",
      value: randomBytes(32).toString("hex"),
    });

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(401);

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("B12: rejects expired sessions", async () => {
    await authenticateTestUser(user.id, {
      expiresAt: new Date(
        Date.now() - 60 * 1000
      ),
    });

    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(401);

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it.each([
    "https://untrusted.example.com",
    null,
  ])("B14: rejects untrusted or missing origin: %s", async (origin) => {
    const response = await POST(
      createRequest({ origin })
    );

    expect(response.status).toBe(403);

    expect(await countUserIssues(user.id)).toBe(0);
  });

  it("prevents caching of private issue responses", async () => {
    const response = await POST(
      createRequest()
    );

    expect(response.status).toBe(201);

    expect(
      response.headers.get("cache-control")
    ).toBe("no-store");
  });

  it("creates issues independently for different owners", async () => {
    const firstResponse = await POST(
      createRequest()
    );

    expect(firstResponse.status).toBe(201);

    const anotherUser = await createTestUser();

    await authenticateTestUser(anotherUser.id);

    const secondResponse = await POST(
      createRequest({
        body: {
          title: "Another user's issue",
        },
      })
    );

    expect(secondResponse.status).toBe(201);

    const firstBody = await firstResponse.json();

    const secondBody = await secondResponse.json();

    const firstIssue = await prisma.issue.findUnique({
      where: {
        id: firstBody.issue.id,
      },
    });

    const secondIssue = await prisma.issue.findUnique({
      where: {
        id: secondBody.issue.id,
      },
    });

    expect(firstIssue.userId).toBe(user.id);

    expect(secondIssue.userId).toBe(anotherUser.id);

    expect(await countUserIssues(user.id)).toBe(1);

    expect(
      await countUserIssues(anotherUser.id)
    ).toBe(1);
  });
});