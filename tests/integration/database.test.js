import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "vitest";

import { randomUUID } from "node:crypto";

import prisma from "@/server/db/prisma";

beforeAll(async () => {
  const result = await prisma.$queryRaw`
    SELECT current_database() AS database
  `;

  if (result[0]?.database !== "issueflow_test") {
    throw new Error(
      "Integration tests connected to an unsafe database"
    );
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("PostgreSQL database integration", () => {
  it("connects to the isolated testing database", async () => {
    const result = await prisma.$queryRaw`
      SELECT current_database() AS database
    `;

    expect(result[0].database).toBe("issueflow_test");
  });

  it("persists and retrieves a user", async () => {
    const email = `test-${randomUUID()}@example.com`;

    try {
      const user = await prisma.user.create({
        data: {
          name: "Integration Test User",
          email,
          passwordHash: "integration-test-placeholder",
        },
      });

      const savedUser = await prisma.user.findUnique({
        where: {
          id: user.id,
        },
      });

      expect(savedUser).toMatchObject({
        id: user.id,
        name: "Integration Test User",
        email,
      });
    } finally {
      await prisma.user.deleteMany({
        where: {
          email,
        },
      });
    }
  });

  it("enforces the unique email constraint", async () => {
    const email = `test-${randomUUID()}@example.com`;

    const data = {
      name: "Integration Test User",
      email,
      passwordHash: "integration-test-placeholder",
    };

    try {
      await prisma.user.create({ data });

      await expect(
        prisma.user.create({ data })
      ).rejects.toMatchObject({
        code: "P2002",
      });
    } finally {
      await prisma.user.deleteMany({
        where: {
          email,
        },
      });
    }
  });
});