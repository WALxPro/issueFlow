export class ApiClientError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);

    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(
  endpoint,
  { method = "GET", body, signal } = {}
) {
  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(endpoint, {
      method,
      headers,
      credentials: "same-origin",
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    throw new ApiClientError(
      "Unable to connect. Please try again.",
      { code: "NETWORK_ERROR" }
    );
  }

  if (response.status === 204) {
    return null;
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new ApiClientError(
      "Unexpected server response. Please try again.",
      {
        status: response.status,
        code: "INVALID_RESPONSE",
      }
    );
  }

  if (!response.ok) {
    throw new ApiClientError(
      data?.error?.message ?? "Something went wrong.",
      {
        status: response.status,
        code: data?.error?.code ?? "REQUEST_FAILED",
        details: data?.error?.details,
      }
    );
  }

  return data;
}