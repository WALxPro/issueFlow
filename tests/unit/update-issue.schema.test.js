import {
  describe,
  it,
  expect,
} from "vitest";

import {
  updateIssueSchema,
} from "@/shared/schemas/issue.schema";

describe("Update issue schema", () => {
  it("accepts a partial title update", () => {
    expect(
      updateIssueSchema.parse({
        title: "Updated issue",
      })
    ).toEqual({
      title: "Updated issue",
    });
  });

  it("accepts all editable fields", () => {
    const data = {
      title: "Updated issue",
      description: "Updated description",
      status: "RESOLVED",
      priority: "HIGH",
    };

    expect(
      updateIssueSchema.parse(data)
    ).toEqual(data);
  });

  it("trims title and description", () => {
    expect(
      updateIssueSchema.parse({
        title: "  Updated title  ",
        description: "  Description  ",
      })
    ).toEqual({
      title: "Updated title",
      description: "Description",
    });
  });

  it("does not apply defaults to omitted fields", () => {
    expect(
      updateIssueSchema.parse({
        status: "RESOLVED",
      })
    ).toEqual({
      status: "RESOLVED",
    });
  });

  it("allows clearing the description", () => {
    expect(
      updateIssueSchema.parse({
        description: "",
      })
    ).toEqual({
      description: "",
    });
  });

  it("rejects an empty update", () => {
    expect(
      updateIssueSchema.safeParse({}).success
    ).toBe(false);
  });

  it.each(["", " ", "a".repeat(121)])(
    "rejects invalid title",
    (title) => {
      expect(
        updateIssueSchema.safeParse({
          title,
        }).success
      ).toBe(false);
    }
  );

  it("rejects excessively long descriptions", () => {
    expect(
      updateIssueSchema.safeParse({
        description: "a".repeat(2001),
      }).success
    ).toBe(false);
  });

  it("rejects invalid status", () => {
    expect(
      updateIssueSchema.safeParse({
        status: "INVALID",
      }).success
    ).toBe(false);
  });

  it("rejects invalid priority", () => {
    expect(
      updateIssueSchema.safeParse({
        priority: "URGENT",
      }).success
    ).toBe(false);
  });

  it.each([
    "id",
    "userId",
    "createdAt",
    "updatedAt",
    "unknown",
  ])("rejects unauthorized field %s", (field) => {
    expect(
      updateIssueSchema.safeParse({
        title: "Valid title",
        [field]: "unauthorized",
      }).success
    ).toBe(false);
  });

  it.each([
    null,
    [],
    "invalid",
    123,
  ])("rejects invalid request body", (body) => {
    expect(
      updateIssueSchema.safeParse(body).success
    ).toBe(false);
  });
});