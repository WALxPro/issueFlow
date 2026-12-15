import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import FilterBar from "@/components/ui/FilterBar";

describe("FilterBar component", () => {
  it("renders supplied filter controls", () => {
    render(
      <FilterBar>
        <input aria-label="Search" />

        <select aria-label="Status">
          <option>Open</option>
        </select>
      </FilterBar>
    );

    expect(
      screen.getByRole("textbox", { name: "Search" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("combobox", { name: "Status" })
    ).toBeInTheDocument();
  });

  it("provides an accessible filter group", () => {
    render(<FilterBar />);

    expect(
      screen.getByRole("group", { name: "Filters" })
    ).toBeInTheDocument();
  });

  it("supports custom labels and classes", () => {
    render(
      <FilterBar
        aria-label="User filters"
        className="custom-filters"
      />
    );

    expect(
      screen.getByRole("group", {
        name: "User filters",
      })
    ).toHaveClass("custom-filters");
  });
});