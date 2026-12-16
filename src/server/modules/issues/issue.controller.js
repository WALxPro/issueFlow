import "server-only";

import {
  createUserIssue,
  listUserIssues,
  getUserIssue,
  deleteUserIssue,
  updateUserIssue,
} from "@/server/modules/issues/issue.service";

import {
  requireUser,
} from "@/server/modules/auth/session";

import {
  assertTrustedOrigin,
} from "@/server/security/csrf";

import {
  parseBody,
} from "@/server/http/request";

import {
  ApiError,
  handleError,
} from "@/server/http/errors";

import {
  createIssueSchema,
  listIssuesSchema,
  issueIdSchema,
  updateIssueSchema,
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

export async function listIssuesController(request) {
  try {
    const user = await requireUser();

    const searchParams = new URL(
      request.url
    ).searchParams;

    const keys = new Set();

    for (const key of searchParams.keys()) {
      if (keys.has(key)) {
        throw new ApiError(
          400,
          "BAD_REQUEST",
          "Duplicate query parameters are not allowed"
        );
      }

      keys.add(key);
    }

    const query = listIssuesSchema.parse(
      Object.fromEntries(searchParams)
    );

    const result = await listUserIssues(
      user.id,
      query
    );

    return Response.json(result, {
      status: 200,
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

export async function getIssueController(
  request,
  { params }
) {
  try {
    const user = await requireUser();

    const { id } = await params;

    const issueId = issueIdSchema.parse(id);

    const issue = await getUserIssue(
      user.id,
      issueId
    );

    return Response.json(
      { issue },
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

export async function deleteIssueController(
  request,
  { params }
) {
  try {
    assertTrustedOrigin(request);

    const user = await requireUser();

    const { id } = await params;

    const issueId = issueIdSchema.parse(id);

    await deleteUserIssue(
      user.id,
      issueId
    );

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

export async function updateIssueController(
  request,
  { params }
) {
  try {
    assertTrustedOrigin(request);

    const user = await requireUser();

    const { id } = await params;

    const issueId = issueIdSchema.parse(id);

    const data = await parseBody(
      request,
      updateIssueSchema
    );

    const issue = await updateUserIssue(
      user.id,
      issueId,
      data
    );

    return Response.json(
      { issue },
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