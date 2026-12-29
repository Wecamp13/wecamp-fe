"use client";

import { useTranslations } from "next-intl";

import { NOTIFICATION_CENTER_PATHS } from "../utils/get-notification-center-path";
import { SendNotificationForm } from "./SendNotificationForm";
import { SendPageLayout } from "./SendPageLayout";

export function SendNotificationPage() {
  const t = useTranslations("notifications.send");

  return (
    <SendPageLayout
      title={t("title")}
      description={t("description")}
      backHref={NOTIFICATION_CENTER_PATHS.admin}
    >
      {(userId) => <SendNotificationForm key={userId} />}
    </SendPageLayout>
  );
}
