import { describe, it, expect } from "vitest";
import { ZodError } from "zod";

import {
  registerSchema,
  loginSchema,
} from "@/shared/schemas/auth.schema";

const validRegistration = {
  name: "Test User",
  email: "user@example.com",
  password: "SecurePassword123",
};

describe("B07: Registration validation", () => {
  it("accepts valid registration data", () => {
    expect(registerSchema.parse(validRegistration))
      .toEqual(validRegistration);
  });

  it("normalizes name and email", () => {
    const result = registerSchema.parse({
      ...validRegistration,
      name: "  Test User  ",
      email: "  USER@EXAMPLE.COM  ",
    });

    expect(result.name).toBe("Test User");
    expect(result.email).toBe("user@example.com");
  });

  it.each([
    ["empty name", { name: "" }],
    ["whitespace name", { name: "   " }],
    ["long name", { name: "a".repeat(101) }],
    ["invalid email", { email: "invalid-email" }],
    ["weak password", { password: "short" }],
    ["missing password", { password: undefined }],
    ["long password", { password: "a".repeat(73) }],
    ["oversized Unicode password", {
      password: "é".repeat(37),
    }],
    ["unknown field", { role: "admin" }],
  ])("rejects %s", (_, changes) => {
    expect(() =>
      registerSchema.parse({
        ...validRegistration,
        ...changes,
      })
    ).toThrow(ZodError);
  });

  it("accepts a password of exactly 72 bytes", () => {
    expect(() =>
      registerSchema.parse({
        ...validRegistration,
        password: "a".repeat(72),
      })
    ).not.toThrow();
  });
});

describe("B09/B10: Login validation", () => {
  it("accepts valid login data", () => {
    const input = {
      email: "user@example.com",
      password: "SecurePassword123",
    };

    expect(loginSchema.parse(input)).toEqual(input);
  });

  it("normalizes the login email", () => {
    const result = loginSchema.parse({
      email: "  USER@EXAMPLE.COM  ",
      password: "SecurePassword123",
    });

    expect(result.email).toBe("user@example.com");
  });

  it.each([
    ["invalid email", { email: "invalid" }],
    ["empty password", { password: "" }],
    ["missing password", { password: undefined }],
    ["oversized password", {
      password: "a".repeat(73),
    }],
    ["unknown field", { role: "admin" }],
  ])("rejects %s", (_, changes) => {
    expect(() =>
      loginSchema.parse({
        email: "user@example.com",
        password: "SecurePassword123",
        ...changes,
      })
    ).toThrow(ZodError);
  });
});