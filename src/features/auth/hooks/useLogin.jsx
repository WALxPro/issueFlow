"use client";

import { useMutation } from "@tanstack/react-query";

import { loginAccount } from "@/features/auth/auth.api";

export function useLogin() {
  return useMutation({
    mutationFn: loginAccount,
    retry: false,
  });
}