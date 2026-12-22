"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { ApiError } from "@/lib/errors";

export function AdminPetError({ error, retry, view = "list" }: {
  error: Error;
  retry: () => void;
  view?: "list" | "profile" | "details";
}) {
  const t = useTranslations("pets");
  const status = error instanceof ApiError ? error.statusCode : undefined;
  const messages: Record<number, string> = {
    400: t(view === "details" ? "details.invalid_id" : "admin.invalid"),
    401: t("create.expired"),
    403: t("admin.forbidden"),
  };
  if (view === "details") messages[404] = t("admin.detailsMissing");
  const fallback = {
    list: "admin.error",
    profile: "create.profileError",
    details: "admin.detailsError",
  } as const;
  const message = status && messages[status];
  return (
    <div className="rounded-lg border bg-card p-8 text-center">
      <p role="alert">{message || t(fallback[view])}</p>
      {!message && <Button className="mt-4 min-h-11" onClick={retry}>{t("retry")}</Button>}
    </div>
  );
}

// Match the server fallback during hydration, even if the sidebar has populated the cache.
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function AdminPetAccessGuard({ children }: {
  children: (userId: string, checking: boolean) => ReactNode;
}) {
  const t = useTranslations("pets.admin");
  const profile = useProfileIdentity();
  const hydrated = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  if (!hydrated || profile.isPending || (profile.isError && profile.isFetching)) {
    return <p role="status" className="p-6 text-center">{t("loading")}</p>;
  }
  if (profile.isError) {
    return <AdminPetError view="profile" error={profile.error} retry={() => void profile.refetch()} />;
  }
  if (!profile.data.roles.includes("ADMIN")) {
    return <p role="alert" className="p-6 text-center">{t("forbidden")}</p>;
  }
  return children(profile.data.id, profile.isFetching);
}
