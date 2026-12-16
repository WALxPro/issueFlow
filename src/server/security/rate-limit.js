import "server-only";

import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";

import { getRedis } from "@/server/cache/redis";
import { ApiError } from "@/server/http/errors";

const SAFE_ERROR_NAMES = new Set([
  "AbortError",
  "ConnectTimeoutError",
  "Error",
  "FetchError",
  "RedisError",
  "ResponseError",
  "TypeError",
  "UpstashError",
]);

const SAFE_ERROR_CODES = new Set([
  "ABORT_ERR",
  "ECONNREFUSED",
  "ECONNRESET",
  "EAI_AGAIN",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "ETIMEDOUT",
  "RATE_LIMIT_TIMEOUT",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_SOCKET",
]);

const UUID_PATTERN =
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function getRateLimitPrefix(namespace) {
  const isIntegrationRun =
    process.env.ISSUEFLOW_INTEGRATION_TEST_RUN === "1";
  const isE2ERun =
    process.env.ISSUEFLOW_E2E_TEST_RUN === "1";

  if (!isIntegrationRun && !isE2ERun) {
    return `issueflow:${namespace}`;
  }

  if (
    (isIntegrationRun && process.env.NODE_ENV !== "test") ||
    (isE2ERun &&
      (isIntegrationRun ||
        process.env.NODE_ENV !== "production" ||
        process.env.APP_URL !== "http://localhost:3000" ||
        process.env.VERCEL === "1"))
  ) {
    throw new Error("Invalid rate-limit test runtime");
  }

  const runId = process.env.ISSUEFLOW_TEST_RUN_ID;

  if (!UUID_PATTERN.test(runId ?? "")) {
    throw new Error("Invalid rate-limit test run ID");
  }

  return `issueflow:test:${runId}:${namespace}`;
}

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

function getRateLimitDiagnostics(stage, error) {
  const causeCode = SAFE_ERROR_CODES.has(
    error?.cause?.code
  )
    ? error.cause.code
    : undefined;
  const errorCode = SAFE_ERROR_CODES.has(
    error?.code
  )
    ? error.code
    : undefined;
  const status =
    error?.status ?? error?.response?.status;

  return {
    stage,
    errorName: SAFE_ERROR_NAMES.has(error?.name)
      ? error.name
      : "OtherError",
    ...(errorCode && { errorCode }),
    ...(Number.isInteger(status) &&
      status >= 100 &&
      status <= 599 && {
        httpStatus: status,
      }),
    ...(causeCode && { causeCode }),
  };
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
  let stage = "redis-client";

  try {
    const redis = await getRedis();

    stage = "limiter";
    const limiter = new Ratelimit({
      redis,

      limiter: Ratelimit.fixedWindow(
        points,
        `${duration} s`
      ),

      prefix: getRateLimitPrefix(namespace),

      analytics: false,

      ephemeralCache: false,

      timeout: 3000,
    });

    stage = "limit";
    result = await limiter.limit(
      hashIdentifier(key)
    );

    if (result.reason === "timeout") {
      const error = new Error(
        "Rate limiting timed out"
      );
      error.code = "RATE_LIMIT_TIMEOUT";
      throw error;
    }

    stage = "pending";
    await result.pending;
  } catch (error) {
    console.error(
      "Rate limiting service unavailable",
      getRateLimitDiagnostics(stage, error)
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