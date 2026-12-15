import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Pagination from "@/components/ui/Pagination";

function renderPagination(props = {}) {
  return render(
    <Pagination
      page={1}
      limit={10}
      total={25}
      totalPages={3}
      onPageChange={vi.fn()}
      {...props}
    />
  );
}

describe("Pagination component", () => {
  it("displays the current page", () => {
    renderPagination();

    expect(
      screen.getByText("Page 1 of 3")
    ).toBeInTheDocument();
  });

  it("displays the current record range", () => {
    renderPagination();

    expect(
      screen.getByText("Showing 1–10 of 25 records")
    ).toBeInTheDocument();
  });

  it("disables previous on the first page", () => {
    renderPagination();

    expect(
      screen.getByRole("button", { name: "Previous" })
    ).toBeDisabled();
  });

  it("disables next on the final page", () => {
    renderPagination({ page: 3 });

    expect(
      screen.getByRole("button", { name: "Next" })
    ).toBeDisabled();
  });

  it("requests the next page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    renderPagination({ onPageChange });

    await user.click(
      screen.getByRole("button", { name: "Next" })
    );

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("requests the previous page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    renderPagination({
      page: 2,
      onPageChange,
    });

    await user.click(
      screen.getByRole("button", { name: "Previous" })
    );

    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("displays the correct final page range", () => {
    renderPagination({ page: 3 });

    expect(
      screen.getByText("Showing 21–25 of 25 records")
    ).toBeInTheDocument();
  });

  it("does not render pagination for zero records", () => {
    renderPagination({
      total: 0,
      totalPages: 0,
    });

    expect(
      screen.queryByRole("navigation")
    ).not.toBeInTheDocument();
  });

  it("disables navigation while fetching", () => {
    renderPagination({
      page: 2,
      disabled: true,
    });

    expect(
      screen.getByRole("button", { name: "Previous" })
    ).toBeDisabled();

    expect(
      screen.getByRole("button", { name: "Next" })
    ).toBeDisabled();
  });

  it("supports a custom record label", () => {
    renderPagination({ itemLabel: "issues" });

    expect(
      screen.getByText("Showing 1–10 of 25 issues")
    ).toBeInTheDocument();
  });

  it("allows recovery from an out-of-range page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    renderPagination({
      page: 5,
      onPageChange,
    });

    await user.click(
      screen.getByRole("button", { name: "Previous" })
    );

    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});