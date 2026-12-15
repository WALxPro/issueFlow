import "server-only";

import prisma from "@/server/db/prisma";

const issueSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  createdAt: true,
  updatedAt: true,
};

export async function createIssue(
  userId,
  { title, description, priority }
) {
  return prisma.issue.create({
    data: {
      userId,
      title,
      description: description ?? null,
      priority,
      status: "OPEN",
    },
    select: issueSelect,
  });
}

export async function listIssues() {
  throw new Error("Not implemented");
}