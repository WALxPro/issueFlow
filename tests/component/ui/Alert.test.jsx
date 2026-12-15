import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import Alert from "@/components/ui/Alert";

describe("Alert", () => {
  it("displays error messages", () => {
    render(<Alert>Registration failed</Alert>);

    expect(screen.getByRole("alert"))
      .toHaveTextContent("Registration failed");
  });

  it("supports success messages", () => {
    render(
      <Alert variant="success">Account created</Alert>
    );

    expect(screen.getByRole("status"))
      .toHaveTextContent("Account created");
  });
});