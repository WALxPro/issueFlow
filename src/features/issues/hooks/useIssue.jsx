"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getIssueById,
} from "@/features/issues/issue.api";

export function useIssue(issueId) {
  return useQuery({
    queryKey: [
      "issues",
      "detail",
      issueId,
    ],

    queryFn: ({ signal }) =>
      getIssueById(issueId, { signal }),

    enabled: Boolean(issueId),

    staleTime: 30_000,

    retry: false,
  });
}