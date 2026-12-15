import "server-only";

import {
  createUser,
  findUserByEmail,
} from "@/server/modules/auth/auth.repository";

import {
  hashPassword,
  verifyPassword,
} from "@/server/modules/auth/password";

import { ApiError } from "@/server/http/errors";

const DUMMY_PASSWORD_HASH =
  "$2b$12$zXw4EXSj5bPPx6oI1NwQB.JWNi6/NiGrZS/uuMOVxo8Chvgy27XYm";

// ========================================
// REGISTRATION
// ========================================

export async function registerUser({
  name,
  email,
  password,
}) {
  const passwordHash = await hashPassword(password);

  try {
    return await createUser({
      name,
      email,
      passwordHash,
    });
  } catch (error) {
    if (error?.code === "P2002") {
      throw new ApiError(
        409,
        "EMAIL_ALREADY_EXISTS",
        "An account with this email already exists"
      );
    }

    throw error;
  }
}

// ========================================
// LOGIN
// ========================================

export async function authenticateUser({
  email,
  password,
}) {
  const user = await findUserByEmail(email);

  const passwordHash =
    user?.passwordHash ?? DUMMY_PASSWORD_HASH;

  const isPasswordValid = await verifyPassword(
    password,
    passwordHash
  );

  if (!user || !isPasswordValid) {
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password"
    );
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}