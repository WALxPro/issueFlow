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
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

const { logoutAccount, replace, refresh } =
  vi.hoisted(() => ({
    logoutAccount: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }));

vi.mock("@/features/auth/auth.api", () => ({
  logoutAccount,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace,
    refresh,
  }),
}));

import LogoutButton from "@/features/auth/components/LogoutButton";

function renderLogoutButton() {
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

  queryClient.setQueryData(
    ["auth", "current-user"],
    {
      user: {
        id: "user-123",
        name: "Ali Khan",
        email: "ali@example.com",
      },
    }
  );

  queryClient.setQueryData(
    ["issues"],
    [
      {
        id: "issue-123",
        title: "Private issue",
      },
    ]
  );

  queryClient.setQueryData(
    ["issues", "stats"],
    {
      total: 1,
      open: 1,
    }
  );

  render(
    <QueryClientProvider client={queryClient}>
      <LogoutButton />
    </QueryClientProvider>
  );

  return queryClient;
}

beforeEach(() => {
  vi.resetAllMocks();

  logoutAccount.mockResolvedValue(null);
});

describe("Logout button", () => {
  it("renders the logout button", () => {
    renderLogoutButton();

    expect(
      screen.getByRole("button", {
        name: "Logout",
      })
    ).toBeInTheDocument();
  });

  it("B11: calls the logout API", async () => {
    const user = userEvent.setup();

    renderLogoutButton();

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    await waitFor(() => {
      expect(logoutAccount)
        .toHaveBeenCalledOnce();
    });
  });

  it("B16: clears private query data after successful logout", async () => {
    const user = userEvent.setup();

    const queryClient = renderLogoutButton();

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    await waitFor(() => {
      expect(
        queryClient.getQueryData(
          ["auth", "current-user"]
        )
      ).toBeUndefined();

      expect(
        queryClient.getQueryData(["issues"])
      ).toBeUndefined();

      expect(
        queryClient.getQueryData(
          ["issues", "stats"]
        )
      ).toBeUndefined();

      expect(
        queryClient.getQueryCache().getAll()
      ).toHaveLength(0);
    });
  });

  it("B16: cancels pending queries before clearing cache", async () => {
    const user = userEvent.setup();

    const queryClient = renderLogoutButton();

    const cancelQueries = vi.spyOn(
      queryClient,
      "cancelQueries"
    );

    const clear = vi.spyOn(
      queryClient,
      "clear"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    await waitFor(() => {
      expect(cancelQueries)
        .toHaveBeenCalledOnce();

      expect(clear)
        .toHaveBeenCalledOnce();

      expect(cancelQueries)
        .toHaveBeenCalledBefore(clear);
    });
  });

  it("redirects to login after successful logout", async () => {
    const user = userEvent.setup();

    renderLogoutButton();

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    await waitFor(() => {
      expect(replace)
        .toHaveBeenCalledExactlyOnceWith(
          "/login"
        );

      expect(refresh)
        .toHaveBeenCalledOnce();
    });
  });

  it("disables the button while logout is pending", async () => {
    let resolveRequest;

    logoutAccount.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        })
    );

    const user = userEvent.setup();

    renderLogoutButton();

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    expect(
      await screen.findByRole("button", {
        name: "Logging out...",
      })
    ).toBeDisabled();

    expect(replace).not.toHaveBeenCalled();

    resolveRequest(null);

    await waitFor(() => {
      expect(replace)
        .toHaveBeenCalledExactlyOnceWith(
          "/login"
        );
    });
  });

  it("displays an error when logout fails", async () => {
    logoutAccount.mockRejectedValueOnce(
      new Error(
        "Unable to logout. Please try again."
      )
    );

    const user = userEvent.setup();

    renderLogoutButton();

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to logout. Please try again."
    );

    expect(replace).not.toHaveBeenCalled();

    expect(refresh).not.toHaveBeenCalled();
  });

  it("preserves cached data when logout fails", async () => {
    logoutAccount.mockRejectedValueOnce(
      new Error("Logout failed")
    );

    const user = userEvent.setup();

    const queryClient = renderLogoutButton();

    await user.click(
      screen.getByRole("button", {
        name: "Logout",
      })
    );

    await screen.findByRole("alert");

    expect(
      queryClient.getQueryData(["issues"])
    ).toBeDefined();

    expect(
      queryClient.getQueryData(
        ["auth", "current-user"]
      )
    ).toBeDefined();

    expect(replace).not.toHaveBeenCalled();

    expect(refresh).not.toHaveBeenCalled();
  });
});