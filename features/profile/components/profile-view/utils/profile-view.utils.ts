import { useTranslations } from "next-intl";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function formatProfileDate(
  dateString: string | undefined,
  locale: string
): string {
  if (!dateString) return "";

  try {
    const date = new Date(dateString);

    if (isNaN(date.getTime())) return "";

    return format(date, "PPP", {
      locale: locale === "vi" ? vi : undefined,
    });
  } catch {
    return "";
  }
}

export function getRoleBadge(
  role: string,
  t: ReturnType<typeof useTranslations<"profile">>
) {
  const roleConfig: Record<string, { label: string; className: string }> = {
    CUSTOMER: {
      label: t("roles.customer"),
      className: "bg-blue-100 text-blue-700 border-blue-200",
    },
    ADMIN: {
      label: t("roles.system_admin"),
      className: "bg-purple-100 text-purple-700 border-purple-200",
    },
    CLINIC_ADMIN: {
      label: t("roles.clinic_admin"),
      className: "bg-green-100 text-green-700 border-green-200",
    },
  };

  return (
    roleConfig[role] ?? {
      label: role,
      className: "bg-muted text-muted-foreground",
    }
  );
}
