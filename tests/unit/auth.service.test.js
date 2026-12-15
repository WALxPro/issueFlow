import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

const { prisma, hashPassword, verifyPassword } =
  vi.hoisted(() => ({
    prisma: {
      user: {
        create: vi.fn(),
        findUnique: vi.fn(),
      },
    },
    hashPassword: vi.fn(),
    verifyPassword: vi.fn(),
  }));

vi.mock("@/server/db/prisma", () => ({
  default: prisma,
}));

vi.mock("@/server/modules/auth/password", () => ({
  hashPassword,
  verifyPassword,
}));

import {
  registerUser,
  authenticateUser,
} from "@/server/modules/auth/auth.service";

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

// ========================================
// REGISTRATION SERVICE
// ========================================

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

// ========================================
// LOGIN SERVICE
// ========================================

describe("Login service", () => {
  const credentials = {
    email: registrationData.email,
    password: registrationData.password,
  };

  const storedUser = {
    ...safeUser,
    passwordHash,
  };

  beforeEach(() => {
    prisma.user.findUnique.mockResolvedValue(
      storedUser
    );

    verifyPassword.mockResolvedValue(true);
  });

  it("B09: looks up the user by email", async () => {
    await authenticateUser(credentials);

    expect(
      prisma.user.findUnique
    ).toHaveBeenCalledWith({
      where: {
        email: credentials.email,
      },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
      },
    });
  });

  it("B09: verifies the supplied password", async () => {
    await authenticateUser(credentials);

    expect(verifyPassword).toHaveBeenCalledWith(
      credentials.password,
      storedUser.passwordHash
    );
  });

  it("B09: returns safe authenticated user information", async () => {
    const result = await authenticateUser(credentials);

    expect(result).toEqual(safeUser);

    expect(result).not.toHaveProperty("password");

    expect(result).not.toHaveProperty("passwordHash");
  });

  it("B10: rejects incorrect passwords", async () => {
    verifyPassword.mockResolvedValueOnce(false);

    await expect(
      authenticateUser(credentials)
    ).rejects.toMatchObject({
      status: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });
  });

  it("B10: rejects nonexistent users with the same error", async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);

    await expect(
      authenticateUser(credentials)
    ).rejects.toMatchObject({
      status: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });
  });

  it("B10: verifies a dummy hash for nonexistent users", async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);

    await expect(
      authenticateUser(credentials)
    ).rejects.toMatchObject({
      status: 401,
      code: "INVALID_CREDENTIALS",
    });

    expect(verifyPassword).toHaveBeenCalledWith(
      credentials.password,
      expect.stringMatching(
        /^\$2[aby]\$12\$[./A-Za-z0-9]{53}$/
      )
    );
  });

  it("propagates unexpected database errors", async () => {
    const error = new Error("Database unavailable");

    prisma.user.findUnique.mockRejectedValueOnce(error);

    await expect(
      authenticateUser(credentials)
    ).rejects.toBe(error);

    expect(verifyPassword).not.toHaveBeenCalled();
  });

  it("propagates unexpected password verification errors", async () => {
    const error = new Error("Verification failed");

    verifyPassword.mockRejectedValueOnce(error);

    await expect(
      authenticateUser(credentials)
    ).rejects.toBe(error);
  });
});