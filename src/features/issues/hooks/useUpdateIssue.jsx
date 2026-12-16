"use client";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  updateIssue,
} from "@/features/issues/issue.api";

export function useUpdateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ issueId, data }) =>
      updateIssue(issueId, data),

    retry: false,

    onSuccess: async (response, { issueId }) => {
      const detailKey = [
        "issues",
        "detail",
        issueId,
      ];

      await queryClient.cancelQueries({
        queryKey: detailKey,
        exact: true,
      });

      queryClient.setQueryData(
        detailKey,
        response
      );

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