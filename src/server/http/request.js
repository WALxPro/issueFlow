import "server-only";

import { ApiError } from "@/server/http/errors";

export async function parseBody(request, schema) {
  let body;

  try {
    body = await request.json();
  } catch {
    throw new ApiError(
      400,
      "BAD_REQUEST",
      "Invalid JSON request body"
    );
  }

  return schema.parse(body);
}