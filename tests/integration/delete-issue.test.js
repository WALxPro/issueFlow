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

import {
  DELETE,
  GET as GET_DETAIL,
} from "@/app/api/issues/[id]/route";

import {
  GET as GET_LIST,
} from "@/app/api/issues/route";

const APP_URL = "http://localhost:3000";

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

async function deleteRequest(
  id,
  origin = APP_URL
) {
  const headers = new Headers();

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  const response = await DELETE(
    new Request(
      `${APP_URL}/api/issues/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers,
      }
    ),
    {
      params: Promise.resolve({ id }),
    }
  );

  const content = await response.text();

  return {
    status: response.status,
    headers: response.headers,
    body: content ? JSON.parse(content) : null,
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
      priority: "HIGH",
    },
  });

  issueB = await prisma.issue.create({
    data: {
      userId: userB.id,
      title: "User B private issue",
      priority: "MEDIUM",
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

describe("DELETE /api/issues/:id integration", () => {
  it("deletes an owned issue and returns 204", async () => {
    const result = await deleteRequest(
      issueA.id
    );

    expect(result.status).toBe(204);
    expect(result.body).toBeNull();

    const storedIssue =
      await prisma.issue.findUnique({
        where: {
          id: issueA.id,
        },
      });

    expect(storedIssue).toBeNull();
  });

  it("B03: prevents deletion of another user's issue", async () => {
    const result = await deleteRequest(
      issueB.id
    );

    expect(result.status).toBe(404);

    const storedIssue =
      await prisma.issue.findUnique({
        where: {
          id: issueB.id,
        },
      });

    expect(storedIssue).toEqual(issueB);
  });

  it("returns 404 for nonexistent issues", async () => {
    const result = await deleteRequest(
      randomUUID()
    );

    expect(result.status).toBe(404);
  });

  it("returns identical errors for missing and inaccessible issues", async () => {
    const missing = await deleteRequest(
      randomUUID()
    );

    const inaccessible = await deleteRequest(
      issueB.id
    );

    expect(missing.status).toBe(404);
    expect(inaccessible.status).toBe(404);

    expect(missing.body).toEqual(
      inaccessible.body
    );
  });

  it("returns 404 when deletion is repeated", async () => {
    const first = await deleteRequest(
      issueA.id
    );

    const second = await deleteRequest(
      issueA.id
    );

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });

  it("handles concurrent deletion requests safely", async () => {
    const results = await Promise.all([
      deleteRequest(issueA.id),
      deleteRequest(issueA.id),
    ]);

    const statuses = results
      .map((result) => result.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([204, 404]);
  });

  it("B06: rejects unauthenticated deletion", async () => {
    getCookie.mockReturnValue(undefined);

    const result = await deleteRequest(
      issueA.id
    );

    expect(result.status).toBe(401);

    expect(
      await prisma.issue.findUnique({
        where: { id: issueA.id },
      })
    ).not.toBeNull();
  });

  it("B12: rejects expired sessions", async () => {
    await authenticate(
      userA.id,
      new Date(Date.now() - 60_000)
    );

    const result = await deleteRequest(
      issueA.id
    );

    expect(result.status).toBe(401);

    expect(
      await prisma.issue.findUnique({
        where: { id: issueA.id },
      })
    ).not.toBeNull();
  });

  it("B14: rejects untrusted origins", async () => {
    const result = await deleteRequest(
      issueA.id,
      "https://untrusted.example"
    );

    expect(result.status).toBe(403);

    expect(
      await prisma.issue.findUnique({
        where: { id: issueA.id },
      })
    ).not.toBeNull();
  });

  it("rejects requests without an origin", async () => {
    const result = await deleteRequest(
      issueA.id,
      null
    );

    expect(result.status).toBe(403);
  });

  it("rejects invalid issue identifiers", async () => {
    const result = await deleteRequest(
      "invalid!id"
    );

    expect(result.status).toBe(400);
  });

  it("B05: removes deleted issues from listing", async () => {
    await deleteRequest(issueA.id);

    const response = await GET_LIST(
      new Request(
        `${APP_URL}/api/issues?page=1&limit=10`
      )
    );

    expect(response.status).toBe(200);

    const body = await response.json();

    expect(body.issues).toEqual([]);
    expect(body.pagination.total).toBe(0);
  });

  it("returns 404 when viewing a deleted issue", async () => {
    await deleteRequest(issueA.id);

    const response = await GET_DETAIL(
      new Request(
        `${APP_URL}/api/issues/${issueA.id}`
      ),
      {
        params: Promise.resolve({
          id: issueA.id,
        }),
      }
    );

    expect(response.status).toBe(404);
  });

  it("does not affect another user's records", async () => {
    await deleteRequest(issueA.id);

    expect(
      await prisma.issue.findUnique({
        where: { id: issueB.id },
      })
    ).toEqual(issueB);
  });

  it("returns no-store on successful deletion", async () => {
    const result = await deleteRequest(
      issueA.id
    );

    expect(result.status).toBe(204);

    expect(
      result.headers.get("Cache-Control")
    ).toBe("no-store");
  });
});