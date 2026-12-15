import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import LoadingState from "@/components/ui/LoadingState";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";

describe("LoadingState", () => {
  it("renders an accessible loading message", () => {
    render(
      <LoadingState message="Loading issues..." />
    );

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Loading issues...");
  });

  it("provides a default loading message", () => {
    render(<LoadingState />);

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Loading...");
  });
});

describe("EmptyState", () => {
  it("renders a custom title and description", () => {
    render(
      <EmptyState
        title="No issues yet"
        description="Create your first issue."
      />
    );

    expect(
      screen.getByRole("heading", {
        name: "No issues yet",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText("Create your first issue.")
    ).toBeInTheDocument();
  });

  it("supports custom actions through children", () => {
    render(
      <EmptyState title="No records">
        <button>Create record</button>
      </EmptyState>
    );

    expect(
      screen.getByRole("button", {
        name: "Create record",
      })
    ).toBeInTheDocument();
  });
});

describe("ErrorState", () => {
  it("displays an accessible error message", () => {
    render(
      <ErrorState message="Unable to load issues" />
    );

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent("Unable to load issues");
  });

  it("calls the retry handler", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <ErrorState
        message="Request failed"
        onRetry={onRetry}
      />
    );

    await user.click(
      screen.getByRole("button", { name: "Retry" })
    );

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("does not show retry when no handler is provided", () => {
    render(
      <ErrorState message="Request failed" />
    );

    expect(
      screen.queryByRole("button", { name: "Retry" })
    ).not.toBeInTheDocument();
  });

  it("disables retry while retrying", () => {
    render(
      <ErrorState
        message="Request failed"
        onRetry={vi.fn()}
        isRetrying
      />
    );

    expect(
      screen.getByRole("button", { name: "Retry" })
    ).toBeDisabled();
  });
});