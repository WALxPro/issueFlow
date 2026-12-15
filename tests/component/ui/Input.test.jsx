import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";

import Input from "@/components/ui/Input";

describe("Input", () => {
  it("renders an input", () => {
    render(<Input placeholder="Enter email" />);

    expect(
      screen.getByPlaceholderText("Enter email")
    ).toBeInTheDocument();
  });

  it("supports input types", () => {
    render(<Input type="password" aria-label="Password" />);

    expect(screen.getByLabelText("Password"))
      .toHaveAttribute("type", "password");
  });

  it("accepts user input", async () => {
    const user = userEvent.setup();

    render(<Input aria-label="Name" />);

    await user.type(screen.getByLabelText("Name"), "Ali");

    expect(screen.getByLabelText("Name"))
      .toHaveValue("Ali");
  });

  it("supports disabled state", () => {
    render(<Input disabled aria-label="Name" />);

    expect(screen.getByLabelText("Name")).toBeDisabled();
  });

  it("supports invalid state", () => {
    render(<Input invalid aria-label="Email" />);

    expect(screen.getByLabelText("Email"))
      .toHaveAttribute("aria-invalid", "true");
  });

  it("supports refs for form integration", () => {
    const ref = createRef();

    render(<Input ref={ref} aria-label="Name" />);

    expect(ref.current).toBe(screen.getByLabelText("Name"));
  });
});