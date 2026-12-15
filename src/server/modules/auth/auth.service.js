import "server-only";

import { createUser } from "@/server/modules/auth/auth.repository";
import { hashPassword } from "@/server/modules/auth/password";
import { ApiError } from "@/server/http/errors";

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

export async function authenticateUser() {
  throw new Error("Not implemented");
}