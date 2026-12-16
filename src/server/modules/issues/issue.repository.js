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

function escapeSearchPattern(search) {
  return search.replace(/[\\%_]/g, "\\$&");
}

export async function listIssues(
  userId,
  {
    search,
    status,
    priority,
    skip,
    take,
  }
) {
  if (
    typeof userId !== "string" ||
    !userId.trim()
  ) {
    throw new Error("User ID is required");
  }

  const where = {
    userId,
  };

  if (search) {
    where.title = {
      contains: escapeSearchPattern(search),
      mode: "insensitive",
    };
  }

  if (status) {
    where.status = status;
  }

  if (priority) {
    where.priority = priority;
  }

  const [issues, total] = await prisma.$transaction(
    [
      prisma.issue.findMany({
        where,

        select: issueSelect,

        orderBy: [
          { createdAt: "desc" },
          { id: "desc" },
        ],

        skip,
        take,
      }),

      prisma.issue.count({
        where,
      }),
    ],
    {
      isolationLevel: "RepeatableRead",
    }
  );

  return {
    issues,
    total,
  };
}

export async function findIssueById(
  userId,
  issueId
) {
  if (
    typeof userId !== "string" ||
    !userId.trim()
  ) {
    throw new Error("User ID is required");
  }

  if (
    typeof issueId !== "string" ||
    !issueId.trim()
  ) {
    throw new Error("Issue ID is required");
  }

  return prisma.issue.findFirst({
    where: {
      id: issueId,
      userId,
    },

    select: issueSelect,
  });
}

export async function deleteIssue(
  userId,
  issueId
) {
  if (
    typeof userId !== "string" ||
    !userId.trim()
  ) {
    throw new Error("User ID is required");
  }

  if (
    typeof issueId !== "string" ||
    !issueId.trim()
  ) {
    throw new Error("Issue ID is required");
  }

  const result = await prisma.issue.deleteMany({
    where: {
      id: issueId,
      userId,
    },
  });

  return result.count === 1;
}

export async function updateIssue(
  userId,
  issueId,
  data
) {
  if (
    typeof userId !== "string" ||
    !userId.trim()
  ) {
    throw new Error("User ID is required");
  }

  if (
    typeof issueId !== "string" ||
    !issueId.trim()
  ) {
    throw new Error("Issue ID is required");
  }

  try {
    return await prisma.issue.update({
      where: {
        id: issueId,
        userId,
      },

      data,

      select: issueSelect,
    });
  } catch (error) {
    if (error?.code === "P2025") {
      return null;
    }

    throw error;
  }
}