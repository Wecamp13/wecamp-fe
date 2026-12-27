"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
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
  type NotificationRecipient,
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

// A key under `errors`.
function getFailureReason(error: unknown) {
  const status = error instanceof ApiError ? error.statusCode : 0;

  if (status === 422) return "invalid_recipient";
  if (status === 403) return "forbidden";
  if (status >= 400 && status < 500) return "failed";
  // No answer, or a server failure: it may have been sent.
  return "unknown";
}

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

  // What the dialog describes is exactly what gets sent.
  const [draft, setDraft] = useState<SendNotificationValues | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  // A second click can arrive before the button is drawn as disabled.
  const sendingRef = useRef(false);
  // The dialog can still be clicked while it fades out, after the answer. Every
  // confirmation has its own draft, so one draft is one request.
  const sentDraft = useRef<SendNotificationValues | null>(null);
  const focusAfterDialog = useRef<string | null>(null);
  const refusedSelection = useRef<NotificationRecipient[] | null>(null);

  // Next.js keeps this page alive after leaving it. The answer to a request can
  // then arrive while the user is somewhere else.
  const isOnScreen = useRef(false);
  const hasLeftSinceSending = useRef(false);
  useEffect(() => {
    isOnScreen.current = true;
    return () => {
      isOnScreen.current = false;
      hasLeftSinceSending.current = true;
      setIsConfirming(false);
    };
  }, []);

  function showError(error: unknown, sent: SendNotificationValues) {
    const reason = getFailureReason(error);

    // An error in a form that nobody sees would look like a success.
    if (!isOnScreen.current) {
      toast.add({
        type: "error",
        description: t(`errors.${reason}`),
        priority: "high",
      });
    }

    if (reason === "invalid_recipient") {
      setError("recipients", { type: "server", message: reason });
      focusAfterDialog.current = FIELD_IDS.recipients;
      void nameRefusedRecipients(sent.recipients);
      // The list still shows them as active.
      void queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
      return;
    }
    if (error instanceof ApiError && error.statusCode === 400) {
      // The API lists its messages without naming the fields. They are the same
      // sentences as here, in the same language, which tells the field.
      const fields = SERVER_CHECKED_FIELDS.filter((field) =>
        error.serverMessage.includes(t(`errors.${field}`)),
      );
      for (const field of fields) {
        setError(field, { type: "server", message: field });
      }
      if (fields.length) {
        focusAfterDialog.current = FIELD_IDS[fields[0]];
        return;
      }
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

  async function confirmSend() {
    if (!draft || sendingRef.current || sentDraft.current === draft) return;
    sendingRef.current = true;
    sentDraft.current = draft;
    hasLeftSinceSending.current = false;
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
      if (!hasLeftSinceSending.current) {
        router.push(NOTIFICATION_CENTER_PATHS.admin);
      }
    } catch (error) {
      showError(error, draft);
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
      aria-busy={isSending}
      onSubmit={(event) => {
        setSubmitError(null);
        void handleSubmit((values) => {
          focusAfterDialog.current = null;
          refusedSelection.current = null;
          setDraft(values);
          setIsConfirming(true);
        })(event);
      }}
    >
      {/* Someone who left and came back would otherwise write a new text here,
          which the end of the earlier request then clears. */}
      <div
        inert={isSending}
        className="space-y-6 transition-opacity inert:opacity-60"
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
      </div>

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
          {isSending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t(isSending ? "confirm.sending" : "submit")}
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
