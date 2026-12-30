"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslations, useLocale } from "next-intl";

import { useClinicPublicList } from "@/features/clinics/hooks/use-clinic-public-list";
import type {
  ClinicListItem,
  ClinicPublicQuery,
} from "@/features/clinics/types/clinic-public.types";
import { CLINIC_LIST_PAGE_SIZE } from "@/features/clinics/constants/clinic-list";

import { ClinicPublicSearch } from "./ClinicPublicSearch";
import { ClinicPublicFilters } from "./ClinicPublicFilters";
import { ClinicPublicList } from "./ClinicPublicList";

const DEFAULT_LIMIT = CLINIC_LIST_PAGE_SIZE;
const DEFAULT_SORT_BY = "created_at";
const DEFAULT_SORT_ORDER = "DESC";

interface PublicDraft {
  clinicName: string;
  city: string;
  minPrice: string;
  maxPrice: string;
  sortBy: string;
  sortOrder: string;
}

interface AppliedFilters extends PublicDraft {
  page: number;
}

const defaultDraft: PublicDraft = {
  clinicName: "",
  city: "",
  minPrice: "",
  maxPrice: "",
  sortBy: DEFAULT_SORT_BY,
  sortOrder: DEFAULT_SORT_ORDER,
};

const defaultApplied: AppliedFilters = { ...defaultDraft, page: 1 };

function buildParams(applied: AppliedFilters): ClinicPublicQuery {
  const clinicName = applied.clinicName.trim();
  const city = applied.city.trim();
  const minPrice = applied.minPrice.trim();
  const maxPrice = applied.maxPrice.trim();

  const params: ClinicPublicQuery = {
    page: applied.page,
    limit: DEFAULT_LIMIT,
    sort_by: applied.sortBy,
    sort_order: applied.sortOrder,
  };
  if (clinicName) params.clinic_name = clinicName;
  if (city) params.city = city;
  if (minPrice !== "") params.min_price = Number(minPrice);
  if (maxPrice !== "") params.max_price = Number(maxPrice);
  return params;
}

export default function ClinicPublicPage() {
  const t = useTranslations("clinics.public");
  const locale = useLocale();

  const [draft, setDraft] = useState<PublicDraft>(defaultDraft);
  const [applied, setApplied] = useState<AppliedFilters>(defaultApplied);
  const [priceError, setPriceError] = useState<string | null>(null);

  const params = buildParams(applied);
  const query = useClinicPublicList(params);
  const { data, isPending, isError, isFetching, refetch } = query;
  const items: ClinicListItem[] = data?.items ?? [];
  const meta = data?.meta ?? {
    page: 1,
    limit: DEFAULT_LIMIT,
    total: 0,
    total_pages: 1,
  };

  function validatePrice(): string | null {
    const min = draft.minPrice.trim();
    const max = draft.maxPrice.trim();
    const minNumber = min === "" ? null : Number(min);
    const maxNumber = max === "" ? null : Number(max);

    if (minNumber !== null && (!Number.isFinite(minNumber) || minNumber < 0)) {
      return t("validation.minNonNegative");
    }
    if (maxNumber !== null && (!Number.isFinite(maxNumber) || maxNumber < 0)) {
      return t("validation.maxNonNegative");
    }
    if (minNumber !== null && maxNumber !== null && minNumber > maxNumber) {
      return t("validation.minMax");
    }
    return null;
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPriceError(null);
    setApplied({
      clinicName: draft.clinicName,
      city: draft.city,
      minPrice: applied.minPrice,
      maxPrice: applied.maxPrice,
      sortBy: applied.sortBy,
      sortOrder: applied.sortOrder,
      page: 1,
    });
  }

  function handleApplyFilters(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const validationError = validatePrice();
    if (validationError) {
      setPriceError(validationError);
      return;
    }
    setPriceError(null);
    setApplied({
      clinicName: applied.clinicName,
      city: draft.city,
      minPrice: draft.minPrice,
      maxPrice: draft.maxPrice,
      sortBy: applied.sortBy,
      sortOrder: applied.sortOrder,
      page: 1,
    });
  }

  function handleSortChange(next: { sortBy: string; sortOrder: string }) {
    setDraft((current) => ({
      ...current,
      sortBy: next.sortBy,
      sortOrder: next.sortOrder,
    }));
    setApplied((current) => ({
      ...current,
      sortBy: next.sortBy,
      sortOrder: next.sortOrder,
    }));
  }

  function handlePageChange(next: number) {
    setApplied((current) => ({ ...current, page: next }));
  }

  function handleClearAll() {
    setPriceError(null);
    setDraft({
      ...defaultDraft,
      sortBy: applied.sortBy,
      sortOrder: applied.sortOrder,
    });
    setApplied({
      ...defaultApplied,
      clinicName: applied.clinicName,
      sortBy: applied.sortBy,
      sortOrder: applied.sortOrder,
    });
  }

  return (
    <main className="w-full">
      {/* Full-width Search Hero */}
      <section
        className="
    relative -mt-4 -mx-4
    bg-primary text-primary-foreground
    md:-mt-6 md:-mx-6
  "
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t("hero.title")}
            </h1>

            <p className="mt-2 text-sm text-primary-foreground/80 sm:text-base">
              {t("hero.description")}
            </p>
          </div>

          <ClinicPublicSearch
            values={{
              clinicName: draft.clinicName,
              city: draft.city,
            }}
            onChange={(next) =>
              setDraft((current) => ({ ...current, ...next }))
            }
            onSubmit={handleSearchSubmit}
          />
        </div>
      </section>

      {/* Clinic Results */}
      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <ClinicPublicFilters
              values={{
                city: draft.city,
                minPrice: draft.minPrice,
                maxPrice: draft.maxPrice,
              }}
              onChange={(next) =>
                setDraft({
                  ...draft,
                  city: next.city,
                  minPrice: next.minPrice,
                  maxPrice: next.maxPrice,
                })
              }
              onApply={handleApplyFilters}
              onClear={handleClearAll}
              error={priceError}
            />
          </aside>

          <section className="min-w-0">
            <ClinicPublicList
              items={items}
              meta={meta}
              isPending={isPending}
              isFetching={isFetching}
              isError={isError}
              onRetry={() => void refetch()}
              onClear={handleClearAll}
              sortBy={applied.sortBy}
              sortOrder={applied.sortOrder}
              onSortChange={handleSortChange}
              onPageChange={handlePageChange}
              locale={locale}
            />
          </section>
        </div>
      </section>
    </main>
  );
}
