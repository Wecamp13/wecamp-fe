const SEVERITY_STYLES: Record<string, string> = {
  mild:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400",
  moderate:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400",
  severe:
    "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400",
};

const NEUTRAL_STYLE =
  "border-border bg-muted text-muted-foreground dark:border-border dark:bg-muted dark:text-muted-foreground";

export function getSeverityClassName(severity: string | null | undefined) {
  const key = severity?.trim().toLowerCase();

  if (!key) {
    return NEUTRAL_STYLE;
  }

  return SEVERITY_STYLES[key] ?? NEUTRAL_STYLE;
}
