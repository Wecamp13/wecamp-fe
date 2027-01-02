import { ApiError } from "@/lib/errors";

// A key under `notifications.send.errors` and `notifications.delete.errors`.
export function getFailureReason(error: unknown) {
  const status = error instanceof ApiError ? error.statusCode : 0;

  if (status === 403) return "forbidden";
  if (status >= 400 && status < 500) return "failed";
  // No answer, or a server failure: it may have been carried out.
  return "unknown";
}

// The API lists its messages without naming the fields. They are the same
// sentences as in the form, in the same language, which tells the field.
export function getRefusedFields<Field extends string>(
  error: unknown,
  fields: readonly Field[],
  getMessage: (field: Field) => string,
): Field[] {
  if (!(error instanceof ApiError) || error.statusCode !== 400) return [];

  return fields.filter((field) =>
    error.serverMessage.includes(getMessage(field)),
  );
}
