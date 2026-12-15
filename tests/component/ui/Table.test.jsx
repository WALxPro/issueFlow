import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import Table from "@/components/ui/Table";

function TestTable() {
  return (
    <Table aria-label="Issues">
      <Table.Head>
        <Table.Row>
          <Table.Header>Title</Table.Header>
          <Table.Header>Status</Table.Header>
        </Table.Row>
      </Table.Head>

      <Table.Body>
        <Table.Row>
          <Table.Cell>Login error</Table.Cell>
          <Table.Cell>Open</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table>
  );
}

describe("Table compound component", () => {
  it("renders an accessible native table", () => {
    render(<TestTable />);

    expect(
      screen.getByRole("table", { name: "Issues" })
    ).toBeInTheDocument();
  });

  it("renders column headers", () => {
    render(<TestTable />);

    expect(
      screen.getAllByRole("columnheader")
    ).toHaveLength(2);
  });

  it("renders table rows", () => {
    render(<TestTable />);

    expect(
      screen.getAllByRole("row")
    ).toHaveLength(2);
  });

  it("renders table cells", () => {
    render(<TestTable />);

    expect(
      screen.getByRole("cell", { name: "Login error" })
    ).toBeInTheDocument();
  });

  it("associates headers with their columns", () => {
    render(<TestTable />);

    expect(
      screen.getByRole("columnheader", { name: "Title" })
    ).toHaveAttribute("scope", "col");
  });

  it("supports custom table attributes and classes", () => {
    render(
      <Table
        aria-label="Users"
        className="custom-table"
      />
    );

    expect(
      screen.getByRole("table", { name: "Users" })
    ).toHaveClass("custom-table");
  });

  it("supports spanning multiple columns", () => {
    render(
      <Table>
        <Table.Body>
          <Table.Row>
            <Table.Cell colSpan={4}>
              No records
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table>
    );

    expect(
      screen.getByRole("cell")
    ).toHaveAttribute("colspan", "4");
  });
});