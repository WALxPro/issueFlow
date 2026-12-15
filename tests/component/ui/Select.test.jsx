import { describe, it, expect, vi } from "vitest";

import {
  render,
  screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { createRef } from "react";

import Select from "@/components/ui/Select";

function renderSelect(props = {}) {
  return render(
    <Select
      aria-label="Priority"
      {...props}
    >
      <option value="LOW">Low</option>
      <option value="MEDIUM">Medium</option>
      <option value="HIGH">High</option>
    </Select>
  );
}

describe("Select component", () => {
  it("renders the select and supplied options", () => {
    renderSelect();

    expect(
      screen.getByRole("combobox")
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("option")
    ).toHaveLength(3);
  });

  it("supports a default selected value", () => {
    renderSelect({
      defaultValue: "MEDIUM",
    });

    expect(
      screen.getByRole("combobox")
    ).toHaveValue("MEDIUM");
  });

  it("allows the user to select an option", async () => {
    const user = userEvent.setup();

    renderSelect();

    const select = screen.getByRole("combobox");

    await user.selectOptions(
      select,
      "HIGH"
    );

    expect(select).toHaveValue("HIGH");
  });

  it("calls the supplied onChange handler", async () => {
    const user = userEvent.setup();

    const onChange = vi.fn();

    renderSelect({
      onChange,
    });

    await user.selectOptions(
      screen.getByRole("combobox"),
      "HIGH"
    );

    expect(onChange).toHaveBeenCalledOnce();
  });

  it("supports the disabled state", () => {
    renderSelect({
      disabled: true,
    });

    expect(
      screen.getByRole("combobox")
    ).toBeDisabled();
  });

  it("exposes an accessible invalid state", () => {
    renderSelect({
      invalid: true,
      "aria-describedby": "priority-error",
    });

    const select = screen.getByRole("combobox");

    expect(select).toHaveAttribute(
      "aria-invalid",
      "true"
    );

    expect(select).toHaveAttribute(
      "aria-describedby",
      "priority-error"
    );
  });

  it("supports custom class names", () => {
    renderSelect({
      className: "custom-select",
    });

    expect(
      screen.getByRole("combobox")
    ).toHaveClass("custom-select");
  });

  it("forwards the ref to the native select", () => {
    const ref = createRef();

    renderSelect({ ref });

    expect(ref.current).toBe(
      screen.getByRole("combobox")
    );
  });
});