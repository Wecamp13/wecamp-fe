"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { ClinicPublicCard } from "./ClinicPublicCard";
import { ClinicPublicEmpty } from "./ClinicPublicEmpty";
import { ClinicPublicPagination } from "./ClinicPublicPagination";
import { ClinicPublicSort } from "./ClinicPublicSort";
import { ClinicPublicSkeleton } from "./ClinicPublicSkeleton";
import type { ClinicListItem } from "@/features/clinics/types/clinic-public.types";

interface ClinicPublicListMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

interface ClinicPublicListProps {
  items: ClinicListItem[];
  meta: ClinicPublicListMeta;
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  onRetry: () => void;
  onClear: () => void;
  sortBy: string;
  sortOrder: string;
  onSortChange: (next: { sortBy: string; sortOrder: string }) => void;
  onPageChange: (page: number) => void;
  locale: string;
}

export function ClinicPublicList({
  items,
  meta,
  isPending,
  isFetching,
  isError,
  onRetry,
  onClear,
  sortBy,
  sortOrder,
  onSortChange,
  onPageChange,
  locale,
}: ClinicPublicListProps) {
  const t = useTranslations("clinics.public");
  const tc = useTranslations("clinics");
  const { page, limit, total, total_pages: pages } = meta;

  if (isPending || (isError && isFetching)) {
    return <ClinicPublicSkeleton />;
  }

  if (isError) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <p role="alert" className="text-sm">
          {t("error.title")}
        </p>
        <Button
          className="mt-4 min-h-10 rounded-lg"
          onClick={onRetry}
        >
          {t("error.retry")}
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return <ClinicPublicEmpty onClear={onClear} />;
  }

  return (
    <>
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-xl leading-8 font-semibold">
          {t("list.heading")}
        </h2>
        <div className="flex flex-col sm:flex-row sm:items-end sm:gap-2">
          <p
            role="status"
            className="text-sm leading-[21px] text-muted-foreground"
          >
            {isFetching ? tc("fetching") : t("results", { count: total })}
          </p>
          <ClinicPublicSort
            sortBy={sortBy}
            sortOrder={sortOrder}
            onChange={onSortChange}
          />
        </div>
      </div>

      <ul role="list" className="mt-4 divide-y rounded-lg border bg-card text-card-foreground">
        {items.map((clinic) => (
          <li key={clinic.id}>
            <ClinicPublicCard clinic={clinic} locale={locale} />
          </li>
        ))}
      </ul>

      <ClinicPublicPagination
        page={page}
        pages={pages}
        total={total}
        limit={limit}
        busy={isFetching}
        onChange={onPageChange}
      />
    </>
  );
}
