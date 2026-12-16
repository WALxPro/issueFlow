import "server-only";
import { ZodError } from "zod";
import { unstable_rethrow } from "next/navigation";

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function handleError(error) {
  unstable_rethrow(error);

  if (error instanceof ApiError) {
    return Response.json(
      {
        error: {
          code: error.code,
          message: error.message,
        },
      },
      {
        status: error.status,
      }
    );
  }

  if (error instanceof ZodError) {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          details: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      {
        status: 400,
      }
    );
  }

  console.error("Unexpected API error");

  return Response.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong",
      },
    },
    {
      status: 500,
    }
  );
}