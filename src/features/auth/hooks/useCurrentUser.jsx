"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getCurrentUserAccount,
} from "@/features/auth/auth.api";

export function useCurrentUser() {
  return useQuery({
    queryKey: ["auth", "current-user"],

    queryFn: ({ signal }) =>
      getCurrentUserAccount({ signal }),

    select: (data) => data.user,

    retry: false,

    staleTime: 0,
  });
}