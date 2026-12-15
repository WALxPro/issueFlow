import "server-only";

import { isIP } from "node:net";

const FALLBACK_IDENTITY = "unknown-client";

export function getClientIdentity(request) {
  const isVercelDeployment =
    process.env.NODE_ENV === "production" &&
    process.env.VERCEL === "1";

  if (!isVercelDeployment) {
    return FALLBACK_IDENTITY;
  }

  const ip = request.headers
    .get("x-vercel-forwarded-for")
    ?.trim();

  if (!ip || !isIP(ip)) {
    return FALLBACK_IDENTITY;
  }

  return ip;
}