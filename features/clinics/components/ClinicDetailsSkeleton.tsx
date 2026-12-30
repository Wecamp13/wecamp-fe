"use client";

import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

const band = "bg-primary-foreground/20 motion-reduce:animate-none";
const block = "border bg-card shadow-sm motion-reduce:animate-none";

export function ClinicDetailsSkeleton() {
  const t = useTranslations("clinics.details");

  return (
    <div
      role="status"
      aria-busy="true"
      className="-mx-4 -mt-4 md:-mx-6 md:-mt-6"
    >
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden>
        <div className="bg-primary">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-10 lg:px-8">
            <div className="space-y-4 lg:pb-10">
              <Skeleton className={`h-4 w-48 ${band}`} />
              <Skeleton className={`h-9 w-3/4 ${band}`} />
              <Skeleton className={`h-4 w-full max-w-md ${band}`} />
              <Skeleton className={`h-4 w-32 ${band}`} />
              <Skeleton className={`h-11 w-52 ${band}`} />
            </div>
            <div className="-mb-14 aspect-[16/10] rounded-lg border-4 border-card bg-secondary" />
          </div>
        </div>
        <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-20 pb-8 sm:px-6 sm:pb-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-8">
          <div className="space-y-6">
            <Skeleton className={`h-40 rounded-lg ${block}`} />
            <Skeleton className={`h-64 rounded-lg ${block}`} />
          </div>
          <div className="space-y-6">
            <Skeleton className={`h-64 rounded-lg ${block}`} />
            <Skeleton className={`h-72 rounded-lg ${block}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
