"use client";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  logoutAccount,
} from "@/features/auth/auth.api";

export const navigation = {
  replace(path) {
    window.location.replace(path);
  },
};

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logoutAccount,

    retry: false,

    onSuccess: async () => {
      await queryClient.cancelQueries();

      queryClient.clear();

      navigation.replace("/login");
    },
  });
}