import "server-only";

import { registerUser } from "@/server/modules/auth/auth.service";

import { assertTrustedOrigin } from "@/server/security/csrf";
import { enforceRateLimit } from "@/server/security/rate-limit";
import { getClientIdentity } from "@/server/security/client-identity";

import { parseBody } from "@/server/http/request";
import { handleError } from "@/server/http/errors";

import { registerSchema } from "@/shared/schemas/auth.schema";

const REGISTER_RATE_LIMIT = {
  namespace: "auth:register",
  points: 5,
  duration: 15 * 60,
};

export async function registerController(request) {
  try {
    assertTrustedOrigin(request);

    await enforceRateLimit({
      key: getClientIdentity(request),
      ...REGISTER_RATE_LIMIT,
    });

    const data = await parseBody(
      request,
      registerSchema
    );

    const user = await registerUser(data);

    return Response.json(
      { user },
      { status: 201 }
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function loginController() {
  throw new Error("Not implemented");
}