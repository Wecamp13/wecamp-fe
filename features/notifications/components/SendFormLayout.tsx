"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

interface SendFormLayoutProps {
  isSending: boolean;
  // Already translated. About the whole form, not one field.
  error: string | null;
  cancelHref: string;
  onSubmit: NonNullable<ComponentProps<"form">["onSubmit"]>;
  dialog: ReactNode;
  children: ReactNode;
}

export function SendFormLayout({
  isSending,
  error,
  cancelHref,
  onSubmit,
  dialog,
  children,
}: SendFormLayoutProps) {
  const t = useTranslations("notifications.send");

  return (
    <form
      noValidate
      className="space-y-6 rounded-lg border bg-card p-4 sm:p-6"
      aria-busy={isSending}
      onSubmit={onSubmit}
    >
      {/* Someone who left and came back would otherwise write a new text here,
          which the end of the earlier request then clears. */}
      <div
        inert={isSending}
        className="space-y-6 transition-opacity inert:opacity-60"
      >
        {children}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
        <Link
          href={cancelHref}
          className={buttonVariants({ variant: "outline", className: "h-11" })}
        >
          {t("cancel")}
        </Link>
        <Button type="submit" className="h-11" disabled={isSending}>
          {isSending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t(isSending ? "confirm.sending" : "submit")}
        </Button>
      </div>

      {dialog}
    </form>
  );
}
