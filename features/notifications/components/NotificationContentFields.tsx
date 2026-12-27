"use client";

import { useTranslations } from "next-intl";
import type { UseFormRegisterReturn } from "react-hook-form";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const TITLE_FIELD_ID = "notification-title";
export const MESSAGE_FIELD_ID = "notification-message";

interface NotificationContentFieldsProps {
  title: UseFormRegisterReturn;
  message: UseFormRegisterReturn;
  // Keys under `notifications.send.errors`.
  titleError?: string;
  messageError?: string;
}

// What every announcement has, whoever sends it.
export function NotificationContentFields({
  title,
  message,
  titleError,
  messageError,
}: NotificationContentFieldsProps) {
  const t = useTranslations("notifications.send");

  return (
    <>
      <Field data-invalid={Boolean(titleError)}>
        <FieldLabel htmlFor={TITLE_FIELD_ID}>{t("fields.title")}</FieldLabel>
        <Input
          id={TITLE_FIELD_ID}
          type="text"
          autoComplete="off"
          aria-required="true"
          aria-invalid={Boolean(titleError)}
          aria-describedby={titleError && `${TITLE_FIELD_ID}-error`}
          {...title}
        />
        {titleError && (
          <FieldError id={`${TITLE_FIELD_ID}-error`}>
            {t(`errors.${titleError}`)}
          </FieldError>
        )}
      </Field>
      <Field data-invalid={Boolean(messageError)}>
        <FieldLabel htmlFor={MESSAGE_FIELD_ID}>
          {t("fields.message")}
        </FieldLabel>
        <Textarea
          id={MESSAGE_FIELD_ID}
          rows={5}
          className="min-h-32"
          aria-required="true"
          aria-invalid={Boolean(messageError)}
          aria-describedby={messageError && `${MESSAGE_FIELD_ID}-error`}
          {...message}
        />
        {messageError && (
          <FieldError id={`${MESSAGE_FIELD_ID}-error`}>
            {t(`errors.${messageError}`)}
          </FieldError>
        )}
      </Field>
    </>
  );
}
