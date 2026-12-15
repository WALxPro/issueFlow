import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import FormField from "@/components/ui/FormField";

describe("FormField", () => {
  it("associates the label with its input", () => {
    render(
      <FormField label="Email" htmlFor="email">
        <input id="email" />
      </FormField>
    );

    expect(screen.getByLabelText("Email"))
      .toBeInTheDocument();
  });

  it("displays an error message", () => {
    render(
      <FormField
        label="Email"
        htmlFor="email"
        error="Invalid email"
      >
        <input id="email" />
      </FormField>
    );

    expect(screen.getByRole("alert"))
      .toHaveTextContent("Invalid email");
  });

  it("displays supporting text", () => {
    render(
      <FormField
        label="Password"
        htmlFor="password"
        hint="Minimum 12 characters"
      >
        <input id="password" />
      </FormField>
    );

    expect(
      screen.getByText("Minimum 12 characters")
    ).toBeInTheDocument();
  });

  it("does not display an alert without an error", () => {
    render(
      <FormField label="Name" htmlFor="name">
        <input id="name" />
      </FormField>
    );

    expect(screen.queryByRole("alert"))
      .not.toBeInTheDocument();
  });
});