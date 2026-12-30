import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

export function PetListSkeleton() {
  const t = useTranslations("pets");

  return (
    <div role="status" aria-busy="true" className="space-y-3">
      <span className="sr-only">{t("loading")}</span>

      {["first", "second", "third"].map((key) => (
        <div
          key={key}
          aria-hidden
          className="grid grid-cols-[auto_1fr] items-center gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-sm sm:grid-cols-[auto_1fr_auto] sm:gap-5 sm:p-5"
        >
          <Skeleton className="size-16 shrink-0 rounded-xl motion-reduce:animate-none sm:size-20" />

          <div className="min-w-0 space-y-2">
            <Skeleton className="h-6 w-28 motion-reduce:animate-none" />
            <Skeleton className="h-5 w-full max-w-48 motion-reduce:animate-none" />
            <Skeleton className="h-5 w-32 motion-reduce:animate-none" />
          </div>

          <Skeleton className="col-span-2 h-11 w-full rounded-lg motion-reduce:animate-none sm:col-span-1 sm:w-28" />
        </div>
      ))}
    </div>
  );
}
