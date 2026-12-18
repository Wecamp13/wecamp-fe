import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { ApiError } from "@/lib/errors";

const panel = "rounded-2xl border bg-card p-6 text-center sm:p-12";

export function RequestError({ error, retry, profile = false }: { error: Error; retry: () => void; profile?: boolean }) {
  const t = useTranslations("pets");
  const status = error instanceof ApiError ? error.statusCode : undefined;
  const message = status === 401 ? "sign_in_required" : status === 403 ? "forbidden" : profile ? "create.profileError" : "load_error";
  return (
    <div className={panel}>
      <p role="alert">{t(message)}</p>
      {status !== 401 && status !== 403 && (
        <Button className="mt-4 min-h-11 rounded-xl hover:bg-(--pet-hover)" onClick={retry}>
          {t("retry")}
        </Button>
      )}
    </div>
  );
}

export function PetCustomer({ children, fallback }: {
  children: (id: string, checking: boolean) => ReactNode;
  fallback: ReactNode;
}) {
  const t = useTranslations("pets");
  const profile = useProfileIdentity();
  if (profile.isPending || (profile.isError && profile.isFetching)) return fallback;
  if (profile.isError) return <RequestError profile error={profile.error} retry={() => void profile.refetch()} />;

  const { id, roles } = profile.data;
  // GET /pets gives ADMIN precedence, even for accounts with both roles.
  if (!roles.includes("CUSTOMER") || roles.includes("ADMIN")) {
    return <p role="alert" className={panel}>{t("forbidden")}</p>;
  }
  return children(id, profile.isFetching);
}
