import {
  test,
  expect,
  createCredentials,
} from "./helpers/fixtures.mjs";

import bcrypt from "bcryptjs";

import { createHash } from "node:crypto";

test.describe("Authentication E2E", () => {
  test("B07: registers a new account through the UI", async ({
    page,
    db,
  }) => {
    const credentials = createCredentials();

    try {
      await page.goto("/register");

      await page.getByLabel(/^(full\s+)?name\s*\*?$/i)
        .fill(credentials.name);

      await page.getByLabel(/email/i)
        .fill(credentials.email);

      await page.locator('input[name="password"]')
        .fill(credentials.password);

      const confirmPassword = page.getByLabel(
        /confirm password/i
      );

      if (await confirmPassword.count()) {
        await confirmPassword.fill(
          credentials.password
        );
      }

      const responsePromise = page.waitForResponse(
        (response) =>
          response.url().endsWith(
            "/api/auth/register"
          ) &&
          response.request().method() === "POST"
      );

      await page.getByRole("button", {
        name: /register|create account|sign up/i,
      }).click();

      const response = await responsePromise;

      expect(response.status()).toBe(201);

      await expect(page).toHaveURL(
        /\/login(?:\?.*)?$/
      );

      const storedUser = await db.user.findUnique({
        where: {
          email: credentials.email,
        },
      });

      expect(storedUser).not.toBeNull();

      expect(storedUser.passwordHash)
        .not.toBe(credentials.password);

      expect(
        await bcrypt.compare(
          credentials.password,
          storedUser.passwordHash
        )
      ).toBe(true);
    } finally {
      await db.user.deleteMany({
        where: {
          email: credentials.email,
        },
      });
    }
  });

  test("rejects invalid registration input", async ({
    page,
  }) => {
    await page.goto("/register");

    await page.getByRole("button", {
      name: /register|create account|sign up/i,
    }).click();

    await expect(
      page.getByLabel(/^(full\s+)?name\s*\*?$/i)
    ).toHaveAttribute("aria-invalid", "true");

    await expect(page).toHaveURL(/\/register/);
  });

  test("B08: rejects duplicate registration", async ({
    page,
    account,
  }) => {
    await page.goto("/register");

    await page.getByLabel(/^(full\s+)?name\s*\*?$/i)
      .fill(account.name);

    await page.getByLabel(/email/i)
      .fill(account.email);

    await page.locator('input[name="password"]')
      .fill(account.password);

    const confirmPassword = page.getByLabel(
      /confirm password/i
    );

    if (await confirmPassword.count()) {
      await confirmPassword.fill(
        account.password
      );
    }

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith(
          "/api/auth/register"
        ) &&
        response.request().method() === "POST"
    );

    await page.getByRole("button", {
      name: /register|create account|sign up/i,
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(409);

    await expect(page).toHaveURL(/\/register/);

    await expect(
      page.getByRole("alert").first()
    ).toBeVisible();
  });

  test("B09: logs in and creates a secure database session", async ({
    page,
    account,
    db,
  }) => {
    await page.goto("/login");

    await page.getByLabel(/email/i)
      .fill(account.email);

    await page.locator('input[name="password"]')
      .fill(account.password);

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/auth/login") &&
        response.request().method() === "POST"
    );

    await page.getByRole("button", {
      name: /login|log in|sign in/i,
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(200);

    await expect(page).toHaveURL(/\/issues/);

    const cookies = await page.context().cookies();

    const sessionCookie = cookies.find(
      (cookie) =>
        cookie.name === "issueflow_session"
    );

    expect(sessionCookie).toBeDefined();
    expect(sessionCookie.httpOnly).toBe(true);
    expect(sessionCookie.secure).toBe(true);
    expect(sessionCookie.sameSite).toBe("Lax");

    const tokenHash = createHash("sha256")
      .update(sessionCookie.value)
      .digest("hex");

    const session = await db.session.findUnique({
      where: {
        tokenHash,
      },
    });

    expect(session).not.toBeNull();

    expect(session.userId).toBe(account.id);

    expect(session.expiresAt.getTime())
      .toBeGreaterThan(Date.now());
  });

  test("B10: rejects invalid login credentials", async ({
    page,
    account,
    db,
  }) => {
    await page.goto("/login");

    await page.getByLabel(/email/i)
      .fill(account.email);

    await page.locator('input[name="password"]')
      .fill("IncorrectPassword123!");

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/auth/login") &&
        response.request().method() === "POST"
    );

    await page.getByRole("button", {
      name: /login|log in|sign in/i,
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(401);

    await expect(
      page.getByRole("alert").first()
    ).toBeVisible();

    expect(
      await db.session.count({
        where: {
          userId: account.id,
        },
      })
    ).toBe(0);

    await expect(page).toHaveURL(/\/login/);
  });

  test("redirects unauthenticated users to login", async ({
    page,
  }) => {
    await page.goto("/issues");

    await expect(page).toHaveURL(/\/login/);
  });

  test("B11: logs out and revokes the database session", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    await page.goto("/issues");

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith(
          "/api/auth/logout"
        ) &&
        response.request().method() === "POST"
    );

    await page.getByRole("button", {
      name: /logout|log out|sign out/i,
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(204);

    await expect(page).toHaveURL(/\/login/);

    expect(
      await db.session.count({
        where: {
          userId: account.id,
        },
      })
    ).toBe(0);

    const cookies = await page.context().cookies();

    expect(
      cookies.some(
        (cookie) =>
          cookie.name === "issueflow_session"
      )
    ).toBe(false);

    await page.goto("/issues");

    await expect(page).toHaveURL(/\/login/);
  });
});