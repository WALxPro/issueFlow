import "server-only";

export function validateEnv() {
  throw new Error("Not implemented");
}

export function getEnv() {
  return validateEnv(process.env);
}