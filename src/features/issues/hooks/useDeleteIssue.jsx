"use client";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  deleteIssue,
} from "@/features/issues/issue.api";

export function useDeleteIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (issueId) =>
      deleteIssue(issueId),

    retry: false,

    onSuccess: async (_, issueId) => {
      const detailKey = [
        "issues",
        "detail",
        issueId,
      ];

      await queryClient.cancelQueries({
        queryKey: detailKey,
        exact: true,
      });

      queryClient.removeQueries({
        queryKey: detailKey,
        exact: true,
      });

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["issues", "list"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["issues", "stats"],
        }),
      ]);
    },
  });
}