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
  waitFor,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

const { deleteIssue } = vi.hoisted(() => ({
  deleteIssue: vi.fn(),
}));

vi.mock("@/features/issues/issue.api", () => ({
  deleteIssue,
}));

import DeleteIssueDialog from "@/features/issues/components/DeleteIssueDialog";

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
  title: "Login error",
};

beforeEach(() => {
  vi.resetAllMocks();

  deleteIssue.mockResolvedValue(null);
});

function renderDialog(props = {}) {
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
      <DeleteIssueDialog
        issue={issue}
        onClose={onClose}
        onSuccess={onSuccess}
        {...props}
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

describe("Delete issue dialog", () => {
  it("displays a confirmation with the issue title", () => {
    renderDialog();

    expect(
      screen.getByRole("dialog", {
        name: "Delete Issue",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText("Login error")
    ).toBeInTheDocument();
  });

  it("warns that deletion cannot be undone", () => {
    renderDialog();

    expect(
      screen.getByText(/cannot be undone/i)
    ).toBeInTheDocument();
  });

  it("does not delete automatically when opened", () => {
    renderDialog();

    expect(deleteIssue)
      .not.toHaveBeenCalled();
  });

  it("cancels without calling the API", async () => {
    const user = userEvent.setup();

    const { onClose } = renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Cancel",
      })
    );

    expect(onClose).toHaveBeenCalledOnce();

    expect(deleteIssue)
      .not.toHaveBeenCalled();
  });

  it("deletes the selected issue on confirmation", async () => {
    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(
      deleteIssue
    ).toHaveBeenCalledExactlyOnceWith(
      "issue-123"
    );
  });

  it("displays errors without reporting success", async () => {
    deleteIssue.mockRejectedValueOnce(
      new Error("Unable to delete issue")
    );

    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to delete issue"
    );

    expect(onSuccess)
      .not.toHaveBeenCalled();
  });

  it("allows retry after a failed deletion", async () => {
    deleteIssue.mockRejectedValueOnce(
      new Error("Temporary error")
    );

    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    await screen.findByRole("alert");

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(deleteIssue)
      .toHaveBeenCalledTimes(2);
  });

  it("disables duplicate submission and dismissal while pending", async () => {
    let resolveRequest;

    deleteIssue.mockImplementationOnce(
      () => new Promise((resolve) => {
        resolveRequest = resolve;
      })
    );

    const user = userEvent.setup();

    const { onSuccess } = renderDialog();

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    try {
      const deleteButton =
        await screen.findByRole("button", {
          name: "Deleting...",
        });

      expect(deleteButton).toBeDisabled();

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

      await user.click(deleteButton);

      expect(deleteIssue)
        .toHaveBeenCalledOnce();
    } finally {
      await act(async () => {
        resolveRequest?.(null);
      });
    }

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });
  });

  it("B05: invalidates the issue listing after deletion", async () => {
    const user = userEvent.setup();

    const { queryClient, onSuccess } =
      renderDialog();

    const listKey = [
      "issues",
      "list",
      { page: 1 },
    ];

    queryClient.setQueryData(listKey, {
      issues: [issue],
    });

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(
      queryClient.getQueryState(listKey)
        .isInvalidated
    ).toBe(true);
  });

  it("removes deleted issue details from the cache", async () => {
    const user = userEvent.setup();

    const { queryClient, onSuccess } =
      renderDialog();

    const detailKey = [
      "issues",
      "detail",
      issue.id,
    ];

    queryClient.setQueryData(detailKey, {
      issue,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(
      queryClient.getQueryData(detailKey)
    ).toBeUndefined();
  });

  it("invalidates cached dashboard statistics", async () => {
    const user = userEvent.setup();

    const { queryClient, onSuccess } =
      renderDialog();

    const statsKey = ["issues", "stats"];

    queryClient.setQueryData(statsKey, {
      total: 1,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });

    expect(
      queryClient.getQueryState(statsKey)
        .isInvalidated
    ).toBe(true);
  });

  it("preserves cached data when deletion fails", async () => {
    deleteIssue.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    const user = userEvent.setup();

    const { queryClient } = renderDialog();

    const detailKey = [
      "issues",
      "detail",
      issue.id,
    ];

    queryClient.setQueryData(detailKey, {
      issue,
    });

    await user.click(
      screen.getByRole("button", {
        name: "Delete Issue",
      })
    );

    await screen.findByRole("alert");

    expect(
      queryClient.getQueryData(detailKey)
    ).toEqual({ issue });
  });
});