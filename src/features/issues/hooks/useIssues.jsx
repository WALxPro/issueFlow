"use client";

import { useQuery } from "@tanstack/react-query";

import { getIssues } from "@/features/issues/issue.api";

export function useIssues(filters) {
  return useQuery({
    queryKey: ["issues", "list", filters],

    queryFn: ({ signal }) =>
      getIssues(filters, { signal }),

    staleTime: 30_000,

    retry: false,
  });
}