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

type FailureReason = ReturnType<typeof getFailureReason>;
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
  // The only clinic is chosen in advance. Once something is written, that text
  // was meant for the clinic shown at that time and for no other.
  const soleClinicId = clinics.length === 1 ? clinics[0].id : "";
  const [assumedClinicId, setAssumedClinicId] = useState(soleClinicId);
  // An empty id means that nothing was chosen by hand.
  const findClinic = (id: string) =>
    clinics.find(
      (clinic) =>
        clinic.id === (id || (assumedClinicId === soleClinicId && soleClinicId)),
    );
  const { mutateAsync: send } = useSendClinicNotification();
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<
    SendClinicNotificationInput,
    unknown,
    SendClinicNotificationValues
  >({
    resolver: zodResolver(sendClinicNotificationSchema(findClinic)),
    defaultValues: { title: "", message: "", clinic: "" },
  });
  if (!isDirty && assumedClinicId !== soleClinicId) {
    setAssumedClinicId(soleClinicId);
  }
  // Before the other fields are registered, because the first invalid one in
  // that order gets the focus.
  const { field: clinicField } = useController({ control, name: "clinic" });
  const clinic = findClinic(clinicField.value);
  const [submitError, setSubmitError] = useState<FailureReason | null>(null);
  const { draft, isSending, askToConfirm, focusAfterClosing, dialogProps } =
    useConfirmSend<SendClinicNotificationValues>({
      send,
      onSent: (count, sent, { hasLeft, isOnScreen }) => {
        if (count === 0) {
          // Nothing was sent, so the text is kept for another clinic.
          showClinicProblem("no_customers", sent, !isOnScreen);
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
      onFailed: (error, sent, isOnScreen) => showError(error, sent, !isOnScreen),
    });

  // The clinics can be loaded again after an attempt, so whatever this form
  // finds by itself is about the clinic that is in the field now.
  function getClinicError() {
    if (errors.clinic?.type === "server") {
      return t(`errors.${errors.clinic.message}`);
    }
    if (clinic) {
      return clinic.is_active ? undefined : t("errors.clinic_inactive");
    }
    // Without any clinic, the field already says so.
    return errors.clinic && clinics.length ? t("errors.clinic") : undefined;
  }

  // The shared text for an unknown result points to the notification list, where
  // a clinic admin does not see what they sent.
  const describeFailure = (reason: FailureReason) =>
    reason === "unknown" ? t("errors.unknown") : sendT(`errors.${reason}`);

  // A problem in a form that nobody sees would look like a success.
  function warnElsewhere(description: string) {
    toast.add({ type: "error", description, priority: "high" });
  }

  function showClinicProblem(
    problem: ClinicProblem,
    sent: SendClinicNotificationValues,
    isElsewhere: boolean,
  ) {
    if (isElsewhere) warnElsewhere(t(`errors.${problem}`));
    // Otherwise a clinic that is chosen in advance later gets this message.
    setValue("clinic", sent.clinic.id);
    setError("clinic", { type: "server", message: problem });
    focusAfterClosing(CLINIC_FIELD_ID);
  }

  function showError(
    error: unknown,
    sent: SendClinicNotificationValues,
    isElsewhere: boolean,
  ) {
    const problem = getClinicProblem(error);
    if (problem) {
      showClinicProblem(problem, sent, isElsewhere);
      return;
    }

    const reason = getFailureReason(error);
    if (isElsewhere) warnElsewhere(describeFailure(reason));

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
    setSubmitError(reason);
  }

  return (
    <SendFormLayout
      isSending={isSending}
      error={submitError && describeFailure(submitError)}
      cancelHref={NOTIFICATION_CENTER_PATHS.clinic_admin}
      onSubmit={(event) => {
        setSubmitError(null);
        void handleSubmit(askToConfirm)(event);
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
        error={getClinicError()}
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
