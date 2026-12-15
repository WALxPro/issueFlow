import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { prisma, hashPassword } = vi.hoisted(() => ({
  prisma: {
    user: {
      create: vi.fn(),
    },
  },
  hashPassword: vi.fn(),
}));

vi.mock("@/server/db/prisma", () => ({
  default: prisma,
}));

vi.mock("@/server/modules/auth/password", () => ({
  hashPassword,
}));

import { registerUser } from "@/server/modules/auth/auth.service";

const registrationData = {
  name: "Ali Khan",
  email: "ali@example.com",
  password: "SecurePassword123",
};

const safeUser = {
  id: "user-123",
  name: registrationData.name,
  email: registrationData.email,
};

const passwordHash = "mock-password-hash";

beforeEach(() => {
  vi.resetAllMocks();

  hashPassword.mockResolvedValue(passwordHash);

  prisma.user.create.mockResolvedValue(safeUser);
});

describe("Registration service", () => {
  it("B07: hashes password before creating a user", async () => {
    await registerUser(registrationData);

    expect(hashPassword).toHaveBeenCalledWith(
      registrationData.password
    );

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        name: registrationData.name,
        email: registrationData.email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });
  });

  it("B07: returns only safe user information", async () => {
    const result = await registerUser(registrationData);

    expect(result).toEqual(safeUser);

    expect(result).not.toHaveProperty("password");

    expect(result).not.toHaveProperty("passwordHash");
  });

  it("B08: rejects duplicate email addresses", async () => {
    prisma.user.create.mockRejectedValueOnce({
      code: "P2002",
    });

    await expect(
      registerUser(registrationData)
    ).rejects.toMatchObject({
      status: 409,
      code: "EMAIL_ALREADY_EXISTS",
    });
  });

  it("does not create a user when password hashing fails", async () => {
    hashPassword.mockRejectedValueOnce(
      new Error("Password hashing failed")
    );

    await expect(
      registerUser(registrationData)
    ).rejects.toThrow("Password hashing failed");

    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it("propagates unexpected database errors", async () => {
    prisma.user.create.mockRejectedValueOnce(
      new Error("Database unavailable")
    );

    await expect(
      registerUser(registrationData)
    ).rejects.toThrow("Database unavailable");
  });
});