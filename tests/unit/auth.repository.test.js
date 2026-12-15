import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { prisma } = vi.hoisted(() => ({
  prisma: {
    user: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/server/db/prisma", () => ({
  default: prisma,
}));

import {
  createUser,
  findUserByEmail,
} from "@/server/modules/auth/auth.repository";

const userData = {
  name: "Ali Khan",
  email: "ali@example.com",
  passwordHash: "mock-password-hash",
};

const savedUser = {
  id: "user-123",
  name: userData.name,
  email: userData.email,
};

beforeEach(() => {
  vi.resetAllMocks();

  prisma.user.create.mockResolvedValue(savedUser);
});

// ========================================
// REGISTRATION REPOSITORY
// ========================================

describe("Authentication repository", () => {
  it("B07: creates a user with the supplied password hash", async () => {
    await createUser(userData);

    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        name: userData.name,
        email: userData.email,
        passwordHash: userData.passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });
  });

  it("B07: returns only selected user information", async () => {
    const result = await createUser(userData);

    expect(result).toEqual(savedUser);

    expect(result).not.toHaveProperty("password");

    expect(result).not.toHaveProperty("passwordHash");
  });

  it("B08: propagates unique constraint violations", async () => {
    const error = Object.assign(
      new Error("Unique constraint failed"),
      { code: "P2002" }
    );

    prisma.user.create.mockRejectedValueOnce(error);

    await expect(
      createUser(userData)
    ).rejects.toBe(error);
  });

  it("propagates unexpected database errors", async () => {
    const error = new Error("Database unavailable");

    prisma.user.create.mockRejectedValueOnce(error);

    await expect(
      createUser(userData)
    ).rejects.toBe(error);
  });
});

// ========================================
// LOGIN REPOSITORY
// ========================================

describe("Login repository", () => {
  const email = userData.email;

  const storedUser = {
    ...savedUser,
    passwordHash: userData.passwordHash,
  };

  it("B09: finds a user by email", async () => {
    prisma.user.findUnique.mockResolvedValueOnce(
      storedUser
    );

    await findUserByEmail(email);

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: {
        email,
      },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
      },
    });
  });

  it("B09: returns user credentials for verification", async () => {
    prisma.user.findUnique.mockResolvedValueOnce(
      storedUser
    );

    expect(
      await findUserByEmail(email)
    ).toEqual(storedUser);
  });

  it("B10: returns null when the user does not exist", async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);

    expect(
      await findUserByEmail(email)
    ).toBeNull();
  });

  it("propagates unexpected database errors", async () => {
    const error = new Error("Database unavailable");

    prisma.user.findUnique.mockRejectedValueOnce(error);

    await expect(
      findUserByEmail(email)
    ).rejects.toBe(error);
  });
});