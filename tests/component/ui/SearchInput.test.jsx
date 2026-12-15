import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import SearchInput from "@/components/ui/SearchInput";

describe("SearchInput component", () => {
  it("renders an accessible search input", () => {
    render(<SearchInput />);

    expect(
      screen.getByRole("searchbox", { name: "Search" })
    ).toBeInTheDocument();
  });

  it("supports custom labels and placeholders", () => {
    render(
      <SearchInput
        aria-label="Search issues"
        placeholder="Find an issue..."
      />
    );

    expect(
      screen.getByRole("searchbox", {
        name: "Search issues",
      })
    ).toHaveAttribute(
      "placeholder",
      "Find an issue..."
    );
  });

  it("accepts a controlled value", () => {
    render(
      <SearchInput
        value="login"
        onChange={vi.fn()}
      />
    );

    expect(
      screen.getByRole("searchbox")
    ).toHaveValue("login");
  });

  it("calls the supplied change handler", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<SearchInput onChange={onChange} />);

    await user.type(
      screen.getByRole("searchbox"),
      "login"
    );

    expect(onChange).toHaveBeenCalledTimes(5);
  });

  it("supports disabled state", () => {
    render(<SearchInput disabled />);

    expect(
      screen.getByRole("searchbox")
    ).toBeDisabled();
  });
});