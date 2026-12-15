import { apiRequest } from "@/lib/api-client";

export function createIssue(data) {
  return apiRequest("/api/issues", {
    method: "POST",
    body: data,
  });
}

export async function getIssues() {
  throw new Error("Not implemented");
}