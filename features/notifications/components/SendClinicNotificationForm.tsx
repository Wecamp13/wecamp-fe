"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useController, useForm } from "react-hook-form";

import { toast } from "@/components/ui/toast";
import type { Clinic } from "@/features/clinics/types/clinic.types";
import { ApiError } from "@/lib/errors";
import { useConfirmSend } from "../hooks/use-confirm-send";
import { useSendClinicNotification } from "../hooks/use-send-clinic-notification";
import {
  findChosenClinic,
  sendClinicNotificationSchema,
  type SendClinicNotificationInput,
  type SendClinicNotificationValues,
} from "../schemas/send-clinic-notification.schema";
import { NOTIFICATION_CENTER_PATHS } from "../utils/get-notification-center-path";
import { getFailureReason, getRefusedFields } from "../utils/send-failure";
import { CLINIC_FIELD_ID, ClinicSelect } from "./ClinicSelect";
import { ConfirmSendDialog } from "./ConfirmSendDialog";
import {
  MESSAGE_FIELD_ID,
  NotificationContentFields,
  TITLE_FIELD_ID,
} from "./NotificationContentFields";
import { SendFormLayout } from "./SendFormLayout";

const FIELD_IDS = { title: TITLE_FIELD_ID, message: MESSAGE_FIELD_ID };
const SERVER_CHECKED_FIELDS = ["title", "message"] as const;

type ClinicProblem = "clinic_unavailable" | "clinic_inactive" | "no_customers";

// Answers that are about the clinic rather than the text.
function getClinicProblem(error: unknown): ClinicProblem | null {
  const status = error instanceof ApiError ? error.statusCode : 0;

  if (status === 404) return "clinic_unavailable";
  if (status === 422) return "clinic_inactive";
  return null;
}

export function SendClinicNotificationForm({ clinics }: { clinics: Clinic[] }) {
  const t = useTranslations("notifications.clinic_send");
  const sendT = useTranslations("notifications.send");
  const router = useRouter();
  const { mutateAsync: send } = useSendClinicNotification();
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors },
  } = useForm<
    SendClinicNotificationInput,
    unknown,
    SendClinicNotificationValues
  >({
    resolver: zodResolver(sendClinicNotificationSchema(clinics)),
    defaultValues: { title: "", message: "", clinic: "" },
  });
  // Before the other fields are registered, because the first invalid one in
  // that order gets the focus.
  const { field: clinicField } = useController({ control, name: "clinic" });
  const clinic = findChosenClinic(clinics, clinicField.value);
  const clinicProblem =
    errors.clinic?.message ??
    (clinic && !clinic.is_active ? "clinic_inactive" : undefined);
  // Already translated.
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { draft, isSending, askToConfirm, focusAfterClosing, dialogProps } =
    useConfirmSend<SendClinicNotificationValues>({
      send,
      onSent: (count, sent, hasLeft) => {
        if (count === 0) {
          // Nothing was sent, so the text is kept for another clinic.
          showClinicProblem("no_customers", hasLeft);
          return;
        }
        toast.add({
          type: "success",
          description: t("success", { count, clinic: sent.clinic.name }),
          priority: "high",
        });
        // Otherwise the kept page would offer to send the same text again.
        reset();
        if (!hasLeft) router.push(NOTIFICATION_CENTER_PATHS.clinic_admin);
      },
      onFailed: (error, _sent, isOnScreen) => showError(error, !isOnScreen),
    });

  // A problem in a form that nobody sees would look like a success.
  function warnElsewhere(description: string) {
    toast.add({ type: "error", description, priority: "high" });
  }

  function showClinicProblem(problem: ClinicProblem, isElsewhere: boolean) {
    if (isElsewhere) warnElsewhere(t(`errors.${problem}`));
    setError("clinic", { type: "server", message: problem });
    focusAfterClosing(CLINIC_FIELD_ID);
  }

  function showError(error: unknown, isElsewhere: boolean) {
    const problem = getClinicProblem(error);
    if (problem) {
      showClinicProblem(problem, isElsewhere);
      return;
    }

    const reason = getFailureReason(error);
    // The shared text points to the notification list, where a clinic admin
    // does not see what they sent.
    const description =
      reason === "unknown" ? t("errors.unknown") : sendT(`errors.${reason}`);
    if (isElsewhere) warnElsewhere(description);

    const fields = getRefusedFields(error, SERVER_CHECKED_FIELDS, (field) =>
      sendT(`errors.${field}`),
    );
    for (const field of fields) {
      setError(field, { type: "server", message: field });
    }
    if (fields.length) {
      focusAfterClosing(FIELD_IDS[fields[0]]);
      return;
    }
    setSubmitError(description);
  }

  return (
    <SendFormLayout
      isSending={isSending}
      error={submitError}
      cancelHref={NOTIFICATION_CENTER_PATHS.clinic_admin}
      onSubmit={(event) => {
        setSubmitError(null);
        void handleSubmit((values) => {
          // From here on it is a choice. If this clinic goes away, the one that
          // is left must not take its place.
          setValue("clinic", values.clinic.id);
          askToConfirm(values);
        })(event);
      }}
      dialog={
        <ConfirmSendDialog
          title={t("confirm.title")}
          description={t("confirm.description", {
            title: draft?.title ?? "",
            clinic: draft?.clinic.name ?? "",
          })}
          {...dialogProps}
        />
      }
    >
      <ClinicSelect
        clinics={clinics}
        value={clinic}
        error={clinicProblem && t(`errors.${clinicProblem}`)}
        onChange={clinicField.onChange}
        onBlur={clinicField.onBlur}
        triggerRef={clinicField.ref}
      />
      <NotificationContentFields
        title={register("title")}
        message={register("message")}
        titleError={errors.title?.message}
        messageError={errors.message?.message}
      />
    </SendFormLayout>
  );
}
