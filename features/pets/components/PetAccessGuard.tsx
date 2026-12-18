import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { ApiError } from "@/lib/errors";

type View = "list" | "details";

export function PetRequestError({
  error, retry, view,
}: {
  error: Error;
  retry: () => void;
  view: View;
}) {
  const t = useTranslations("pets");
  const status = error instanceof ApiError ? error.statusCode : undefined;
  const messages: Record<number, string> = {
    401: t("sign_in_required"),
    403: t("forbidden"),
  };
  if (view === "details") {
    messages[400] = t("details.invalid_id");
    messages[404] = t("details.not_found");
  }
  const message = status && messages[status];

  return (
    <div className="rounded-2xl border bg-card p-6 text-center sm:p-12">
      <p role="alert">{message || t(view === "details" ? "details.load_error" : "load_error")}</p>
      {!message && (
        <Button className="mt-4 min-h-11 rounded-xl hover:bg-(--pet-hover)" onClick={retry}>
          {t("retry")}
        </Button>
      )}
    </div>
  );
}

export function PetAccessGuard({
  view, fallback, children,
}: {
  view: View;
  fallback: ReactNode;
  children: (userId: string, checking: boolean) => ReactNode;
}) {
  const t = useTranslations("pets");
  const profile = useProfileIdentity();
  if (profile.isPending || (profile.isError && profile.isFetching)) return fallback;
  if (profile.isError) {
    return <PetRequestError view={view} error={profile.error} retry={() => void profile.refetch()} />;
  }

  const { id, roles } = profile.data;
  // The API gives ADMIN precedence, even for accounts with both roles.
  if (!roles.includes("CUSTOMER") || roles.includes("ADMIN")) {
    return <p role="alert" className="rounded-2xl border bg-card p-6 text-center sm:p-12">{t("forbidden")}</p>;
  }
  return children(id, profile.isFetching);
}
