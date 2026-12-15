import "server-only";

import prisma from "@/server/db/prisma";

export async function createUser({
  name,
  email,
  passwordHash,
}) {
  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });
}

export async function findUserByEmail() {
  throw new Error("Not implemented");
}