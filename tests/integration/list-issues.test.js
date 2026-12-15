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

const { getCookie } = vi.hoisted(() => ({
  getCookie: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: getCookie,
  }),
}));

import prisma from "@/server/db/prisma";

import { GET } from "@/app/api/issues/route";

let userA;
let userB;
let tokenA;
let tokenB;

const createdUserIds = [];

async function createTestUser(name) {
  const user = await prisma.user.create({
    data: {
      name,
      email: `${randomUUID()}@example.com`,
      passwordHash: "integration-test-placeholder",
    },
  });

  createdUserIds.push(user.id);

  return user;
}

async function createTestSession(userId) {
  const token = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt: new Date(
        Date.now() + 60 * 60 * 1000
      ),
    },
  });

  return token;
}

function authenticate(token) {
  getCookie.mockReturnValue({
    value: token,
  });
}

function request(query = "") {
  return new Request(
    `http://localhost:3000/api/issues${query}`,
    {
      method: "GET",
    }
  );
}

async function getIssues(query = "") {
  const response = await GET(request(query));

  return {
    status: response.status,
    headers: response.headers,
    body: await response.json(),
  };
}

beforeEach(async () => {
  vi.resetAllMocks();

  userA = await createTestUser("User A");
  userB = await createTestUser("User B");

  tokenA = await createTestSession(userA.id);
  tokenB = await createTestSession(userB.id);

  authenticate(tokenA);

  await prisma.issue.createMany({
    data: [
      {
        userId: userA.id,
        title: "Login button error",
        status: "OPEN",
        priority: "HIGH",
        createdAt: new Date("2026-01-01"),
      },
      {
        userId: userA.id,
        title: "LOGIN page crash",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        createdAt: new Date("2026-01-02"),
      },
      {
        userId: userA.id,
        title: "Dashboard layout",
        status: "RESOLVED",
        priority: "LOW",
        createdAt: new Date("2026-01-03"),
      },
      {
        userId: userA.id,
        title: "100% CPU usage",
        status: "OPEN",
        priority: "HIGH",
        createdAt: new Date("2026-01-04"),
      },
      {
        userId: userA.id,
        title: "Invalid user_name",
        status: "OPEN",
        priority: "LOW",
        createdAt: new Date("2026-01-05"),
      },
      {
        userId: userB.id,
        title: "Private login issue",
        status: "OPEN",
        priority: "HIGH",
        createdAt: new Date("2026-01-06"),
      },
    ],
  });
});

