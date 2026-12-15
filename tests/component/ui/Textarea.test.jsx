import { describe, it, expect, vi } from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { createRef } from "react";

import Textarea from "@/components/ui/Textarea";

describe("Textarea component", () => {
  it("renders a textarea with the supplied attributes", () => {
    render(
      <Textarea
        aria-label="Description"
        placeholder="Enter description"
        name="description"
        rows={5}
      />
    );

    const textarea = screen.getByRole("textbox", {
      name: "Description",
    });

    expect(textarea).toBeInTheDocument();

    expect(textarea).toHaveAttribute(
      "placeholder",
      "Enter description"
    );

    expect(textarea).toHaveAttribute(
      "name",
      "description"
    );

    expect(textarea).toHaveAttribute("rows", "5");
  });

  it("accepts user input", async () => {
    const user = userEvent.setup();

    render(
      <Textarea aria-label="Description" />
    );

    const textarea = screen.getByRole("textbox");

    await user.type(textarea, "Login button is broken");

    expect(textarea).toHaveValue(
      "Login button is broken"
    );
  });

  it("calls the supplied onChange handler", async () => {
    const user = userEvent.setup();

    const onChange = vi.fn();

    render(
      <Textarea
        aria-label="Description"
        onChange={onChange}
      />
    );

    await user.type(
      screen.getByRole("textbox"),
      "Bug"
    );

    expect(onChange).toHaveBeenCalled();
  });

  it("supports the disabled state", () => {
    render(
      <Textarea
        aria-label="Description"
        disabled
      />
    );

    expect(
      screen.getByRole("textbox")
    ).toBeDisabled();
  });

  it("exposes an accessible invalid state", () => {
    render(
      <Textarea
        aria-label="Description"
        invalid
        aria-describedby="description-error"
      />
    );

    const textarea = screen.getByRole("textbox");

    expect(textarea).toHaveAttribute(
      "aria-invalid",
      "true"
    );

    expect(textarea).toHaveAttribute(
      "aria-describedby",
      "description-error"
    );
  });

  it("supports maximum length", () => {
    render(
      <Textarea
        aria-label="Description"
        maxLength={2000}
      />
    );

    expect(
      screen.getByRole("textbox")
    ).toHaveAttribute("maxlength", "2000");
  });

  it("supports custom class names", () => {
    render(
      <Textarea
        aria-label="Description"
        className="custom-textarea"
      />
    );

    expect(
      screen.getByRole("textbox")
    ).toHaveClass("custom-textarea");
  });

  it("forwards the ref to the native textarea", () => {
    const ref = createRef();

    render(
      <Textarea
        ref={ref}
        aria-label="Description"
      />
    );

    expect(ref.current).toBe(
      screen.getByRole("textbox")
    );
  });
});