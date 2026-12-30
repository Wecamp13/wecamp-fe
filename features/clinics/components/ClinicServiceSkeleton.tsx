"use client";

import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

const band = "bg-primary-foreground/20 motion-reduce:animate-none";
const block =
  "rounded-lg border bg-card shadow-sm motion-reduce:animate-none";

export function ClinicServiceSkeleton() {
  const t = useTranslations("clinics.servicePage");

  return (
    <div
      role="status"
      aria-busy="true"
      className="-mx-4 -mt-4 md:-mx-6 md:-mt-6"
    >
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden>
        <div className="bg-primary">
          <div className="mx-auto w-full max-w-6xl space-y-4 px-4 pt-6 pb-8 sm:pb-10 sm:px-6 lg:px-8">
            <Skeleton className={`h-4 w-64 max-w-full ${band}`} />
            <Skeleton className={`h-9 w-1/2 ${band}`} />
            <Skeleton className={`h-6 w-72 max-w-full ${band}`} />
          </div>
        </div>
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:pb-12 lg:px-8">
          <Skeleton className={`h-80 ${block}`} />
          <Skeleton className={`h-96 ${block}`} />
        </div>
      </div>
    </div>
  );
}
