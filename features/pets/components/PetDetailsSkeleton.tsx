import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

export function PetDetailsSkeleton() {
  const t = useTranslations("pets.details");
  return (
    <div role="status" aria-busy="true" className="space-y-8 motion-reduce:[&_*]:animate-none">
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden className="flex items-center gap-4">
        <Skeleton className="size-16 rounded-2xl bg-secondary sm:size-20" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-36 bg-secondary" />
          <Skeleton className="h-5 w-24 bg-secondary" />
        </div>
      </div>
      <div aria-hidden className="grid gap-6 md:grid-cols-2">
        {["identity", "physical"].map((key) => (
          <div key={key} className="space-y-4">
            <Skeleton className="h-8 w-48 bg-secondary" />
            <Skeleton className="h-56 rounded-2xl border bg-card" />
          </div>
        ))}
      </div>
      <Skeleton aria-hidden className="h-28 rounded-2xl border bg-card" />
    </div>
  );
}
