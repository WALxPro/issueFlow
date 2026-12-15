import "server-only";

import {
  createUserIssue,
} from "@/server/modules/issues/issue.service";

import {
  requireUser,
} from "@/server/modules/auth/session";

import {
  assertTrustedOrigin,
} from "@/server/security/csrf";

import { parseBody } from "@/server/http/request";

import { handleError } from "@/server/http/errors";

import {
  createIssueSchema,
} from "@/shared/schemas/issue.schema";

export async function createIssueController(request) {
  try {
    assertTrustedOrigin(request);

    const user = await requireUser();

    const data = await parseBody(
      request,
      createIssueSchema
    );

    const issue = await createUserIssue(
      user.id,
      data
    );

    return Response.json(
      { issue },
      {
        status: 201,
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

export async function listIssuesController() {
  throw new Error("Not implemented");
}