import {
  test,
  expect,
} from "./helpers/fixtures.mjs";
import { createHash } from "node:crypto";
const APP_URL = "http://localhost:3000";

test.describe("Security E2E", () => {
  test("sets browser security headers on pages and API responses", async ({
    page,
  }) => {
    const browserErrors = [];
    const assetErrors = [];
    const loadedAssetTypes = new Set();

    page.on("pageerror", (error) => {
      browserErrors.push(error.message);
    });
    page.on("console", (message) => {
      if (message.type() === "error") {
        browserErrors.push(message.text());
      }
    });
    page.on("response", (response) => {
      const request = response.request();
      const pathname = new URL(response.url()).pathname;

      if (pathname.startsWith("/_next/static/")) {
        loadedAssetTypes.add(request.resourceType());

        if (response.status() >= 400) {
          assetErrors.push(`${response.status()} ${pathname}`);
        }
      }
    });

    const expectedHeaders = {
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "strict-origin-when-cross-origin",
      "permissions-policy":
        "camera=(), microphone=(), geolocation=()",
    };

    const pageResponse = await page.goto("/login");

    expect(pageResponse.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: /welcome back/i })
    ).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const pageHeaders = pageResponse.headers();
    for (const [name, value] of Object.entries(expectedHeaders)) {
      expect(pageHeaders[name]).toBe(value);
    }
    expect(assetErrors).toEqual([]);
    expect(browserErrors).toEqual([]);
    expect([...loadedAssetTypes]).toEqual(
      expect.arrayContaining(["script", "stylesheet", "font"])
    );

    const apiResponse = await page.request.get(
      "/api/auth/current-user"
    );

    expect(apiResponse.status()).toBe(401);
    const apiHeaders = apiResponse.headers();
    for (const [name, value] of Object.entries(expectedHeaders)) {
      expect(apiHeaders[name]).toBe(value);
    }
  });

  test("B04: lists only the authenticated user's issues", async ({
    authenticatedPage: page,
    account,
    accountFactory,
    db,
  }) => {
    const otherUser = await accountFactory();

    await db.issue.createMany({
      data: [
        {
          userId: account.id,
          title: "My Private Issue",
        },
        {
          userId: otherUser.id,
          title: "Another User Private Issue",
        },
      ],
    });

    await page.goto("/issues");

    const table = page.getByRole("table", {
      name: "Issues",
    });

    await expect(
      table.getByText("My Private Issue", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      table.getByText(
        "Another User Private Issue",
        { exact: true }
      )
    ).toHaveCount(0);
  });

  test("B03: prevents cross-user read, update and delete", async ({
    authenticatedPage: page,
    accountFactory,
    db,
  }) => {
    const otherUser = await accountFactory();

    const privateIssue = await db.issue.create({
      data: {
        userId: otherUser.id,
        title: "Protected Private Issue",
        status: "OPEN",
        priority: "HIGH",
      },
    });

    const path = `/api/issues/${privateIssue.id}`;

    const readResponse = await page.request.get(
      path
    );

    expect(readResponse.status()).toBe(404);

    const updateResponse =
      await page.request.patch(path, {
        headers: {
          Origin: APP_URL,
        },
        data: {
          status: "RESOLVED",
        },
      });

    expect(updateResponse.status()).toBe(404);

    const deleteResponse =
      await page.request.delete(path, {
        headers: {
          Origin: APP_URL,
        },
      });

    expect(deleteResponse.status()).toBe(404);

    const storedIssue = await db.issue.findUnique({
      where: {
        id: privateIssue.id,
      },
    });

    expect(storedIssue).toEqual(privateIssue);
  });

  test("B06: rejects unauthenticated issue API requests", async ({
    request,
  }) => {
    const headers = {
      Origin: APP_URL,
    };

    const responses = await Promise.all([
      request.get("/api/issues"),

      request.get("/api/issues/missing-id"),

      request.post("/api/issues", {
        headers,
        data: {
          title: "Unauthorized issue",
        },
      }),

      request.patch("/api/issues/missing-id", {
        headers,
        data: {
          status: "RESOLVED",
        },
      }),

      request.delete("/api/issues/missing-id", {
        headers,
      }),
    ]);

    for (const response of responses) {
      expect(response.status()).toBe(401);
    }
  });

  test("B14: rejects untrusted mutation origins", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    const issue = await db.issue.create({
      data: {
        userId: account.id,
        title: "CSRF Protected Issue",
      },
    });

    const headers = {
      Origin: "https://untrusted.example",
    };

    const responses = await Promise.all([
      page.request.post("/api/issues", {
        headers,
        data: {
          title: "Untrusted creation",
        },
      }),

      page.request.patch(
        `/api/issues/${issue.id}`,
        {
          headers,
          data: {
            status: "RESOLVED",
          },
        }
      ),

      page.request.delete(
        `/api/issues/${issue.id}`,
        { headers }
      ),
    ]);

    for (const response of responses) {
      expect(response.status()).toBe(403);
    }

    expect(
      await db.issue.findUnique({
        where: {
          id: issue.id,
        },
      })
    ).toEqual(issue);

    expect(
      await db.issue.count({
        where: {
          userId: account.id,
        },
      })
    ).toBe(1);
  });

  test("B12: rejects expired database sessions", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    await db.session.updateMany({
      where: {
        userId: account.id,
      },
      data: {
        expiresAt: new Date(
          Date.now() - 60_000
        ),
      },
    });

    const response = await page.request.get(
      "/api/issues"
    );

    expect(response.status()).toBe(401);

    await page.goto("/issues");

    await expect(page).toHaveURL(/\/login/);
  });

  test("B16: does not expose previous user's issues after logout", async ({
  authenticatedPage: page,
  account,
  accountFactory,
  db,
}) => {
  const secondAccount = await accountFactory();

  await db.issue.createMany({
    data: [
      {
        userId: account.id,
        title: "User A Confidential Issue",
      },
      {
        userId: secondAccount.id,
        title: "User B Confidential Issue",
      },
    ],
  });

  await page.goto("/issues");

  // Verify User A's private data.
  await expect(
    page.getByText("User A Confidential Issue", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText("User B Confidential Issue", {
      exact: true,
    })
  ).toHaveCount(0);

  // Logout and verify API response.
  const logoutResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname ===
        "/api/auth/logout" &&
      response.request().method() === "POST"
  );

  await page.getByRole("button", {
    name: /logout|log out|sign out/i,
  }).click();

  const logoutResponse = await logoutResponsePromise;

  expect(logoutResponse.status()).toBe(204);

  await expect(page).toHaveURL(/\/login/);

  // Verify User A's session has been revoked.
  expect(
    await db.session.count({
      where: {
        userId: account.id,
      },
    })
  ).toBe(0);

  const cookiesAfterLogout =
    await page.context().cookies();

  expect(
    cookiesAfterLogout.some(
      (cookie) =>
        cookie.name === "issueflow_session"
    )
  ).toBe(false);

  // Wait until the login form is visible.
  await expect(
    page.getByRole("heading", {
      name: "Welcome back",
    })
  ).toBeVisible();

  // Login as User B in the same browser context.
  await page.getByLabel(/email/i)
    .fill(secondAccount.email);

  await page.getByLabel(/^password\s*\*?$/i)
    .fill(secondAccount.password);

  const loginResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname ===
        "/api/auth/login" &&
      response.request().method() === "POST"
  );

  await page.getByRole("button", {
    name: /login|log in|sign in/i,
  }).click();

  const loginResponse = await loginResponsePromise;

  expect(
    loginResponse.status(),
    "User B login must return HTTP 200"
  ).toBe(200);

  // Verify the new browser session cookie.
  const cookies = await page.context().cookies();

  const sessionCookie = cookies.find(
    (cookie) =>
      cookie.name === "issueflow_session"
  );

  expect(
    sessionCookie,
    "User B session cookie must exist"
  ).toBeDefined();

  // Verify that the actual browser cookie belongs to User B.
  const tokenHash = createHash("sha256")
    .update(sessionCookie.value)
    .digest("hex");

  const session = await db.session.findUnique({
    where: {
      tokenHash,
    },
  });

  expect(session).not.toBeNull();

  expect(session.userId).toBe(secondAccount.id);

  expect(session.expiresAt.getTime())
    .toBeGreaterThan(Date.now());

  // Independently verify API authentication and ownership.
  const issuesResponse = await page.request.get(
    "/api/issues"
  );

  expect(issuesResponse.status()).toBe(200);

  const issuesBody = await issuesResponse.json();

  expect(
    issuesBody.issues.map((issue) => issue.title)
  ).toEqual(["User B Confidential Issue"]);

  // Verify frontend navigation and rendering.
  await expect(page).toHaveURL(/\/issues/);

  const table = page.getByRole("table", {
    name: "Issues",
  });

  await expect(table).toBeVisible();

  await expect(
    table.getByText("User B Confidential Issue", {
      exact: true,
    })
  ).toBeVisible();

  // Verify previous user's private data is absent.
  await expect(
    page.getByText("User A Confidential Issue", {
      exact: true,
    })
  ).toHaveCount(0);
});
});