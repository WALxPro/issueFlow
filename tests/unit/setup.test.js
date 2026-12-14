import { describe, it, expect } from "vitest";

describe("Testing environment", () => {
  it("runs Vitest successfully", () => {
    expect(true).toBe(true);
  });

  it("uses the Node.js environment", () => {
    expect(typeof process).toBe("object");
    expect(typeof window).toBe("undefined");
  });
});