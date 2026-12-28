export function formatSentTime(createdAt: string, locale: string): string {
  return new Date(createdAt).toLocaleString(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
