"use client";

import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

export function ClinicDetailsSkeleton() {
  const t = useTranslations("clinics.details");

  return (
    <div
      role="status"
      aria-busy="true"
      className="space-y-6 rounded-2xl border bg-card p-6 sm:p-8"
    >
      <span className="sr-only">{t("loading")}</span>
      <div
        aria-hidden
        className="flex flex-col gap-5 sm:flex-row sm:items-start"
      >
        <Skeleton className="size-24 rounded-2xl motion-reduce:animate-none sm:size-32" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-8 w-56 motion-reduce:animate-none" />
          <Skeleton className="h-4 w-full max-w-md motion-reduce:animate-none" />
          <Skeleton className="h-4 w-40 motion-reduce:animate-none" />
        </div>
      </div>
      <Skeleton
        aria-hidden
        className="h-24 w-full rounded-xl motion-reduce:animate-none"
      />
    </div>
  );
}
