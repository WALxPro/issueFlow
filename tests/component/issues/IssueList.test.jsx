import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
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

const { getIssues, replace, navigation } = vi.hoisted(() => ({
  getIssues: vi.fn(),
  replace: vi.fn(),
  navigation: {
    query: "",
  },
}));

vi.mock("@/features/issues/issue.api", () => ({
  getIssues,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/issues",
  useSearchParams: () =>
    new URLSearchParams(navigation.query),
}));

import IssueList from "@/features/issues/components/IssueList";

const issue = {
  id: "issue-123",
  title: "First Test Issue",
  description: "Testing issue creation",
  status: "OPEN",
  priority: "MEDIUM",
  createdAt: "2026-12-15T19:13:23.991Z",
  updatedAt: "2026-12-15T19:13:23.991Z",
};

const defaultResponse = {
  issues: [issue],
  pagination: {
    page: 1,
    limit: 10,
    total: 1,
    totalPages: 1,
  },
};

function renderIssueList() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  function Wrapper() {
    return (
      <QueryClientProvider client={queryClient}>
        <IssueList />
      </QueryClientProvider>
    );
  }

  const result = render(<Wrapper />);

  return {
    queryClient,
    rerender: () => result.rerender(<Wrapper />),
  };
}

function getNavigationParams() {
  const url = replace.mock.lastCall[0];

  return new URL(
    url,
    "http://localhost:3000"
  ).searchParams;
}

beforeEach(() => {
  vi.resetAllMocks();

  navigation.query = "";

  getIssues.mockResolvedValue(defaultResponse);
});

