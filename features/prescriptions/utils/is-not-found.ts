import { ApiError } from "@/lib/errors";

// The API answers 400 for an id that is not a UUID.
export function isNotFound(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.statusCode === 400 || error.statusCode === 404)
  );
}
