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

const { loginAccount, replace } = vi.hoisted(() => ({
  loginAccount: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/features/auth/auth.api", () => ({
  loginAccount,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

import LoginForm from "@/features/auth/components/LoginForm";

const credentials = {
  email: "ali@example.com",
  password: "SecurePassword123",
};

const safeUser = {
  id: "user-123",
  name: "Ali Khan",
  email: credentials.email,
};

function renderForm(props = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <LoginForm {...props} />
    </QueryClientProvider>
  );
}

async function fillForm(user) {
  await user.type(
    screen.getByLabelText(/email address/i),
    credentials.email
  );

  await user.type(
    screen.getByLabelText(/^password/i, {
      selector: "input",
    }),
    credentials.password
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  loginAccount.mockResolvedValue({
    user: safeUser,
  });
});

describe("Login form", () => {
  it("renders email and password fields", () => {
    renderForm();

    expect(
      screen.getByLabelText(/email address/i)
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(/^password/i, {
        selector: "input",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Sign in",
      })
    ).toBeInTheDocument();
  });

  it("rejects empty submissions", async () => {
    const user = userEvent.setup();

    renderForm();

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      })
    );

    expect(
      (await screen.findAllByRole("alert")).length
    ).toBeGreaterThan(0);

    expect(loginAccount).not.toHaveBeenCalled();
  });

  it("rejects invalid email addresses", async () => {
    const user = userEvent.setup();

    renderForm();

    await user.type(
      screen.getByLabelText(/email address/i),
      "invalid-email"
    );

    await user.type(
      screen.getByLabelText(/^password/i, {
        selector: "input",
      }),
      credentials.password
    );

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toBeInTheDocument();

    expect(loginAccount).not.toHaveBeenCalled();
  });

  it("B09: submits valid credentials and redirects to issues", async () => {
    const user = userEvent.setup();

    renderForm();

    await fillForm(user);

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      })
    );

    await waitFor(() => {
      expect(loginAccount)
        .toHaveBeenCalledExactlyOnceWith(
          credentials,
          expect.objectContaining({
            client: expect.any(QueryClient),
          })
        );

      expect(replace)
        .toHaveBeenCalledWith("/issues");
    });
  });

  it("B10: displays generic invalid credentials error", async () => {
    loginAccount.mockRejectedValueOnce(
      new Error("Invalid email or password")
    );

    const user = userEvent.setup();

    renderForm();

    await fillForm(user);

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Invalid email or password"
    );

    expect(replace).not.toHaveBeenCalled();
  });

  it("B13: displays rate limiting error", async () => {
    loginAccount.mockRejectedValueOnce(
      new Error(
        "Too many requests. Please try again later."
      )
    );

    const user = userEvent.setup();

    renderForm();

    await fillForm(user);

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Too many requests. Please try again later."
    );

    expect(replace).not.toHaveBeenCalled();
  });

  it("disables submission while login is pending", async () => {
    let resolveRequest;

    loginAccount.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        })
    );

    const user = userEvent.setup();

    renderForm();

    await fillForm(user);

    await user.click(
      screen.getByRole("button", {
        name: "Sign in",
      })
    );

    expect(
      await screen.findByRole("button", {
        name: "Signing in...",
      })
    ).toBeDisabled();

    resolveRequest({ user: safeUser });

    await waitFor(() => {
      expect(replace)
        .toHaveBeenCalledWith("/issues");
    });
  });

  it("displays registration success message", () => {
    renderForm({
      registered: true,
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Account created successfully. Please sign in."
    );
  });

  it("provides a link to the registration page", () => {
    renderForm();

    expect(
      screen.getByRole("link", {
        name: "Create account",
      })
    ).toHaveAttribute("href", "/register");
  });
});