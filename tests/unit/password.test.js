import { describe, it, expect } from "vitest";
import bcrypt from "bcryptjs";

import {
  hashPassword,
  verifyPassword,
} from "@/server/modules/auth/password";

const password = "SecurePassword123";

describe("B07: Password hashing", () => {
  it("does not store the plain-text password", async () => {
    const hash = await hashPassword(password);

    expect(hash).not.toBe(password);
    expect(hash).toHaveLength(60);
    expect(await bcrypt.compare(password, hash)).toBe(true);
  });

  it("generates different hashes for the same password", async () => {
    const firstHash = await hashPassword(password);
    const secondHash = await hashPassword(password);

    expect(firstHash).not.toBe(secondHash);
  });

  it("uses bcrypt work factor 12", async () => {
    const hash = await hashPassword(password);

    expect(bcrypt.getRounds(hash)).toBe(12);
  });
});

describe("B09/B10: Password verification", () => {
  it("accepts the correct password", async () => {
    const hash = await bcrypt.hash(password, 4);

    expect(await verifyPassword(password, hash)).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await bcrypt.hash(password, 4);

    expect(
      await verifyPassword("WrongPassword123", hash)
    ).toBe(false);
  });
});