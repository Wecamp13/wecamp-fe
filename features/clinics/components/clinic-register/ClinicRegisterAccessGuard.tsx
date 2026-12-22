"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { ApiError } from "@/lib/errors";

function StatusCard({ children }: { children: ReactNode }) {
  const t = useTranslations("clinicRegister");

  return (
    <Card className="min-w-0 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
      <CardHeader>
        <CardTitle className="text-lg font-bold text-foreground sm:text-xl">
          {t("form.title")}
        </CardTitle>
        <CardDescription>{t("form.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-0 pb-6">{children}</CardContent>
    </Card>
  );
}

export default function ClinicRegisterAccessGuard({
  children,
}: {
  children: ReactNode;
}) {
  const t = useTranslations("clinicRegister");
  const profile = useProfileIdentity();

  if (profile.isPending || (profile.isError && profile.isFetching)) {
    return (
      <StatusCard>
        <p
          role="status"
          className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {t("access.loading")}
        </p>
      </StatusCard>
    );
  }

  if (profile.isError) {
    const status =
      profile.error instanceof ApiError ? profile.error.statusCode : undefined;

    if (status === 401) {
      return (
        <StatusCard>
          <p role="alert" className="text-center text-sm text-muted-foreground">
            {t("access.signInRequired")}
          </p>
          <Link
            href="/login"
            className={buttonVariants({
              className:
                "w-full justify-center bg-[#853653] text-white hover:bg-[#6F2D45] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/80",
            })}
          >
            {t("access.signIn")}
          </Link>
        </StatusCard>
      );
    }

    if (status === 403) {
      return (
        <StatusCard>
          <p role="alert" className="text-center text-sm text-muted-foreground">
            {t("access.forbidden")}
          </p>
        </StatusCard>
      );
    }

    return (
      <StatusCard>
        <div
          role="alert"
          className="flex flex-col items-center gap-3 text-center"
        >
          <AlertCircle
            className="size-6 text-destructive"
            aria-hidden="true"
          />
          <p className="text-sm text-muted-foreground">
            {t("access.loadError")}
          </p>
          <Button variant="outline" onClick={() => void profile.refetch()}>
            <RefreshCw className="size-4" aria-hidden="true" />
            {t("access.retry")}
          </Button>
        </div>
      </StatusCard>
    );
  }

  const { roles } = profile.data;

  if (!roles.includes("CUSTOMER") || roles.includes("ADMIN")) {
    return (
      <StatusCard>
        <p role="alert" className="text-center text-sm text-muted-foreground">
          {t("access.forbidden")}
        </p>
      </StatusCard>
    );
  }

  return <>{children}</>;
}
