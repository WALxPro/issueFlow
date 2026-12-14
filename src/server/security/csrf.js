import "server-only";

import { getEnv } from "@/server/config/env";
import { ApiError } from "@/server/http/errors";

const SAFE_METHODS = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
]);

export function assertTrustedOrigin(request) {
  if (SAFE_METHODS.has(request.method)) {
    return;
  }

  const origin = request.headers.get("origin");
  const { APP_URL } = getEnv();

  if (origin !== APP_URL) {
    throw new ApiError(
      403,
      "FORBIDDEN",
      "Untrusted request origin"
    );
  }
}