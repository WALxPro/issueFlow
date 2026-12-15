import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import PasswordInput from "@/components/ui/PasswordInput";

describe("PasswordInput", () => {
  it("hides the password by default", () => {
    render(<PasswordInput aria-label="Password" />);

    expect(screen.getByLabelText("Password"))
      .toHaveAttribute("type", "password");
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();

    render(<PasswordInput aria-label="Password" />);

    await user.click(
      screen.getByRole("button", { name: "Show password" })
    );

    expect(screen.getByLabelText("Password"))
      .toHaveAttribute("type", "text");

    await user.click(
      screen.getByRole("button", { name: "Hide password" })
    );

    expect(screen.getByLabelText("Password"))
      .toHaveAttribute("type", "password");
  });

  it("disables the visibility toggle when disabled", () => {
    render(<PasswordInput disabled aria-label="Password" />);

    expect(screen.getByRole("button")).toBeDisabled();
  });
});