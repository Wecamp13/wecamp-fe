"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/stores/use-auth-store";
import { NOTIFICATION_CENTER_PATHS } from "../utils/get-notification-center-path";
import { SendNotificationForm } from "./SendNotificationForm";

export function SendNotificationPage() {
  const t = useTranslations("notifications.send");
  const userId = useAuthStore((state) => state.user?.id);

  return (
    <div className="w-full min-w-0 max-w-3xl space-y-5 p-3">
      <header>
        <Link
          href={NOTIFICATION_CENTER_PATHS.admin}
          className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t("back")}
        </Link>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </header>
      {/* Next.js keeps a page it leaves, so the key drops the draft of the
          previous account when another one signs in. Without the wait, it would
          also drop what was typed before the account was known. */}
      {userId ? (
        <SendNotificationForm key={userId} />
      ) : (
        <Skeleton className="h-96 w-full rounded-lg" />
      )}
    </div>
  );
}
