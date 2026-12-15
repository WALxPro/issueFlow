import "server-only";

import {
  createIssue,
  listIssues,
} from "@/server/modules/issues/issue.repository";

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

export async function getUserIssue() {
  throw new Error("Not implemented");
}