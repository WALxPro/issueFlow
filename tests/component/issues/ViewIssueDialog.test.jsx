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

const { getIssueById } = vi.hoisted(() => ({
  getIssueById: vi.fn(),
}));

vi.mock("@/features/issues/issue.api", () => ({
  getIssueById,
}));

import ViewIssueDialog from "@/features/issues/components/ViewIssueDialog";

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
  description: "Unable to login",
  status: "OPEN",
  priority: "HIGH",
  createdAt: "2026-12-15T12:00:00.000Z",
  updatedAt: "2026-12-16T12:00:00.000Z",
};

beforeEach(() => {
  vi.resetAllMocks();

  getIssueById.mockResolvedValue({
    issue,
  });
});

function renderDialog(props = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ViewIssueDialog
        issueId={issue.id}
        onClose={vi.fn()}
        {...props}
      />
    </QueryClientProvider>
  );
}

describe("View issue dialog", () => {
  it("renders issue details inside the modal", async () => {
    renderDialog();

    const dialog = within(
      screen.getByRole("dialog", {
        name: "Issue Details",
      })
    );

    expect(
      await dialog.findByText("Login error")
    ).toBeInTheDocument();

    expect(
      dialog.getByText("Unable to login")
    ).toBeInTheDocument();

    expect(
      dialog.getByText("Open")
    ).toBeInTheDocument();

    expect(
      dialog.getByText("High")
    ).toBeInTheDocument();
  });

  it("fetches the requested issue with an abort signal", async () => {
    renderDialog();

    await screen.findByText("Login error");

    expect(getIssueById).toHaveBeenCalledWith(
      "issue-123",
      {
        signal: expect.any(AbortSignal),
      }
    );
  });

  it("displays a loading state", () => {
    getIssueById.mockImplementation(
      () => new Promise(() => {})
    );

    renderDialog();

    expect(
      screen.getByText("Loading issue...")
    ).toBeInTheDocument();
  });

  it("displays a fallback for missing descriptions", async () => {
    getIssueById.mockResolvedValueOnce({
      issue: {
        ...issue,
        description: null,
      },
    });

    renderDialog();

    expect(
      await screen.findByText(
        "No description provided."
      )
    ).toBeInTheDocument();
  });

  it("displays errors and supports retry", async () => {
    getIssueById.mockRejectedValueOnce(
      new Error("Unable to load issue")
    );

    const user = userEvent.setup();

    renderDialog();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Unable to load issue");

    await user.click(
      screen.getByRole("button", {
        name: "Retry",
      })
    );

    expect(
      await screen.findByText("Login error")
    ).toBeInTheDocument();
  });

  it("requests dismissal when Close is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderDialog({ onClose });

    await user.click(
      screen.getByRole("button", {
        name: "Close",
        exact: true,
      })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("requests dismissal through the modal close button", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderDialog({ onClose });

    await user.click(
      screen.getByRole("button", {
        name: "Close modal",
      })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("displays creation and last updated dates", async () => {
    renderDialog();

    expect(
      await screen.findByText("15 Dec 2026")
    ).toBeInTheDocument();

    expect(
      screen.getByText("16 Dec 2026")
    ).toBeInTheDocument();
  });

  it("cancels pending requests when unmounted", async () => {
    getIssueById.mockImplementation(
      () => new Promise(() => {})
    );

    const { unmount } = renderDialog();

    await waitFor(() => {
      expect(getIssueById)
        .toHaveBeenCalledOnce();
    });

    const signal =
      getIssueById.mock.calls[0][1].signal;

    expect(signal.aborted).toBe(false);

    unmount();

    expect(signal.aborted).toBe(true);
  });

  it("handles missing issue data safely", async () => {
    getIssueById.mockResolvedValueOnce({});

    renderDialog();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Issue details are unavailable."
    );
  });
});