afterEach(async () => {
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({
      where: {
        id: {
          in: [...createdUserIds],
        },
      },
    });

    createdUserIds.length = 0;
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/issues integration", () => {
  it("B04: returns only authenticated user's issues", async () => {
    const { status, body } = await getIssues();

    expect(status).toBe(200);
    expect(body.issues).toHaveLength(5);

    expect(
      body.issues.map((issue) => issue.title)
    ).not.toContain("Private login issue");
  });

  it("B04: counts only authenticated user's issues", async () => {
    const { body } = await getIssues();

    expect(body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 5,
      totalPages: 1,
    });
  });

  it("isolates issues when another user authenticates", async () => {
    authenticate(tokenB);

    const { status, body } = await getIssues();

    expect(status).toBe(200);
    expect(body.issues).toHaveLength(1);

    expect(body.issues[0].title).toBe(
      "Private login issue"
    );

    expect(body.pagination.total).toBe(1);
  });

  it("B04: performs case-insensitive search", async () => {
    const { body } = await getIssues(
      "?search=login"
    );

    expect(body.issues).toHaveLength(2);

    expect(
      body.issues.map((issue) => issue.title)
    ).toEqual([
      "LOGIN page crash",
      "Login button error",
    ]);
  });

  it("trims search query whitespace", async () => {
    const { body } = await getIssues(
      "?search=%20login%20"
    );

    expect(body.pagination.total).toBe(2);
  });

  it("treats percent as a literal character", async () => {
    const { body } = await getIssues(
      "?search=%25"
    );

    expect(body.issues).toHaveLength(1);

    expect(body.issues[0].title).toBe(
      "100% CPU usage"
    );
  });

  it("treats underscore as a literal character", async () => {
    const { body } = await getIssues(
      "?search=_"
    );

    expect(body.issues).toHaveLength(1);

    expect(body.issues[0].title).toBe(
      "Invalid user_name"
    );
  });

  it("treats backslash as a literal character", async () => {
    await prisma.issue.create({
      data: {
        userId: userA.id,
        title: "Invalid path\\file",
      },
    });

    const { body } = await getIssues(
      "?search=%5C"
    );

    expect(body.issues).toHaveLength(1);

    expect(body.issues[0].title).toBe(
      "Invalid path\\file"
    );
  });

  it("B04: filters issues by status", async () => {
    const { body } = await getIssues(
      "?status=OPEN"
    );

    expect(body.issues).toHaveLength(3);

    expect(
      body.issues.every(
        (issue) => issue.status === "OPEN"
      )
    ).toBe(true);
  });

  it("B04: filters issues by priority", async () => {
    const { body } = await getIssues(
      "?priority=HIGH"
    );

    expect(body.issues).toHaveLength(2);

    expect(
      body.issues.every(
        (issue) => issue.priority === "HIGH"
      )
    ).toBe(true);
  });

  it("B04: combines search and filters", async () => {
    const { body } = await getIssues(
      "?search=login&status=OPEN&priority=HIGH"
    );

    expect(body.issues).toHaveLength(1);

    expect(body.issues[0].title).toBe(
      "Login button error"
    );

    expect(body.pagination.total).toBe(1);
  });

  it("returns newest issues first", async () => {
    const { body } = await getIssues();

    expect(
      body.issues.map((issue) => issue.title)
    ).toEqual([
      "Invalid user_name",
      "100% CPU usage",
      "Dashboard layout",
      "LOGIN page crash",
      "Login button error",
    ]);
  });

  it("uses stable ordering when creation dates match", async () => {
    const createdAt = new Date("2026-02-01");

    await prisma.issue.createMany({
      data: [
        {
          id: "test-a-" + randomUUID(),
          userId: userA.id,
          title: "Matching timestamp first",
          createdAt,
        },
        {
          id: "test-z-" + randomUUID(),
          userId: userA.id,
          title: "Matching timestamp second",
          createdAt,
        },
      ],
    });

    const { body } = await getIssues(
      "?search=Matching timestamp&limit=2"
    );

    expect(
      body.issues.map((issue) => issue.title)
    ).toEqual([
      "Matching timestamp second",
      "Matching timestamp first",
    ]);
  });

  it("B04: returns the correct paginated records", async () => {
    const { body } = await getIssues(
      "?page=2&limit=2"
    );

    expect(body.issues).toHaveLength(2);

    expect(
      body.issues.map((issue) => issue.title)
    ).toEqual([
      "Dashboard layout",
      "LOGIN page crash",
    ]);

    expect(body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
    });
  });

  it("returns remaining records on the final page", async () => {
    const { body } = await getIssues(
      "?page=3&limit=2"
    );

    expect(body.issues).toHaveLength(1);

    expect(body.issues[0].title).toBe(
      "Login button error"
    );
  });

  it("returns empty results for out-of-range pages", async () => {
    const { status, body } = await getIssues(
      "?page=10&limit=2"
    );

    expect(status).toBe(200);
    expect(body.issues).toEqual([]);
    expect(body.pagination.total).toBe(5);
  });

  it("returns empty results when search does not match", async () => {
    const { body } = await getIssues(
      "?search=nonexistent"
    );

    expect(body.issues).toEqual([]);
    expect(body.pagination.total).toBe(0);
    expect(body.pagination.totalPages).toBe(0);
  });

  it("B06: rejects requests without authentication", async () => {
    getCookie.mockReturnValue(undefined);

    const { status, body } = await getIssues();

    expect(status).toBe(401);

    expect(body.error.code).toBe(
      "UNAUTHORIZED"
    );
  });

  it("B12: rejects expired sessions", async () => {
    const tokenHash = createHash("sha256")
      .update(tokenA)
      .digest("hex");

    await prisma.session.update({
      where: { tokenHash },
      data: {
        expiresAt: new Date(Date.now() - 1000),
      },
    });

    const { status } = await getIssues();

    expect(status).toBe(401);
  });

  it.each([
    "?page=0",
    "?limit=51",
    "?status=INVALID",
    "?priority=INVALID",
    "?page=1&page=2",
  ])("rejects invalid query %s", async (query) => {
    const { status } = await getIssues(query);

    expect(status).toBe(400);
  });

  it("rejects client-controlled ownership", async () => {
    const { status } = await getIssues(
      `?userId=${userB.id}`
    );

    expect(status).toBe(400);
  });

  it("does not expose internal ownership fields", async () => {
    const { body } = await getIssues();

    for (const issue of body.issues) {
      expect(issue).not.toHaveProperty("userId");
      expect(issue).not.toHaveProperty("user");
      expect(issue).not.toHaveProperty("passwordHash");
    }
  });

  it("prevents caching of private issue data", async () => {
    const { headers } = await getIssues();

    expect(
      headers.get("Cache-Control")
    ).toBe("no-store");
  });
});