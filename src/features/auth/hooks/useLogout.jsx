"use client";

import { useRouter } from "next/navigation";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  logoutAccount,
} from "@/features/auth/auth.api";

export function useLogout() {
  const router = useRouter();

  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutAccount,

    retry: false,

    onSuccess: async () => {
      await queryClient.cancelQueries();

      queryClient.clear();

      router.replace("/login");

      router.refresh();
    },
  });
}