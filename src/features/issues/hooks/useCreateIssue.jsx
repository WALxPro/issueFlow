"use client";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createIssue,
} from "@/features/issues/issue.api";

export function useCreateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createIssue,

    retry: false,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["issues", "list"],
      });
    },
  });
}