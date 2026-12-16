
import { test as base, expect } from "@playwright/test";

import { PrismaClient } from "@prisma/client";

import bcrypt from "bcryptjs";

import {
  randomUUID,
  randomBytes,
  createHash,
} from "node:crypto";

const APP_URL = "http://localhost:3000";

export function createCredentials() {
  return {
    name: "IssueFlow E2E User",
    email: `e2e-${randomUUID()}@example.com`,
    password: "E2eSecurePassword123!",
  };
}

export const test = base.extend({
  db: [
    async ({}, provide) => {
      const prisma = new PrismaClient();

      try {
        await provide(prisma);
      } finally {
        await prisma.$disconnect();
      }
    },
    {
      scope: "worker",
    },
  ],

  accountFactory: async ({ db }, provide) => {
    const createdIds = [];

    async function createAccount() {
      const credentials = createCredentials();

      const passwordHash = await bcrypt.hash(
        credentials.password,
        12
      );

      const user = await db.user.create({
        data: {
          name: credentials.name,
          email: credentials.email,
          passwordHash,
        },
      });

      createdIds.push(user.id);

      return {
        ...credentials,
        id: user.id,
      };
    }

    try {
      await provide(createAccount);
    } finally {
      if (createdIds.length > 0) {
        await db.user.deleteMany({
          where: {
            id: {
              in: createdIds,
            },
          },
        });
      }
    }
  },

  account: async ({ accountFactory }, provide) => {
    const account = await accountFactory();

    await provide(account);
  },

  authenticatedPage: async (
    { page, db, account },
    provide
  ) => {
    const token = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const expiresAt = new Date(
      Date.now() + 3_600_000
    );

    await db.session.create({
      data: {
        userId: account.id,
        tokenHash,
        expiresAt,
      },
    });

    await page.context().addCookies([
      {
        name: "issueflow_session",
        value: token,
        url: APP_URL,
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
        expires: Math.floor(
          expiresAt.getTime() / 1000
        ),
      },
    ]);

    await provide(page);
  },
});

export { expect };
