import "server-only";

import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";

import { getRedis } from "@/server/cache/redis";
import { ApiError } from "@/server/http/errors";

function validatePolicy({
  key,
  namespace,
  points,
  duration,
}) {
  if (
    typeof key !== "string" ||
    !key.trim() ||
    typeof namespace !== "string" ||
    !namespace.trim() ||
    !Number.isSafeInteger(points) ||
    points <= 0 ||
    !Number.isSafeInteger(duration) ||
    duration <= 0
  ) {
    throw new TypeError(
      "Invalid rate limiting policy"
    );
  }
}

function hashIdentifier(key) {
  return createHash("sha256")
    .update(key)
    .digest("hex");
}

export async function enforceRateLimit({
  key,
  namespace,
  points,
  duration,
}) {
  validatePolicy({
    key,
    namespace,
    points,
    duration,
  });

  let result;

  try {
    const redis = await getRedis();

    const limiter = new Ratelimit({
      redis,

      limiter: Ratelimit.fixedWindow(
        points,
        `${duration} s`
      ),

      prefix: `issueflow:${namespace}`,

      analytics: false,

      ephemeralCache: false,

      timeout: 3000,
    });

    result = await limiter.limit(
      hashIdentifier(key)
    );

    if (result.reason === "timeout") {
      throw new Error("Rate limiting timed out");
    }

    await result.pending;
  } catch {
    console.error(
      "Rate limiting service unavailable"
    );

    throw new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "Service temporarily unavailable"
    );
  }

  if (!result.success) {
    throw new ApiError(
      429,
      "RATE_LIMITED",
      "Too many requests. Please try again later."
    );
  }
}