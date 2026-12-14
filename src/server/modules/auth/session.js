import "server-only";

import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";

import prisma from "@/server/db/prisma";
import { ApiError } from "@/server/http/errors";

const SESSION_COOKIE = "issueflow_session";

const SESSION_DURATION =
  7 * 24 * 60 * 60 * 1000;

function hashToken(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function isValidToken(token) {
  return (
    typeof token === "string" &&
    /^[a-f0-9]{64}$/.test(token)
  );
}

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };
}

export async function createSession(userId) {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() + SESSION_DURATION
  );

  const cookieStore = await cookies();

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  cookieStore.set(SESSION_COOKIE, token, {
    ...getCookieOptions(),
    expires: expiresAt,
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();

  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!isValidToken(token)) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: {
      tokenHash: hashToken(token),
    },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (
    !session ||
    session.expiresAt.getTime() <= Date.now()
  ) {
    return null;
  }

  return session.user;
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new ApiError(
      401,
      "UNAUTHORIZED",
      "Authentication required"
    );
  }

  return user;
}

export async function destroySession() {
  const cookieStore = await cookies();

  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (isValidToken(token)) {
    await prisma.session.deleteMany({
      where: {
        tokenHash: hashToken(token),
      },
    });
  }

  cookieStore.set(SESSION_COOKIE, "", {
    ...getCookieOptions(),
    maxAge: 0,
  });
}