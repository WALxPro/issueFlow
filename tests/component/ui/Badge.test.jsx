import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import Badge from "@/components/ui/Badge";

describe("Badge component", () => {
  it("renders the supplied content", () => {
    render(<Badge>Open</Badge>);

    expect(
      screen.getByText("Open")
    ).toBeInTheDocument();
  });

  it.each([
    "neutral",
    "success",
    "warning",
    "danger",
    "info",
  ])("supports the %s variant", (variant) => {
    render(
      <Badge variant={variant}>
        Example
      </Badge>
    );

    expect(
      screen.getByText("Example")
    ).toHaveAttribute("data-variant", variant);
  });

  it("defaults to neutral", () => {
    render(<Badge>Example</Badge>);

    expect(
      screen.getByText("Example")
    ).toHaveAttribute("data-variant", "neutral");
  });

  it("falls back to neutral for an unsupported variant", () => {
    render(
      <Badge variant="unknown">
        Example
      </Badge>
    );

    expect(
      screen.getByText("Example")
    ).toHaveAttribute("data-variant", "neutral");
  });

  it("supports custom classes", () => {
    render(
      <Badge className="custom-badge">
        Example
      </Badge>
    );

    expect(
      screen.getByText("Example")
    ).toHaveClass("custom-badge");
  });
});