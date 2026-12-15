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

const { registerAccount, replace } = vi.hoisted(() => ({
  registerAccount: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/features/auth/auth.api", () => ({
  registerAccount,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

import RegisterForm from "@/features/auth/components/RegisterForm";

function renderForm() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <RegisterForm />
    </QueryClientProvider>
  );
}

async function fillForm(user) {
  await user.type(
    screen.getByLabelText(/full name/i),
    "Ali Khan"
  );

  await user.type(
    screen.getByLabelText(/email address/i),
    "ali@example.com"
  );

  await user.type(
    screen.getByLabelText(/^password/i, {
      selector: "input",
    }),
    "SecurePassword123"
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  registerAccount.mockResolvedValue({
    user: {
      id: "user-1",
      name: "Ali Khan",
      email: "ali@example.com",
    },
  });
});

describe("Registration form", () => {
  it("renders all required fields", () => {
    renderForm();

    expect(screen.getByLabelText(/full name/i))
      .toBeInTheDocument();

    expect(screen.getByLabelText(/email address/i))
      .toBeInTheDocument();

    expect(
      screen.getByLabelText(/^password/i, {
        selector: "input",
      })
    ).toBeInTheDocument();
  });

  it("rejects empty submissions", async () => {
    const user = userEvent.setup();

    renderForm();

    await user.click(
      screen.getByRole("button", {
        name: "Create account",
      })
    );

    expect((await screen.findAllByRole("alert")).length)
      .toBeGreaterThan(0);

    expect(registerAccount).not.toHaveBeenCalled();
  });

  it("B07: submits valid details and redirects to login", async () => {
    const user = userEvent.setup();

    renderForm();

    await fillForm(user);

    await user.click(
      screen.getByRole("button", {
        name: "Create account",
      })
    );

  await waitFor(() => {
  expect(registerAccount).toHaveBeenCalledExactlyOnceWith(
    {
      name: "Ali Khan",
      email: "ali@example.com",
      password: "SecurePassword123",
    },
    expect.objectContaining({
      client: expect.any(QueryClient),
    })
  );

  expect(replace).toHaveBeenCalledWith(
    "/login?registered=1"
  );
});
  });

  it("B08: displays duplicate email errors", async () => {
    registerAccount.mockRejectedValueOnce(
      new Error(
        "An account with this email already exists"
      )
    );

    const user = userEvent.setup();

    renderForm();

    await fillForm(user);

    await user.click(
      screen.getByRole("button", {
        name: "Create account",
      })
    );

    expect(await screen.findByRole("alert"))
      .toHaveTextContent(
        "An account with this email already exists"
      );

    expect(replace).not.toHaveBeenCalled();
  });

  it("disables submission while registration is pending", async () => {
    let resolveRequest;

    registerAccount.mockImplementationOnce(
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
        name: "Create account",
      })
    );

    expect(
      await screen.findByRole("button", {
        name: "Creating account...",
      })
    ).toBeDisabled();

    resolveRequest({ user: { id: "user-1" } });

    await waitFor(() => {
      expect(replace).toHaveBeenCalled();
    });
  });
});