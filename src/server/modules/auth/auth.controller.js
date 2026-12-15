import "server-only";

import {
  registerUser,
  authenticateUser,
} from "@/server/modules/auth/auth.service";

import {
  createSession,
  requireUser,
  destroySession,
} from "@/server/modules/auth/session";

import { assertTrustedOrigin } from "@/server/security/csrf";
import { enforceRateLimit } from "@/server/security/rate-limit";
import { getClientIdentity } from "@/server/security/client-identity";

import { parseBody } from "@/server/http/request";
import { handleError } from "@/server/http/errors";

import {
  registerSchema,
  loginSchema,
} from "@/shared/schemas/auth.schema";

const REGISTER_RATE_LIMIT = {
  namespace: "auth:register",
  points: 5,
  duration: 15 * 60,
};

const LOGIN_CLIENT_RATE_LIMIT = {
  namespace: "auth:login:client",
  points: 20,
  duration: 15 * 60,
};

const LOGIN_ACCOUNT_RATE_LIMIT = {
  namespace: "auth:login:account",
  points: 5,
  duration: 15 * 60,
};

// ========================================
// REGISTRATION
// ========================================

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

// ========================================
// LOGIN
// ========================================

export async function loginController(request) {
  try {
    assertTrustedOrigin(request);

    await enforceRateLimit({
      key: getClientIdentity(request),
      ...LOGIN_CLIENT_RATE_LIMIT,
    });

    const data = await parseBody(
      request,
      loginSchema
    );

    await enforceRateLimit({
      key: data.email,
      ...LOGIN_ACCOUNT_RATE_LIMIT,
    });

    const user = await authenticateUser(data);

    await createSession(user.id);

    return Response.json(
      { user },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function currentUserController() {
  try {
    const user = await requireUser();

    return Response.json(
      { user },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    const response = handleError(error);

    response.headers.set(
      "Cache-Control",
      "no-store"
    );

    return response;
  }
}

export async function logoutController(request) {
  try {
    assertTrustedOrigin(request);

    await destroySession();

    return new Response(null, {
      status: 204,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const response = handleError(error);

    response.headers.set(
      "Cache-Control",
      "no-store"
    );

    return response;
  }
}