"use client";

import { useMutation } from "@tanstack/react-query";

import { registerAccount } from "@/features/auth/auth.api";

export function useRegister() {
  return useMutation({
    mutationFn: registerAccount,
    retry: false,
  });
}