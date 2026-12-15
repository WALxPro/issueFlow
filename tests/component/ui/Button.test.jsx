import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Button from "@/components/ui/Button";

describe("Button", () => {
  it("renders its children", () => {
    render(<Button>Create account</Button>);

    expect(
      screen.getByRole("button", { name: "Create account" })
    ).toBeInTheDocument();
  });

  it("uses button type by default", () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole("button"))
      .toHaveAttribute("type", "button");
  });

  it("supports submit type", () => {
    render(<Button type="submit">Submit</Button>);

    expect(screen.getByRole("button"))
      .toHaveAttribute("type", "submit");
  });

  it("handles click events", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Save</Button>);

    await user.click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("prevents clicks when disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button disabled onClick={onClick}>Save</Button>
    );

    await user.click(screen.getByRole("button"));

    expect(onClick).not.toHaveBeenCalled();
  });

  it("disables the button during loading", () => {
    render(<Button isLoading>Save</Button>);

    expect(screen.getByRole("button")).toBeDisabled();

    expect(screen.getByRole("button"))
      .toHaveAttribute("aria-busy", "true");
  });

  it("supports visual variants", () => {
    render(<Button variant="danger">Delete</Button>);

    expect(screen.getByRole("button"))
      .toHaveClass("bg-danger");
  });

  it("supports custom class names", () => {
    render(<Button className="w-full">Save</Button>);

    expect(screen.getByRole("button"))
      .toHaveClass("w-full");
  });
});