describe("Issue list", () => {
  it("fetches and displays authenticated issues", async () => {
    renderIssueList();

    expect(
      await screen.findByText("First Test Issue")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("table")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Open", {
        selector: "span[data-variant]",
      })
    ).toHaveAttribute("data-variant", "info");

    expect(
      screen.getByText("Medium", {
        selector: "span[data-variant]",
      })
    ).toHaveAttribute("data-variant", "warning");
  });

  it("passes an abort signal to the API", async () => {
    renderIssueList();

    await screen.findByText("First Test Issue");

    expect(
      getIssues.mock.calls[0][1].signal
    ).toBeInstanceOf(AbortSignal);
  });

  it("displays loading while fetching", () => {
    getIssues.mockImplementation(
      () => new Promise(() => {})
    );

    renderIssueList();

    expect(
      screen.getByText("Loading issues...")
    ).toBeInTheDocument();
  });

  it("displays an empty workspace", async () => {
    getIssues.mockResolvedValueOnce({
      issues: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
    });

    renderIssueList();

    expect(
      await screen.findByText("No issues yet")
    ).toBeInTheDocument();
  });

  it("displays API errors and allows retry", async () => {
    getIssues.mockRejectedValueOnce(
      new Error("Unable to load issues")
    );

    const user = userEvent.setup();

    renderIssueList();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Unable to load issues");

    await user.click(
      screen.getByRole("button", {
        name: "Retry",
      })
    );

    expect(
      await screen.findByText("First Test Issue")
    ).toBeInTheDocument();
  });

  it("B04: reads filters and pagination from the URL", async () => {
    navigation.query =
      "search=login&status=OPEN&priority=HIGH&page=2&limit=5";

    renderIssueList();

    await waitFor(() => {
      expect(
        getIssues.mock.calls[0][0]
      ).toEqual({
        search: "login",
        status: "OPEN",
        priority: "HIGH",
        page: 2,
        limit: 5,
      });
    });

    expect(
      screen.getByRole("searchbox")
    ).toHaveValue("login");

    expect(
      screen.getByRole("combobox", {
        name: "Status",
      })
    ).toHaveValue("OPEN");
  });

  it("B04: debounces search and resets pagination", async () => {
    navigation.query = "page=3";

    const user = userEvent.setup();

    renderIssueList();

    await user.type(
      screen.getByRole("searchbox"),
      "login"
    );

    expect(replace).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(replace).toHaveBeenCalledOnce();
    });

    const params = getNavigationParams();

    expect(params.get("search")).toBe("login");

    expect(
      params.get("page") ?? "1"
    ).toBe("1");
  });

  it("B04: changes status filter and resets pagination", async () => {
    navigation.query = "page=3";

    const user = userEvent.setup();

    renderIssueList();

    await user.selectOptions(
      screen.getByRole("combobox", {
        name: "Status",
      }),
      "RESOLVED"
    );

    const params = getNavigationParams();

    expect(params.get("status")).toBe("RESOLVED");

    expect(
      params.get("page") ?? "1"
    ).toBe("1");
  });

  it("B04: changes priority while preserving status", async () => {
    navigation.query = "status=OPEN";

    const user = userEvent.setup();

    renderIssueList();

    await user.selectOptions(
      screen.getByRole("combobox", {
        name: "Priority",
      }),
      "HIGH"
    );

    const params = getNavigationParams();

    expect(params.get("status")).toBe("OPEN");
    expect(params.get("priority")).toBe("HIGH");
  });

  it("clears search and filters", async () => {
    navigation.query =
      "search=login&status=OPEN&priority=HIGH&page=3";

    const user = userEvent.setup();

    renderIssueList();

    await user.click(
      screen.getByRole("button", {
        name: "Clear filters",
      })
    );

    const params = getNavigationParams();

    expect(params.has("search")).toBe(false);
    expect(params.has("status")).toBe(false);
    expect(params.has("priority")).toBe(false);

    expect(
      params.get("page") ?? "1"
    ).toBe("1");
  });

  it("displays a filtered empty state", async () => {
    navigation.query = "search=nonexistent";

    getIssues.mockResolvedValueOnce({
      issues: [],
      pagination: {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
    });

    renderIssueList();

    expect(
      await screen.findByText("No matching issues")
    ).toBeInTheDocument();
  });

  it("B04: requests the next page while preserving filters", async () => {
    navigation.query = "status=OPEN";

    getIssues.mockResolvedValueOnce({
      issues: [issue],
      pagination: {
        page: 1,
        limit: 10,
        total: 25,
        totalPages: 3,
      },
    });

    const user = userEvent.setup();

    renderIssueList();

    await user.click(
      await screen.findByRole("button", {
        name: "Next",
      })
    );

    const params = getNavigationParams();

    expect(params.get("page")).toBe("2");
    expect(params.get("status")).toBe("OPEN");
  });

  it("refetches when URL filters change", async () => {
    const { rerender } = renderIssueList();

    await screen.findByText("First Test Issue");

    navigation.query = "status=RESOLVED";

    rerender();

    await waitFor(() => {
      expect(
        getIssues.mock.lastCall[0]
      ).toEqual({
        search: "",
        status: "RESOLVED",
        page: 1,
        limit: 10,
      });
    });
  });

  it("refetches after issue cache invalidation", async () => {
    const { queryClient } = renderIssueList();

    await screen.findByText("First Test Issue");

    getIssues.mockResolvedValue({
      issues: [
        issue,
        {
          ...issue,
          id: "issue-456",
          title: "Newly Created Issue",
        },
      ],
      pagination: {
        page: 1,
        limit: 10,
        total: 2,
        totalPages: 1,
      },
    });

    await act(async () => {
      await queryClient.invalidateQueries({
        queryKey: ["issues"],
      });
    });

    expect(
      await screen.findByText("Newly Created Issue")
    ).toBeInTheDocument();
  });

  it("handles invalid URL filters using safe defaults", async () => {
    navigation.query = "page=0&priority=INVALID";

    renderIssueList();

    await waitFor(() => {
      expect(
        getIssues.mock.calls[0][0]
      ).toEqual({
        search: "",
        page: 1,
        limit: 10,
      });
    });
  });
});