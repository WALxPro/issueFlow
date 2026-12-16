import "server-only";

import {
  createIssue,
  listIssues,
  findIssueById,
  deleteIssue,
  updateIssue,
} from "@/server/modules/issues/issue.repository";

import { ApiError } from "@/server/http/errors";

export async function createUserIssue(
  userId,
  { title, description, priority = "MEDIUM" }
) {
  return createIssue(userId, {
    title,
    description: description?.trim() || null,
    priority,
  });
}

export async function listUserIssues(
  userId,
  { search, status, priority, page, limit }
) {
  const skip = (page - 1) * limit;

  const { issues, total } = await listIssues(
    userId,
    {
      search,
      status,
      priority,
      skip,
      take: limit,
    }
  );

  return {
    issues,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getUserIssue(
  userId,
  issueId
) {
  const issue = await findIssueById(
    userId,
    issueId
  );

  if (!issue) {
    throw new ApiError(
      404,
      "NOT_FOUND",
      "Issue not found"
    );
  }

  return issue;
}

export async function deleteUserIssue(
  userId,
  issueId
) {
  const deleted = await deleteIssue(
    userId,
    issueId
  );

  if (!deleted) {
    throw new ApiError(
      404,
      "NOT_FOUND",
      "Issue not found"
    );
  }
}

export async function updateUserIssue(
  userId,
  issueId,
  data
) {
  const changes = {};

  if (data.title !== undefined) {
    changes.title = data.title;
  }

  if (data.description !== undefined) {
    changes.description =
      data.description.trim() || null;
  }

  if (data.status !== undefined) {
    changes.status = data.status;
  }

  if (data.priority !== undefined) {
    changes.priority = data.priority;
  }

  const issue = await updateIssue(
    userId,
    issueId,
    changes
  );

  if (!issue) {
    throw new ApiError(
      404,
      "NOT_FOUND",
      "Issue not found"
    );
  }

  return issue;
}