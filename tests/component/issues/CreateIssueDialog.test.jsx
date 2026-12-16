import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  beforeAll,
  afterAll,
} from "vitest";

import {
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

const { createIssue } = vi.hoisted(() => ({
  createIssue: vi.fn(),
}));

vi.mock("@/features/issues/issue.api", () => ({
  createIssue,
}));

import CreateIssueDialog from "@/features/issues/components/CreateIssueDialog";

const originalShowModal = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "showModal"
);

const originalClose = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "close"
);

beforeAll(() => {
  Object.defineProperty(
    HTMLDialogElement.prototype,
    "showModal",
    {
      configurable: true,
      writable: true,
      value: function () {
        this.setAttribute("open", "");
      },
    }
  );

  Object.defineProperty(
    HTMLDialogElement.prototype,
    "close",
    {
      configurable: true,
      writable: true,
      value: function () {
        this.removeAttribute("open");
      },
    }
  );
});

afterAll(() => {
  if (originalShowModal) {
    Object.defineProperty(
      HTMLDialogElement.prototype,
      "showModal",
      originalShowModal
    );
  } else {
    delete HTMLDialogElement.prototype.showModal;
  }

  if (originalClose) {
    Object.defineProperty(
      HTMLDialogElement.prototype,
      "close",
      originalClose
    );
  } else {
    delete HTMLDialogElement.prototype.close;
  }
});

beforeEach(() => {
  vi.resetAllMocks();

  createIssue.mockResolvedValue({
    issue: {
      id: "issue-123",
      title: "Login button not working",
      description: null,
      priority: "MEDIUM",
      status: "OPEN",
    },
  });
});

function renderCreateIssueDialog() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <CreateIssueDialog />
    </QueryClientProvider>
  );

  return queryClient;
}

async function openDialog(user) {
  await user.click(
    screen.getByRole("button", {
      name: "Create Issue",
    })
  );

  return within(
    await screen.findByRole("dialog", {
      name: "Create Issue",
    })
  );
}

describe("Create issue dialog", () => {
  it("renders the create issue button", () => {
    renderCreateIssueDialog();

    expect(
      screen.getByRole("button", {
        name: "Create Issue",
      })
    ).toBeInTheDocument();
  });

  it("opens the issue creation modal", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    expect(
      dialog.getByLabelText(/title/i)
    ).toBeInTheDocument();

    expect(
      dialog.getByLabelText(/description/i)
    ).toBeInTheDocument();

    expect(
      dialog.getByLabelText(/priority/i)
    ).toBeInTheDocument();
  });

  it("B01: defaults priority to medium", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    expect(
      dialog.getByLabelText(/priority/i)
    ).toHaveValue("MEDIUM");
  });

  it("B01: submits a valid issue without client-controlled ownership or status", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "Login button not working"
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    await waitFor(() => {
      expect(createIssue).toHaveBeenCalledOnce();

      expect(createIssue.mock.calls[0][0]).toEqual({
        title: "Login button not working",
        description: "",
        priority: "MEDIUM",
      });
    });
  });

  it("submits description and selected priority", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "Application crash"
    );

    await user.type(
      dialog.getByLabelText(/description/i),
      "Application crashes after login"
    );

    await user.selectOptions(
      dialog.getByLabelText(/priority/i),
      "HIGH"
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    await waitFor(() => {
      expect(createIssue.mock.calls[0][0]).toEqual({
        title: "Application crash",
        description: "Application crashes after login",
        priority: "HIGH",
      });
    });
  });

  it("B02: rejects an empty title", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    expect(
      await dialog.findByText("Title is required")
    ).toBeInTheDocument();

    expect(createIssue).not.toHaveBeenCalled();
  });

  it("B02: rejects a whitespace-only title", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "   "
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    expect(
      await dialog.findByText("Title is required")
    ).toBeInTheDocument();

    expect(createIssue).not.toHaveBeenCalled();
  });

  it("B02: rejects a title exceeding 120 characters", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "a".repeat(121)
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    expect(
      await dialog.findByText(
        "Title must not exceed 120 characters"
      )
    ).toBeInTheDocument();

    expect(createIssue).not.toHaveBeenCalled();
  });

  it("closes the modal when cancel is clicked", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.click(
      dialog.getByRole("button", {
        name: "Cancel",
      })
    );

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(createIssue).not.toHaveBeenCalled();
  });

  it("closes the modal and displays success after creation", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "Test issue"
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    expect(
      await screen.findByText(
        "Issue created successfully."
      )
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();
  });

  it("invalidates issue lists after successful creation", async () => {
    const user = userEvent.setup();

    const queryClient = renderCreateIssueDialog();

    const invalidateQueries = vi.spyOn(
      queryClient,
      "invalidateQueries"
    );

    const dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "Test issue"
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    await waitFor(() => {
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ["issues", "list"],
      });
    });
  });

  it("disables submission and dismissal while creating an issue", async () => {
    let resolveRequest;

    createIssue.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        })
    );

    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "Test issue"
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    expect(
      await dialog.findByRole("button", {
        name: "Creating...",
      })
    ).toBeDisabled();

    expect(
      dialog.getByRole("button", {
        name: "Cancel",
      })
    ).toBeDisabled();

    expect(
      dialog.getByRole("button", {
        name: "Close modal",
      })
    ).toBeDisabled();

    expect(createIssue).toHaveBeenCalledOnce();

    resolveRequest({
      issue: {
        id: "issue-123",
        title: "Test issue",
      },
    });

    await screen.findByText(
      "Issue created successfully."
    );
  });

  it("displays API errors and preserves entered data", async () => {
    createIssue.mockRejectedValueOnce(
      new Error("Unable to create issue")
    );

    const user = userEvent.setup();

    renderCreateIssueDialog();

    const dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "Test issue"
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    expect(
      await dialog.findByText(
        "Unable to create issue"
      )
    ).toBeInTheDocument();

    expect(
      dialog.getByLabelText(/title/i)
    ).toHaveValue("Test issue");

    expect(
      screen.getByRole("dialog")
    ).toBeInTheDocument();

    expect(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    ).toBeEnabled();
  });

  it("opens a fresh form after successful creation", async () => {
    const user = userEvent.setup();

    renderCreateIssueDialog();

    let dialog = await openDialog(user);

    await user.type(
      dialog.getByLabelText(/title/i),
      "Previous issue"
    );

    await user.selectOptions(
      dialog.getByLabelText(/priority/i),
      "HIGH"
    );

    await user.click(
      dialog.getByRole("button", {
        name: "Create Issue",
      })
    );

    await screen.findByText(
      "Issue created successfully."
    );

    dialog = await openDialog(user);

    expect(
      dialog.getByLabelText(/title/i)
    ).toHaveValue("");

    expect(
      dialog.getByLabelText(/description/i)
    ).toHaveValue("");

    expect(
      dialog.getByLabelText(/priority/i)
    ).toHaveValue("MEDIUM");
  });
});