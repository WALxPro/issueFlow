import { apiRequest } from "@/lib/api-client";

export function createIssue(data) {
  return apiRequest("/api/issues", {
    method: "POST",
    body: data,
  });
}

export function getIssues(
  {
    search,
    status,
    priority,
    page = 1,
    limit = 10,
  },
  { signal } = {}
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search) {
    params.set("search", search);
  }

  if (status) {
    params.set("status", status);
  }

  if (priority) {
    params.set("priority", priority);
  }

  return apiRequest(
    `/api/issues?${params.toString()}`,
    { signal }
  );
}

export function getIssueById(
  issueId,
  { signal } = {}
) {
  return apiRequest(
    `/api/issues/${encodeURIComponent(issueId)}`,
    { signal }
  );
}

export function deleteIssue(issueId) {
  return apiRequest(
    `/api/issues/${encodeURIComponent(issueId)}`,
    {
      method: "DELETE",
    }
  );
}

export function updateIssue(issueId, data) {
  return apiRequest(
    `/api/issues/${encodeURIComponent(issueId)}`,
    {
      method: "PATCH",
      body: data,
    }
  );
}