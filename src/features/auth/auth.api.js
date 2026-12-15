import { apiRequest } from "@/lib/api-client";

export function registerAccount(data) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: data,
  });
}

export function loginAccount(data) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: data,
  });
}