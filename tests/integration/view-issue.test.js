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

import { GET } from "@/app/api/issues/[id]/route";

const createdUserIds = [];

let userA;
let userB;
let issueA;
let issueB;

async function createUser(name) {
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

async function authenticate(
  userId,
  expiresAt = new Date(Date.now() + 3_600_000)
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

  getCookie.mockImplementation((name) =>
    name === "issueflow_session"
      ? { name, value: token }
      : undefined
  );
}

async function viewIssue(id) {
  const response = await GET(
    new Request(
      `http://localhost:3000/api/issues/${encodeURIComponent(id)}`
    ),
    {
      params: Promise.resolve({ id }),
    }
  );

  return {
    status: response.status,
    headers: response.headers,
    body: await response.json(),
  };
}

beforeEach(async () => {
  vi.resetAllMocks();

  userA = await createUser("User A");
  userB = await createUser("User B");

  issueA = await prisma.issue.create({
    data: {
      userId: userA.id,
      title: "User A private issue",
      description: "Private description A",
      priority: "HIGH",
    },
  });

  issueB = await prisma.issue.create({
    data: {
      userId: userB.id,
      title: "User B private issue",
      description: "Private description B",
      priority: "LOW",
    },
  });

  await authenticate(userA.id);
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

describe("GET /api/issues/:id integration", () => {
  it("returns the authenticated user's issue", async () => {
    const { status, body } = await viewIssue(
      issueA.id
    );

    expect(status).toBe(200);

    expect(body.issue).toMatchObject({
      id: issueA.id,
      title: "User A private issue",
      description: "Private description A",
      status: "OPEN",
      priority: "HIGH",
      createdAt: issueA.createdAt.toISOString(),
      updatedAt: issueA.updatedAt.toISOString(),
    });
  });

  it("B03: rejects access to another user's issue", async () => {
    const { status, body } = await viewIssue(
      issueB.id
    );

    expect(status).toBe(404);

    expect(body.error.code).toBe("NOT_FOUND");

    expect(JSON.stringify(body)).not.toContain(
      "Private description B"
    );
  });

  it("returns 404 for nonexistent issues", async () => {
    const { status } = await viewIssue(
      randomUUID()
    );

    expect(status).toBe(404);
  });

  it("returns identical errors for missing and inaccessible issues", async () => {
    const missing = await viewIssue(randomUUID());

    const inaccessible = await viewIssue(
      issueB.id
    );

    expect(missing.status).toBe(404);
    expect(inaccessible.status).toBe(404);

    expect(missing.body).toEqual(
      inaccessible.body
    );
  });

  it("allows User B to view their own issue", async () => {
    await authenticate(userB.id);

    const { status, body } = await viewIssue(
      issueB.id
    );

    expect(status).toBe(200);
    expect(body.issue.id).toBe(issueB.id);
  });

  it("B06: rejects unauthenticated requests", async () => {
    getCookie.mockReturnValue(undefined);

    const { status, body } = await viewIssue(
      issueA.id
    );

    expect(status).toBe(401);
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("B12: rejects expired sessions", async () => {
    await authenticate(
      userA.id,
      new Date(Date.now() - 60_000)
    );

    const { status } = await viewIssue(
      issueA.id
    );

    expect(status).toBe(401);
  });

  it("does not expose internal ownership fields", async () => {
    const { body } = await viewIssue(
      issueA.id
    );

    expect(body.issue)
      .not.toHaveProperty("userId");

    expect(body.issue)
      .not.toHaveProperty("user");

    expect(body.issue)
      .not.toHaveProperty("passwordHash");
  });

  it("returns no-store for successful responses", async () => {
    const { headers } = await viewIssue(
      issueA.id
    );

    expect(
      headers.get("Cache-Control")
    ).toBe("no-store");
  });

  it("returns no-store for inaccessible issues", async () => {
    const { status, headers } = await viewIssue(
      issueB.id
    );

    expect(status).toBe(404);

    expect(
      headers.get("Cache-Control")
    ).toBe("no-store");
  });

  it("rejects invalid issue identifiers", async () => {
    const { status } = await viewIssue(
      "invalid!id"
    );

    expect(status).toBe(400);
  });

  it("does not modify an inaccessible issue", async () => {
    await viewIssue(issueB.id);

    const storedIssue =
      await prisma.issue.findUnique({
        where: {
          id: issueB.id,
        },
      });

    expect(storedIssue).toEqual(issueB);
  });
});