import "server-only";

export class ApiError extends Error {}

export function handleError() {
  throw new Error("Not implemented");
}