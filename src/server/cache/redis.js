import "server-only";

import { Redis } from "@upstash/redis";
import { getEnv } from "@/server/config/env";

let redis;

export async function getRedis() {
  if (!redis) {
    const {
      UPSTASH_REDIS_REST_URL,
      UPSTASH_REDIS_REST_TOKEN,
    } = getEnv();

    redis = new Redis({
      url: UPSTASH_REDIS_REST_URL,
      token: UPSTASH_REDIS_REST_TOKEN,

      retry: {
        retries: 0,
      },

      signal: () => AbortSignal.timeout(3000),
    });
  }

  return redis;
}