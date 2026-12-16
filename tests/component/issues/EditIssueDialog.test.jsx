import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  beforeAll,
  afterAll,
  waitFor as unusedWaitFor,
} from "vitest";

import {
  render,
  screen,
  waitFor,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

const {
  getIssueById,
  updateIssue,
} = vi.hoisted(() => ({
  getIssueById: vi.fn(),
  updateIssue: vi.fn(),
}));

vi.mock("@/features/issues/issue.api", () => ({
  getIssueById,
  updateIssue,
}));

import EditIssueDialog from "@/features/issues/components/EditIssueDialog";

const prototype = HTMLDialogElement.prototype;

const originalShowModal =
  Object.getOwnPropertyDescriptor(
    prototype,
    "showModal"
  );

const originalClose =
  Object.getOwnPropertyDescriptor(
    prototype,
    "close"
  );

beforeAll(() => {
  Object.defineProperty(prototype, "showModal", {
    configurable: true,
    writable: true,
    value() {
      this.setAttribute("open", "");
    },
  });

  Object.defineProperty(prototype, "close", {
    configurable: true,
    writable: true,
    value() {
      this.removeAttribute("open");
    },
  });
});

afterAll(() => {
  if (originalShowModal) {
    Object.defineProperty(
      prototype,
      "showModal",
      originalShowModal
    );
  } else {
    delete prototype.showModal;
  }

  if (originalClose) {
    Object.defineProperty(
      prototype,
      "close",
      originalClose
    );
  } else {
    delete prototype.close;
  }
});

const issue = {
  id: "issue-123",
  title: "Original title",
  description: "Original description",
  status: "OPEN",
  priority: "HIGH",
  createdAt: "2026-12-15T12:00:00.000Z",
  updatedAt: "2026-12-15T12:00:00.000Z",
};

beforeEach(() => {
  vi.resetAllMocks();

  getIssueById.mockResolvedValue({
    issue,
  });

  updateIssue.mockImplementation(
    async (_, data) => ({
      issue: {
        ...issue,
        ...data,
      },
    })
  );
});

function renderDialog() {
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

  const onClose = vi.fn();
  const onSuccess = vi.fn();

  const result = render(
    <QueryClientProvider client={queryClient}>
      <EditIssueDialog
        issueId={issue.id}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </QueryClientProvider>
  );

  return {
    ...result,
    queryClient,
    onClose,
    onSuccess,
  };
}

describe("Edit issue dialog", () => {
  it("loads existing issue values", async () => {
    renderDialog();

    expect(
      await screen.findByRole("textbox", {
        name: /title/i,
      })
    ).toHaveValue("Original title");

    expect(
      screen.getByRole("textbox", {
        name: /description/i,
      })
    ).toHaveValue("Original description");

    expect(
      screen.getByRole("combobox", {
        name: /status/i,
      })
    ).toHaveValue("OPEN");

    expect(
      screen.getByRole("combobox", {
        name: /priority/i,
      })
    ).toHaveValue("HIGH");
  });

  it("displays loading while fetching issue details", () => {
    getIssueById.mockImplementation(
      () => new Promise(() => {})
    );

    renderDialog();

    expect(
      screen.getByText("Loading issue...")
    ).toBeInTheDocument();
  });

  it("displays errors and allows retry", async () => {
    getIssueById.mockRejectedValueOnce(
      new Error("Unable to load issue")
    );

    const user = userEvent.setup();

    renderDialog();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to load issue"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Retry",
      })
    );

    expect(
      await screen.findByRole("textbox", {
        name: /title/i,
      })
    ).toHaveValue("Original title");
  });

  it("disables saving when no fields have changed", async () => {
    renderDialog();

    expect(
      await screen.findByRole("button", {
        name: "Save Changes",
      })
    ).toBeDisabled();
  });

  it("submits only the changed status", async () => {
    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    await user.selectOptions(
      await screen.findByRole("combobox", {
        name: /status/i,
      }),
      "RESOLVED"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(
      updateIssue
    ).toHaveBeenCalledExactlyOnceWith(
      "issue-123",
      { status: "RESOLVED" }
    );
  });

  it("submits changed title and priority", async () => {
    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    const title =
      await screen.findByRole("textbox", {
        name: /title/i,
      });

    await user.clear(title);

    await user.type(title, "New title");

    await user.selectOptions(
      screen.getByRole("combobox", {
        name: /priority/i,
      }),
      "LOW"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(updateIssue).toHaveBeenCalledWith(
      "issue-123",
      {
        title: "New title",
        priority: "LOW",
      }
    );
  });

  it("rejects an empty title", async () => {
    const user = userEvent.setup();

    renderDialog();

    await user.clear(
      await screen.findByRole("textbox", {
        name: /title/i,
      })
    );

    await user.click(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    );

    expect(
      await screen.findByText("Title is required")
    ).toBeInTheDocument();

    expect(updateIssue)
      .not.toHaveBeenCalled();
  });

  it("allows clearing the description", async () => {
    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    await user.clear(
      await screen.findByRole("textbox", {
        name: /description/i,
      })
    );

    await user.click(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(updateIssue).toHaveBeenCalledWith(
      "issue-123",
      { description: "" }
    );
  });

  it("cancels without calling the update API", async () => {
  const user = userEvent.setup();

  const { onClose } = renderDialog();

  // Wait until the actual edit form has loaded.
  await screen.findByRole("textbox", {
    name: /title/i,
  });

  await user.click(
    screen.getByRole("button", {
      name: "Cancel",
      exact: true,
    })
  );

  expect(onClose).toHaveBeenCalledOnce();

  expect(updateIssue).not.toHaveBeenCalled();
});

  it("preserves form values after API failure", async () => {
    updateIssue.mockRejectedValueOnce(
      new Error("Unable to update issue")
    );

    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    const title =
      await screen.findByRole("textbox", {
        name: /title/i,
      });

    await user.clear(title);

    await user.type(title, "New title");

    await user.click(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to update issue"
    );

    expect(title).toHaveValue("New title");

    expect(onSuccess)
      .not.toHaveBeenCalled();
  });

  it("disables submission and dismissal while pending", async () => {
    let resolveRequest;

    updateIssue.mockImplementationOnce(
      () => new Promise((resolve) => {
        resolveRequest = resolve;
      })
    );

    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    await user.selectOptions(
      await screen.findByRole("combobox", {
        name: /status/i,
      }),
      "RESOLVED"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    );

    try {
      expect(
        await screen.findByRole("button", {
          name: "Saving...",
        })
      ).toBeDisabled();

      expect(
        screen.getByRole("button", {
          name: "Cancel",
        })
      ).toBeDisabled();

      expect(
        screen.getByRole("button", {
          name: "Close modal",
        })
      ).toBeDisabled();
    } finally {
      await act(async () => {
        resolveRequest?.({
          issue: {
            ...issue,
            status: "RESOLVED",
          },
        });
      });
    }

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });
  });

  it("B05: synchronizes detail and list caches", async () => {
    const user = userEvent.setup();

    const {
      queryClient,
      onSuccess,
    } = renderDialog();

    const listKey = [
      "issues",
      "list",
      { page: 1 },
    ];

    const detailKey = [
      "issues",
      "detail",
      issue.id,
    ];

    queryClient.setQueryData(listKey, {
      issues: [issue],
    });

    await user.selectOptions(
      await screen.findByRole("combobox", {
        name: /status/i,
      }),
      "RESOLVED"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Save Changes",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(
      queryClient.getQueryData(detailKey).issue
        .status
    ).toBe("RESOLVED");

    expect(
      queryClient.getQueryState(listKey)
        .isInvalidated
    ).toBe(true);
  });
});