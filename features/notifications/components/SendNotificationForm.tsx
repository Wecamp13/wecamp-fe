"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Button, buttonVariants } from "@/components/ui/button";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { USER_QUERY_KEY } from "@/features/users/hooks/use-user";
import { ApiError } from "@/lib/errors";
import { useSendNotification } from "../hooks/use-send-notification";
import {
  sendNotificationSchema,
  type SendNotificationValues,
} from "../schemas/send-notification.schema";
import { findUnavailableRecipients } from "../utils/find-unavailable-recipients";
import { NOTIFICATION_CENTER_PATHS } from "../utils/get-notification-center-path";
import { ConfirmSendDialog } from "./ConfirmSendDialog";
import {
  MESSAGE_FIELD_ID,
  NotificationContentFields,
  TITLE_FIELD_ID,
} from "./NotificationContentFields";
import { RECIPIENT_SEARCH_ID, RecipientPicker } from "./RecipientPicker";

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

  // What the dialog describes is exactly what gets sent.
  const [draft, setDraft] = useState<SendNotificationValues | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  // A second click can arrive before the button is drawn as disabled.
  const sendingRef = useRef(false);
  const focusAfterDialog = useRef<string | null>(null);

  // Next.js keeps this page alive after leaving it. The answer to a request can
  // then arrive while the user is somewhere else.
  const isOnScreen = useRef(false);
  useEffect(() => {
    isOnScreen.current = true;
    return () => {
      isOnScreen.current = false;
      setIsConfirming(false);
    };
  }, []);

  async function showError(error: unknown, sent: SendNotificationValues) {
    const status = error instanceof ApiError ? error.statusCode : 0;

    if (error instanceof ApiError && status === 400) {
      // The API lists its messages without naming the fields. They are the same
      // sentences as here, in the same language, which tells the field.
      const fields = SERVER_CHECKED_FIELDS.filter((field) =>
        error.serverMessage.includes(t(`errors.${field}`)),
      );
      for (const field of fields) {
        setError(field, { type: "server", message: field });
      }
      if (fields.length) focusAfterDialog.current = FIELD_IDS[fields[0]];
      else setSubmitError("failed");
    } else if (status === 422) {
      const people = await findUnavailableRecipients(sent.recipients);
      setError(
        "recipients",
        people.length
          ? {
              type: UNAVAILABLE,
              message: people
                .map(({ full_name, email }) => `${full_name} (${email})`)
                .join(", "),
            }
          : { type: "server", message: "invalid_recipient" },
      );
      focusAfterDialog.current = FIELD_IDS.recipients;
      // The list still shows them as active.
      void queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
    } else if (status === 403) {
      setSubmitError("forbidden");
    } else if (status >= 400 && status < 500) {
      setSubmitError("failed");
    } else {
      // No answer, or a server failure: it may have been sent.
      setSubmitError("unknown");
    }
  }

  async function confirmSend() {
    if (!draft || sendingRef.current) return;
    sendingRef.current = true;
    setIsSending(true);

    try {
      const count = await send(draft);
      toast.add({
        type: "success",
        description: t("success", { count }),
        priority: "high",
      });
      // Otherwise the kept page would offer to send the same text again.
      reset();
      if (isOnScreen.current) router.push(NOTIFICATION_CENTER_PATHS.admin);
    } catch (error) {
      await showError(error, draft);
    } finally {
      sendingRef.current = false;
      setIsSending(false);
      setIsConfirming(false);
    }
  }

  const everyone = draft?.audience === "everyone";
  const draftText = {
    title: draft?.title ?? "",
    count: draft?.recipients.length ?? 0,
  };

  return (
    <form
      noValidate
      className="space-y-6 rounded-lg border bg-card p-4 sm:p-6"
      onSubmit={(event) => {
        setSubmitError(null);
        void handleSubmit((values) => {
          focusAfterDialog.current = null;
          setDraft(values);
          setIsConfirming(true);
        })(event);
      }}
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

      {submitError && (
        <p role="alert" className="text-sm text-destructive">
          {t(`errors.${submitError}`)}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
        <Link
          href={NOTIFICATION_CENTER_PATHS.admin}
          className={buttonVariants({ variant: "outline", className: "h-11" })}
        >
          {t("cancel")}
        </Link>
        <Button type="submit" className="h-11" disabled={isSending}>
          {t("submit")}
        </Button>
      </div>

      <ConfirmSendDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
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
        isSending={isSending}
        onConfirm={() => void confirmSend()}
        finalFocus={() =>
          focusAfterDialog.current
            ? document.getElementById(focusAfterDialog.current)
            : true
        }
      />
    </form>
  );
}
