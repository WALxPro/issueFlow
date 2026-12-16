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
  PATCH,
  GET as GET_DETAIL,
} from "@/app/api/issues/[id]/route";

import {
  GET as GET_LIST,
} from "@/app/api/issues/route";

const APP_URL =
  process.env.APP_URL ||
  "http://localhost:3000";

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

async function updateRequest(
  id,
  data,
  origin = APP_URL
) {
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (origin !== null) {
    headers.set("Origin", origin);
  }

  const response = await PATCH(
    new Request(
      `${APP_URL}/api/issues/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers,
        body: JSON.stringify(data),
      }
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
      title: "Original issue",
      description: "Original description",
      status: "OPEN",
      priority: "HIGH",
      updatedAt: new Date(
        Date.now() - 60_000
      ),
    },
  });

  issueB = await prisma.issue.create({
    data: {
      userId: userB.id,
      title: "Private issue B",
      status: "OPEN",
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

describe("PATCH /api/issues/:id integration", () => {
  it("updates all editable fields", async () => {
    const changes = {
      title: "Updated title",
      description: "Updated description",
      status: "RESOLVED",
      priority: "LOW",
    };

    const result = await updateRequest(
      issueA.id,
      changes
    );

    expect(result.status).toBe(200);

    expect(result.body.issue).toMatchObject(
      changes
    );

    const storedIssue =
      await prisma.issue.findUnique({
        where: { id: issueA.id },
      });

    expect(storedIssue).toMatchObject(
      changes
    );
  });

  it("preserves omitted fields during partial updates", async () => {
    const result = await updateRequest(
      issueA.id,
      { status: "RESOLVED" }
    );

    expect(result.status).toBe(200);

    expect(result.body.issue).toMatchObject({
      title: issueA.title,
      description: issueA.description,
      priority: "HIGH",
      status: "RESOLVED",
    });
  });

  it("clears an existing description", async () => {
    const result = await updateRequest(
      issueA.id,
      { description: "" }
    );

    expect(result.status).toBe(200);

    expect(
      result.body.issue.description
    ).toBeNull();
  });

  it("updates the updatedAt timestamp", async () => {
    const result = await updateRequest(
      issueA.id,
      { title: "New title" }
    );

    expect(
      new Date(
        result.body.issue.updatedAt
      ).getTime()
    ).toBeGreaterThan(
      issueA.updatedAt.getTime()
    );
  });

  it("B03: prevents modifying another user's issue", async () => {
    const result = await updateRequest(
      issueB.id,
      { status: "RESOLVED" }
    );

    expect(result.status).toBe(404);

    expect(
      await prisma.issue.findUnique({
        where: { id: issueB.id },
      })
    ).toEqual(issueB);
  });

  it("returns identical errors for missing and inaccessible issues", async () => {
    const missing = await updateRequest(
      randomUUID(),
      { status: "RESOLVED" }
    );

    const inaccessible = await updateRequest(
      issueB.id,
      { status: "RESOLVED" }
    );

    expect(missing.status).toBe(404);
    expect(inaccessible.status).toBe(404);

    expect(missing.body).toEqual(
      inaccessible.body
    );
  });

  it("B06: rejects unauthenticated updates", async () => {
    getCookie.mockReturnValue(undefined);

    const result = await updateRequest(
      issueA.id,
      { status: "RESOLVED" }
    );

    expect(result.status).toBe(401);
  });

  it("B12: rejects expired sessions", async () => {
    await authenticate(
      userA.id,
      new Date(Date.now() - 60_000)
    );

    const result = await updateRequest(
      issueA.id,
      { status: "RESOLVED" }
    );

    expect(result.status).toBe(401);
  });

  it("B14: rejects untrusted origins without changes", async () => {
    const result = await updateRequest(
      issueA.id,
      { status: "RESOLVED" },
      "https://untrusted.example"
    );

    expect(result.status).toBe(403);

    expect(
      await prisma.issue.findUnique({
        where: { id: issueA.id },
      })
    ).toEqual(issueA);
  });

  it("rejects missing origins", async () => {
    const result = await updateRequest(
      issueA.id,
      { status: "RESOLVED" },
      null
    );

    expect(result.status).toBe(403);
  });

  it.each([
    {},
    { title: "" },
    { status: "INVALID" },
    { priority: "URGENT" },
    { userId: "another-user" },
  ])("rejects invalid changes without modifying data", async (data) => {
    const result = await updateRequest(
      issueA.id,
      data
    );

    expect(result.status).toBe(400);

    expect(
      await prisma.issue.findUnique({
        where: { id: issueA.id },
      })
    ).toEqual(issueA);
  });

  it("B05: reflects updated status in filtered listing", async () => {
    const result = await updateRequest(
      issueA.id,
      { status: "RESOLVED" }
    );

    expect(result.status).toBe(200);

    const response = await GET_LIST(
      new Request(
        `${APP_URL}/api/issues?status=RESOLVED`
      )
    );

    expect(response.status).toBe(200);

    const body = await response.json();

    expect(body.issues).toHaveLength(1);

    expect(body.issues[0]).toMatchObject({
      id: issueA.id,
      status: "RESOLVED",
    });
  });

  it("returns updated data from the detail endpoint", async () => {
    await updateRequest(
      issueA.id,
      { title: "Updated detail title" }
    );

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

    expect(response.status).toBe(200);

    const body = await response.json();

    expect(body.issue.title).toBe(
      "Updated detail title"
    );
  });

  it("does not overwrite unrelated concurrent changes", async () => {
    const results = await Promise.all([
      updateRequest(
        issueA.id,
        { status: "RESOLVED" }
      ),

      updateRequest(
        issueA.id,
        { priority: "LOW" }
      ),
    ]);

    expect(
      results.map((result) => result.status)
    ).toEqual([200, 200]);

    const storedIssue =
      await prisma.issue.findUnique({
        where: { id: issueA.id },
      });

    expect(storedIssue).toMatchObject({
      status: "RESOLVED",
      priority: "LOW",
      title: issueA.title,
    });
  });

  it("prevents caching of update responses", async () => {
    const result = await updateRequest(
      issueA.id,
      { status: "RESOLVED" }
    );

    expect(
      result.headers.get("Cache-Control")
    ).toBe("no-store");
  });
});