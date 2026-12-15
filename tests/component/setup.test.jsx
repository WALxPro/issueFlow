import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";

function TestButton() {
  const [count, setCount] = useState(0);

  return (
    <button
      type="button"
      onClick={() => setCount((value) => value + 1)}
    >
      Count: {count}
    </button>
  );
}

describe("Component testing environment", () => {
  it("renders a React component", () => {
    render(<TestButton />);

    expect(
      screen.getByRole("button", {
        name: "Count: 0",
      })
    ).toBeInTheDocument();
  });

  it("supports user interactions", async () => {
    const user = userEvent.setup();

    render(<TestButton />);

    await user.click(
      screen.getByRole("button")
    );

    expect(
      screen.getByRole("button", {
        name: "Count: 1",
      })
    ).toBeInTheDocument();
  });
});