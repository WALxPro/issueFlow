import "server-only";
import { ZodError } from "zod";
import { unstable_rethrow } from "next/navigation";

const SAFE_ERROR_NAMES = new Set([
  "AggregateError",
  "Error",
  "PrismaClientInitializationError",
  "PrismaClientKnownRequestError",
  "PrismaClientRustPanicError",
  "PrismaClientUnknownRequestError",
  "PrismaClientValidationError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError",
]);

const SAFE_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "EAI_AGAIN",
  "ENETUNREACH",
  "ENOTFOUND",
  "ETIMEDOUT",
  "P1000",
  "P1001",
  "P1002",
  "P1003",
  "P1008",
  "P1017",
  "P2002",
  "P2024",
  "P2025",
]);

function getUnexpectedErrorDiagnostics(error) {
  try {
    const name = error?.name;
    const code = error?.code;

    return {
      errorName: SAFE_ERROR_NAMES.has(name)
        ? name
        : "OtherError",
      ...(SAFE_ERROR_CODES.has(code) && {
        errorCode: code,
      }),
    };
  } catch {
    return {
      errorName: "OtherError",
    };
  }
}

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

  console.error(
    "Unexpected API error",
    getUnexpectedErrorDiagnostics(error)
  );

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