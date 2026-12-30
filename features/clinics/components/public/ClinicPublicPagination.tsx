"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

interface ClinicPublicPaginationProps {
  page: number;
  pages: number;
  total: number;
  limit: number;
  busy: boolean;
  onChange: (page: number) => void;
}

export function ClinicPublicPagination({
  page,
  pages,
  total,
  limit,
  busy,
  onChange,
}: ClinicPublicPaginationProps) {
  const t = useTranslations("clinics");
  if (pages <= 1) return null;

  const start = Math.max(1, Math.min(page - 1, pages - 2));
  const visible = Array.from(
    { length: Math.min(3, pages) },
    (_, i) => start + i
  );

  return (
    <nav
      aria-label={t("pagination.label")}
      className="flex items-center justify-center gap-2 mt-4"
    >
      <p className="hidden text-sm text-muted-foreground sm:block">
        {t("pagination.range", {
          from: (page - 1) * limit + 1,
          to: Math.min(page * limit, total),
          total,
        })}
      </p>
      <Button
        variant="outline"
        className="size-9 rounded-lg bg-card"
        aria-label={t("pagination.previous")}
        disabled={busy || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft className="size-4" aria-hidden />
      </Button>
      {visible.map((number) => (
        <Button
          key={number}
          variant={number === page ? "default" : "ghost"}
          aria-current={number === page ? "page" : undefined}
          aria-label={t("pagination.go", { page: number })}
          className="hidden size-9 rounded-lg aria-[current=page]:hover:bg-(--pet-hover) sm:inline-flex"
          disabled={busy}
          onClick={() => onChange(number)}
        >
          {number}
        </Button>
      ))}
      <Button
        variant="outline"
        className="size-9 rounded-lg bg-card"
        aria-label={t("pagination.next")}
        disabled={busy || page >= pages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight className="size-4" aria-hidden />
      </Button>
    </nav>
  );
}
