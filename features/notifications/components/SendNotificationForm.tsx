"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { USER_QUERY_KEY } from "@/features/users/hooks/use-user";
import { ApiError } from "@/lib/errors";
import { useConfirmSend } from "../hooks/use-confirm-send";
import { useSendNotification } from "../hooks/use-send-notification";
import {
  sendNotificationSchema,
  type NotificationRecipient,
  type SendNotificationValues,
} from "../schemas/send-notification.schema";
import { findUnavailableRecipients } from "../utils/find-unavailable-recipients";
import { NOTIFICATION_CENTER_PATHS } from "../utils/get-notification-center-path";
import { getFailureReason, getRefusedFields } from "../utils/send-failure";
import { ConfirmSendDialog } from "./ConfirmSendDialog";
import {
  MESSAGE_FIELD_ID,
  NotificationContentFields,
  TITLE_FIELD_ID,
} from "./NotificationContentFields";
import { RECIPIENT_SEARCH_ID, RecipientPicker } from "./RecipientPicker";
import { SendFormLayout } from "./SendFormLayout";

const AUDIENCES = ["selected", "everyone"] as const;

const FIELD_IDS = {
  title: TITLE_FIELD_ID,
  message: MESSAGE_FIELD_ID,
  recipients: RECIPIENT_SEARCH_ID,
};
// The message of this error is the names, not a key.
const UNAVAILABLE = "unavailable";
const SERVER_CHECKED_FIELDS = ["title", "message", "recipients"] as const;

export function SendNotificationForm() {
  const t = useTranslations("notifications.send");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutateAsync: send } = useSendNotification();
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    reset,
    formState: { errors },
  } = useForm<SendNotificationValues>({
    resolver: zodResolver(sendNotificationSchema),
    defaultValues: {
      title: "",
      message: "",
      audience: "selected",
      recipients: [],
    },
  });
  const audience = useWatch({ control, name: "audience" });

  const [submitError, setSubmitError] = useState<string | null>(null);
  const refusedSelection = useRef<NotificationRecipient[] | null>(null);
  const { draft, isSending, askToConfirm, focusAfterClosing, dialogProps } =
    useConfirmSend<SendNotificationValues>({
      send,
      onSent: (count, _sent, { hasLeft }) => {
        toast.add({
          type: "success",
          description: t("success", { count }),
          priority: "high",
        });
        // Otherwise the kept page would offer to send the same text again.
        reset();
        if (!hasLeft) router.push(NOTIFICATION_CENTER_PATHS.admin);
      },
      onFailed: showError,
    });

  function showError(
    error: unknown,
    sent: SendNotificationValues,
    isOnScreen: boolean,
  ) {
    const reason =
      error instanceof ApiError && error.statusCode === 422
        ? "invalid_recipient"
        : getFailureReason(error);

    // An error in a form that nobody sees would look like a success.
    if (!isOnScreen) {
      toast.add({
        type: "error",
        description: t(`errors.${reason}`),
        priority: "high",
      });
    }

    if (reason === "invalid_recipient") {
      setError("recipients", { type: "server", message: reason });
      focusAfterClosing(FIELD_IDS.recipients);
      void nameRefusedRecipients(sent.recipients);
      // The list still shows them as active.
      void queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      return;
    }
    const fields = getRefusedFields(error, SERVER_CHECKED_FIELDS, (field) =>
      t(`errors.${field}`),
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

  // One request per person, so the user does not wait for it.
  async function nameRefusedRecipients(sent: NotificationRecipient[]) {
    const selection = getValues("recipients");
    refusedSelection.current = selection;
    const people = await findUnavailableRecipients(sent);

    // Not after another choice or another attempt.
    if (
      !people.length ||
      refusedSelection.current !== selection ||
      getValues("recipients") !== selection
    ) {
      return;
    }
    setError("recipients", {
      type: UNAVAILABLE,
      message: people
        .map(({ full_name, email }) => `${full_name} (${email})`)
        .join(", "),
    });
  }

  const everyone = draft?.audience === "everyone";
  const draftText = {
    title: draft?.title ?? "",
    count: draft?.recipients.length ?? 0,
  };

  return (
    <SendFormLayout
      isSending={isSending}
      error={submitError && t(`errors.${submitError}`)}
      cancelHref={NOTIFICATION_CENTER_PATHS.admin}
      onSubmit={(event) => {
        setSubmitError(null);
        void handleSubmit((values) => {
          refusedSelection.current = null;
          askToConfirm(values);
        })(event);
      }}
      dialog={
        <ConfirmSendDialog
          title={t(
            everyone ? "confirm.everyone_title" : "confirm.selected_title",
            draftText,
          )}
          description={t(
            everyone
              ? "confirm.everyone_description"
              : "confirm.selected_description",
            draftText,
          )}
          {...dialogProps}
        />
      }
    >
      <NotificationContentFields
        title={register("title")}
        message={register("message")}
        titleError={errors.title?.message}
        messageError={errors.message?.message}
      />

      <FieldSet>
        <FieldLegend variant="label" id="notification-audience">
          {t("fields.audience")}
        </FieldLegend>
        <Controller
          control={control}
          name="audience"
          render={({ field }) => (
            <RadioGroup
              aria-labelledby="notification-audience"
              className="sm:grid-cols-2"
              value={field.value}
              onValueChange={field.onChange}
            >
              {AUDIENCES.map((option) => (
                <label
                  key={option}
                  className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm hover:bg-muted/50 has-data-checked:border-primary has-data-checked:bg-primary/5"
                >
                  <RadioGroupItem value={option} className="mt-0.5" />
                  <span>
                    <span className="block font-medium">
                      {t(`audience.${option}`)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {t(`audience.${option}_hint`)}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          )}
        />
      </FieldSet>

      {audience === "selected" && (
        <Controller
          control={control}
          name="recipients"
          render={({ field, fieldState: { error } }) => (
            <RecipientPicker
              value={field.value}
              onChange={field.onChange}
              error={
                error &&
                (error.type === UNAVAILABLE
                  ? t("errors.unavailable", { names: error.message ?? "" })
                  : t(`errors.${error.message}`))
              }
              inputRef={field.ref}
            />
          )}
        />
      )}
    </SendFormLayout>
  );
}
