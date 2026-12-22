import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

export function ClinicListSkeleton() {
  const t = useTranslations("clinics");

  return (
    <div
      role="status"
      aria-busy="true"
      className="divide-y rounded-2xl border bg-card"
    >
      <span className="sr-only">{t("loading")}</span>
      {["first", "second", "third"].map((key) => (
        <div
          key={key}
          aria-hidden
          className="flex items-center gap-4 p-4 sm:gap-5 sm:p-6"
        >
          <Skeleton className="size-16 rounded-2xl motion-reduce:animate-none sm:size-20" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-40 motion-reduce:animate-none" />
            <Skeleton className="h-4 w-full max-w-md motion-reduce:animate-none" />
            <Skeleton className="h-4 w-48 motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
}
