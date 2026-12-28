import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { PetListMeta } from "../types/pet.types";

interface Props {
  meta: PetListMeta;
  busy: boolean;
  onChange: (page: number) => void;
  labels?: "pets.pagination" | "pets.vaccinationHistory.pagination";
}

export function PetListPagination({ meta, busy, onChange, labels = "pets.pagination" }: Props) {
  const t = useTranslations("pets.pagination");
  const translateList = useTranslations(labels);
  const { page, total, limit, total_pages: pages } = meta;
  if (pages <= 1) return null;

  const start = Math.max(1, Math.min(page - 1, pages - 2));
  const visible = Array.from({ length: Math.min(3, pages) }, (_, i) => start + i);

  return (
    <nav aria-label={translateList("label")} className="flex flex-wrap items-center justify-center gap-3 sm:justify-between">
      <p className="hidden text-sm text-muted-foreground sm:block">
        {translateList("range", { from: (page - 1) * limit + 1, to: Math.min(page * limit, total), total })}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          className="size-11 rounded-xl bg-card"
          aria-label={t("previous")}
          disabled={busy || page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <span className="text-sm sm:hidden">{t("position", { page, pages })}</span>
        {visible.map((number) => (
          <Button
            key={number}
            variant={number === page ? "default" : "ghost"}
            aria-current={number === page ? "page" : undefined}
            aria-label={t("go", { page: number })}
            className="hidden size-11 rounded-xl aria-[current=page]:hover:bg-(--pet-hover) sm:inline-flex"
            disabled={busy}
            onClick={() => onChange(number)}
          >
            {number}
          </Button>
        ))}
        <Button
          variant="outline"
          className="size-11 rounded-xl bg-card"
          aria-label={t("next")}
          disabled={busy || page >= pages}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
