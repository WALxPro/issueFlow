import "server-only";

import {
  createIssue,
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

export async function listUserIssues() {
  throw new Error("Not implemented");
}