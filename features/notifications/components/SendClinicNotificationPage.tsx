"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSenderClinics } from "../hooks/use-sender-clinics";
import { NOTIFICATION_CENTER_PATHS } from "../utils/get-notification-center-path";
import { SendClinicNotificationForm } from "./SendClinicNotificationForm";
import { SendPageLayout } from "./SendPageLayout";

export function SendClinicNotificationPage() {
  const t = useTranslations("notifications.clinic_send");

  return (
    <SendPageLayout
      title={t("title")}
      description={t("description")}
      backHref={NOTIFICATION_CENTER_PATHS.clinic_admin}
    >
      {(userId) => <SenderClinics key={userId} userId={userId} />}
    </SendPageLayout>
  );
}

function SenderClinics({ userId }: { userId: string }) {
  const t = useTranslations("notifications.clinic_send.clinic");
  const retryT = useTranslations("notifications");
  const { data: clinics, isError, isFetching, refetch } =
    useSenderClinics(userId);
  // Losing the last clinic must not take away the text, nor the message that
  // says why the notification was not sent.
  const [hasForm, setHasForm] = useState(false);
  if (clinics?.length && !hasForm) setHasForm(true);

  if (clinics && (clinics.length || hasForm)) {
    return <SendClinicNotificationForm clinics={clinics} />;
  }
  if (clinics) {
    return (
      <p role="status" className="rounded-lg border bg-card p-8 text-center">
        {t("empty")}
      </p>
    );
  }
  if (isError) {
    return (
      <div
        role="alert"
        className="space-y-4 rounded-lg border bg-card p-8 text-center"
      >
        <p>{t("load_error")}</p>
        <Button
          type="button"
          className="min-h-11"
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          {retryT("retry")}
        </Button>
      </div>
    );
  }
  return (
    <>
      <p role="status" className="sr-only">
        {t("loading")}
      </p>
      <Skeleton className="h-96 w-full rounded-lg" />
    </>
  );
}
