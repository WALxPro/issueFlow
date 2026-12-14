import "server-only";

import { createHash } from "node:crypto";
import { RateLimiterRedis } from "rate-limiter-flexible";

import { getRedis } from "@/server/cache/redis";
import { ApiError } from "@/server/http/errors";

function validatePolicy({ key, namespace, points, duration }) {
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
    throw new TypeError("Invalid rate limiting policy");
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

  try {
    const redis = await getRedis();

    const limiter = new RateLimiterRedis({
      storeClient: redis,
      keyPrefix: `issueflow:${namespace}`,
      points,
      duration,
      useRedisPackage: true,
      rejectIfRedisNotReady: true,
    });

    await limiter.consume(hashIdentifier(key));
  } catch (error) {
    if (
      error &&
      !(error instanceof Error) &&
      Number.isFinite(error.msBeforeNext) &&
      Number.isFinite(error.consumedPoints) &&
      error.consumedPoints > points
    ) {
      throw new ApiError(
        429,
        "RATE_LIMITED",
        "Too many requests. Please try again later."
      );
    }

    console.error("Rate limiting service unavailable");

    throw new ApiError(
      503,
      "SERVICE_UNAVAILABLE",
      "Service temporarily unavailable"
    );
  }
}