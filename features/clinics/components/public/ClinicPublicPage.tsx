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

interface PublicSearchValues {
  clinicName: string;
  city: string;
}

interface PublicFilterValues {
  serviceName: string;
  minPrice: string;
  maxPrice: string;
}

interface PublicDraft {
  search: PublicSearchValues;
  filters: PublicFilterValues;
}

interface AppliedFilters {
  search: PublicSearchValues;
  filters: PublicFilterValues;
  sortBy: string;
  sortOrder: string;
  page: number;
}

const defaultSearch: PublicSearchValues = {
  clinicName: "",
  city: "",
};

const defaultFilters: PublicFilterValues = {
  serviceName: "",
  minPrice: "",
  maxPrice: "",
};

const defaultDraft: PublicDraft = {
  search: defaultSearch,
  filters: defaultFilters,
};

const defaultApplied: AppliedFilters = {
  search: defaultSearch,
  filters: defaultFilters,
  sortBy: DEFAULT_SORT_BY,
  sortOrder: DEFAULT_SORT_ORDER,
  page: 1,
};

function buildParams(applied: AppliedFilters): ClinicPublicQuery {
  const clinicName = applied.search.clinicName.trim();
  const city = applied.search.city.trim();
  const serviceName = applied.filters.serviceName.trim();
  const minPrice = applied.filters.minPrice.trim();
  const maxPrice = applied.filters.maxPrice.trim();

  const params: ClinicPublicQuery = {
    page: applied.page,
    limit: DEFAULT_LIMIT,
    sort_by: applied.sortBy,
    sort_order: applied.sortOrder,
  };
  if (clinicName) params.clinic_name = clinicName;
  if (city) params.city = city;
  if (serviceName) params.service_name = serviceName;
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
    const min = draft.filters.minPrice.trim();
    const max = draft.filters.maxPrice.trim();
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
    setApplied((current) => ({
      ...current,
      search: { ...draft.search },
      page: 1,
    }));
  }

  function handleApplyFilters(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const validationError = validatePrice();
    if (validationError) {
      setPriceError(validationError);
      return;
    }
    setPriceError(null);
    setApplied((current) => ({
      ...current,
      filters: { ...draft.filters },
      page: 1,
    }));
  }

  function handleSortChange(next: { sortBy: string; sortOrder: string }) {
    setApplied((current) => ({
      ...current,
      sortBy: next.sortBy,
      sortOrder: next.sortOrder,
    }));
  }

  function handlePageChange(next: number) {
    setApplied((current) => ({ ...current, page: next }));
  }

  function handleClearFilters() {
    setPriceError(null);
    setDraft((current) => ({ ...current, filters: defaultFilters }));
    setApplied((current) => ({
      ...current,
      filters: defaultFilters,
      page: 1,
    }));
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
              clinicName: draft.search.clinicName,
              city: draft.search.city,
            }}
            onChange={(next) =>
              setDraft((current) => ({
                ...current,
                search: next,
              }))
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
                serviceName: draft.filters.serviceName,
                minPrice: draft.filters.minPrice,
                maxPrice: draft.filters.maxPrice,
              }}
              onChange={(next) =>
                setDraft((current) => ({
                  ...current,
                  filters: next,
                }))
              }
              onApply={handleApplyFilters}
              onClear={handleClearFilters}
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
              onClear={handleClearFilters}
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
