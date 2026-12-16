import {
  test,
  expect,
} from "./helpers/fixtures.mjs";

async function openIssues(page) {
  await page.goto("/issues");

  await expect(
    page.getByRole("heading", {
      name: "Issues",
      exact: true,
    })
  ).toBeVisible();

  return page.getByRole("table", {
    name: "Issues",
  });
}

async function createIssueThroughUI(
  page,
  {
    title,
    description = "",
    priority = "MEDIUM",
  }
) {
  await page.getByRole("button", {
    name: "Create Issue",
    exact: true,
  }).click();

  const dialog = page.getByRole("dialog", {
    name: "Create Issue",
  });

  await dialog.getByLabel(/title/i)
    .fill(title);

  await dialog.getByLabel(/description/i)
    .fill(description);

  await dialog.getByLabel(/priority/i)
    .selectOption(priority);

  const responsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname ===
        "/api/issues" &&
      response.request().method() === "POST"
  );

  await dialog.getByRole("button", {
    name: "Create Issue",
    exact: true,
  }).click();

  const response = await responsePromise;

  expect(response.status()).toBe(201);

  const body = await response.json();

  await expect(dialog).toBeHidden();

  return body.issue;
}

test.describe("Issues E2E", () => {
  test("B01: creates an issue with default status and priority", async ({
    authenticatedPage: page,
    db,
    account,
  }) => {
    await openIssues(page);

    const issue = await createIssueThroughUI(
      page,
      {
        title: "E2E Login Error",
        description: "Unable to sign in.",
      }
    );

    const row = page.getByRole("row").filter({
      hasText: "E2E Login Error",
    });

    await expect(row).toBeVisible();

    await expect(
      row.getByText("Open", { exact: true })
    ).toBeVisible();

    await expect(
      row.getByText("Medium", { exact: true })
    ).toBeVisible();

    const storedIssue = await db.issue.findUnique({
      where: {
        id: issue.id,
      },
    });

    expect(storedIssue).toMatchObject({
      userId: account.id,
      title: "E2E Login Error",
      status: "OPEN",
      priority: "MEDIUM",
    });
  });

  test("B02: rejects an empty issue title", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    await openIssues(page);

    await page.getByRole("button", {
      name: "Create Issue",
      exact: true,
    }).click();

    const dialog = page.getByRole("dialog", {
      name: "Create Issue",
    });

    await dialog.getByRole("button", {
      name: "Create Issue",
      exact: true,
    }).click();

    await expect(
      dialog.getByText("Title is required", {
        exact: true,
      })
    ).toBeVisible();

    expect(
      await db.issue.count({
        where: {
          userId: account.id,
        },
      })
    ).toBe(0);
  });

  test("views the correct issue details", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    await db.issue.create({
      data: {
        userId: account.id,
        title: "View Test Issue",
        description: "Complete issue description.",
        priority: "HIGH",
      },
    });

    await openIssues(page);

    await page.getByRole("button", {
      name: "View View Test Issue",
      exact: true,
    }).click();

    const dialog = page.getByRole("dialog", {
      name: "Issue Details",
    });

    await expect(
      dialog.getByText("View Test Issue", {
        exact: true,
      })
    ).toBeVisible();

    await expect(
      dialog.getByText(
        "Complete issue description."
      )
    ).toBeVisible();

    await expect(
      dialog.getByText("High", {
        exact: true,
      })
    ).toBeVisible();

    await dialog.getByRole("button", {
      name: "Close",
      exact: true,
    }).click();

    await expect(dialog).toBeHidden();
  });

  test("B05: updates issue details and persists them", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    const issue = await db.issue.create({
      data: {
        userId: account.id,
        title: "Original Issue",
        description: "Original description",
        priority: "MEDIUM",
        status: "OPEN",
      },
    });

    await openIssues(page);

    await page.getByRole("button", {
      name: "Edit Original Issue",
      exact: true,
    }).click();

    const dialog = page.getByRole("dialog", {
      name: "Edit Issue",
    });

    await expect(
      dialog.getByLabel(/title/i)
    ).toHaveValue("Original Issue");

    await dialog.getByLabel(/title/i)
      .fill("Updated Issue");

    await dialog.getByLabel(/status/i)
      .selectOption("RESOLVED");

    await dialog.getByLabel(/priority/i)
      .selectOption("HIGH");

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith(
          `/api/issues/${issue.id}`
        ) &&
        response.request().method() === "PATCH"
    );

    await dialog.getByRole("button", {
      name: "Save Changes",
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(200);

    expect(
      response.request().postDataJSON()
    ).toEqual({
      title: "Updated Issue",
      status: "RESOLVED",
      priority: "HIGH",
    });

    await expect(dialog).toBeHidden();

    const row = page.getByRole("row").filter({
      hasText: "Updated Issue",
    });

    await expect(row).toBeVisible();

    await expect(
      row.getByText("Resolved", {
        exact: true,
      })
    ).toBeVisible();

    const storedIssue = await db.issue.findUnique({
      where: {
        id: issue.id,
      },
    });

    expect(storedIssue).toMatchObject({
      title: "Updated Issue",
      description: "Original description",
      status: "RESOLVED",
      priority: "HIGH",
    });

    await page.reload();

    await expect(
      page.getByRole("button", {
        name: "View Updated Issue",
      })
    ).toBeVisible();
  });

  test("cancels deletion without modifying data", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    const issue = await db.issue.create({
      data: {
        userId: account.id,
        title: "Keep This Issue",
      },
    });

    await openIssues(page);

    await page.getByRole("button", {
      name: "Delete Keep This Issue",
    }).click();

    const dialog = page.getByRole("dialog", {
      name: "Delete Issue",
    });

    await dialog.getByRole("button", {
      name: "Cancel",
    }).click();

    await expect(dialog).toBeHidden();

    expect(
      await db.issue.findUnique({
        where: {
          id: issue.id,
        },
      })
    ).not.toBeNull();

    await expect(
      page.getByRole("button", {
        name: "View Keep This Issue",
      })
    ).toBeVisible();
  });

  test("B05: deletes an issue after confirmation", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    const issue = await db.issue.create({
      data: {
        userId: account.id,
        title: "Delete Test Issue",
      },
    });

    await openIssues(page);

    await page.getByRole("button", {
      name: "Delete Delete Test Issue",
    }).click();

    const dialog = page.getByRole("dialog", {
      name: "Delete Issue",
    });

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith(
          `/api/issues/${issue.id}`
        ) &&
        response.request().method() === "DELETE"
    );

    await dialog.getByRole("button", {
      name: "Delete Issue",
      exact: true,
    }).click();

    const response = await responsePromise;

    expect(response.status()).toBe(204);

    await expect(dialog).toBeHidden();

    await expect(
      page.getByText("Issue deleted successfully.")
    ).toBeVisible();

    await expect(
      page.getByText("No issues yet")
    ).toBeVisible();

    expect(
      await db.issue.findUnique({
        where: {
          id: issue.id,
        },
      })
    ).toBeNull();
  });

  test("B04: searches issues case-insensitively", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    await db.issue.createMany({
      data: [
        {
          userId: account.id,
          title: "Login Error",
        },
        {
          userId: account.id,
          title: "Login Validation",
        },
        {
          userId: account.id,
          title: "Dashboard Layout",
        },
      ],
    });

    const table = await openIssues(page);

    await expect(
      table.getByText("Dashboard Layout")
    ).toBeVisible();

    await page.getByRole("searchbox")
      .fill("LOGIN");

    await expect(page).toHaveURL(
      /[?&]search=LOGIN/
    );

    await expect(
      table.getByText("Login Error")
    ).toBeVisible();

    await expect(
      table.getByText("Login Validation")
    ).toBeVisible();

    await expect(
      table.getByText("Dashboard Layout")
    ).toHaveCount(0);
  });

  test("B04: combines status and priority filters", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    await db.issue.createMany({
      data: [
        {
          userId: account.id,
          title: "Resolved High Issue",
          status: "RESOLVED",
          priority: "HIGH",
        },
        {
          userId: account.id,
          title: "Resolved Low Issue",
          status: "RESOLVED",
          priority: "LOW",
        },
        {
          userId: account.id,
          title: "Open High Issue",
          status: "OPEN",
          priority: "HIGH",
        },
      ],
    });

    const table = await openIssues(page);

    await page.getByRole("combobox", {
      name: "Status",
      exact: true,
    }).selectOption("RESOLVED");

    await expect(page).toHaveURL(
      /[?&]status=RESOLVED/
    );

    await page.getByRole("combobox", {
      name: "Priority",
      exact: true,
    }).selectOption("HIGH");

    await expect(page).toHaveURL(
      /[?&]priority=HIGH/
    );

    await expect(
      table.getByText("Resolved High Issue")
    ).toBeVisible();

    await expect(
      table.getByText("Resolved Low Issue")
    ).toHaveCount(0);

    await expect(
      table.getByText("Open High Issue")
    ).toHaveCount(0);

    await page.getByRole("button", {
      name: "Clear filters",
    }).click();

    await expect(
      table.getByText("Resolved Low Issue")
    ).toBeVisible();

    await expect(
      table.getByText("Open High Issue")
    ).toBeVisible();
  });

  test("B04: paginates issues correctly", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    await db.issue.createMany({
      data: Array.from(
        { length: 12 },
        (_, index) => ({
          userId: account.id,
          title: `Pagination Issue ${index + 1}`,
          createdAt: new Date(
            Date.now() + index * 1000
          ),
        })
      ),
    });

    const table = await openIssues(page);

    await expect(
      table.getByRole("row")
    ).toHaveCount(11);

    const previous = page.getByRole("button", {
      name: "Previous",
      exact: true,
    });

    const next = page.getByRole("button", {
      name: "Next",
      exact: true,
    });

    await expect(previous).toBeDisabled();

    await next.click();

    await expect(page).toHaveURL(
      /[?&]page=2/
    );

    await expect(
      table.getByRole("row")
    ).toHaveCount(3);

    await expect(next).toBeDisabled();

    await previous.click();

    await expect(
      table.getByRole("row")
    ).toHaveCount(11);
  });

  test("preserves search and filters after refresh", async ({
    authenticatedPage: page,
    account,
    db,
  }) => {
    await db.issue.create({
      data: {
        userId: account.id,
        title: "Login Filter Test",
        status: "OPEN",
        priority: "HIGH",
      },
    });

    await page.goto(
      "/issues?search=Login&status=OPEN&priority=HIGH"
    );

    await expect(
      page.getByRole("searchbox")
    ).toHaveValue("Login");

    await page.reload();

    await expect(
      page.getByRole("searchbox")
    ).toHaveValue("Login");

    await expect(
      page.getByRole("combobox", {
        name: "Status",
      })
    ).toHaveValue("OPEN");

    await expect(
      page.getByRole("combobox", {
        name: "Priority",
      })
    ).toHaveValue("HIGH");

    await expect(
      page.getByRole("table").getByText(
        "Login Filter Test"
      )
    ).toBeVisible();
  });
});