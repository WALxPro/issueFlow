import "server-only";
import { PrismaClient } from "@prisma/client";
import { getEnv } from "@/server/config/env";

const { DATABASE_URL } = getEnv();

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: DATABASE_URL,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;