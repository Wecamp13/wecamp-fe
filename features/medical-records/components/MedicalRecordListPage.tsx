"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Inbox, Search, TriangleAlert, X } from "lucide-react";

import { DataTable } from "@/components/table/DataTable";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useClinics } from "@/features/clinics/hooks/use-clinics";

import useMedicalRecord from "../hooks/use-medical-records";
import type {
  MedicalRecordArea,
  MedicalRecordQuery,
  MedicalRecordResponse,
  MedicalRecordSortBy,
  MedicalRecordSortOrder,
} from "../types/medical-record.types";
import { getMedicalRecordColumns } from "./columns";

const DEFAULT_SORT_BY: MedicalRecordSortBy = "created_at";
const DEFAULT_SORT_ORDER: MedicalRecordSortOrder = "DESC";
const DEFAULT_LIMIT = 10;
const ALL_CLINICS = "all";

const SORT_BY_OPTIONS: readonly { value: MedicalRecordSortBy }[] = [
  { value: "appointment_date" },
  { value: "examined_at" },
  { value: "created_at" },
  { value: "updated_at" },
];

const SORT_ORDER_OPTIONS: readonly { value: MedicalRecordSortOrder }[] = [
  { value: "ASC" },
  { value: "DESC" },
];

interface MedicalRecordFilters {
  clinic_id: string;
}

const DEFAULT_FILTERS: MedicalRecordFilters = {
  clinic_id: ALL_CLINICS,
};

function getBasePath(area: MedicalRecordArea) {
  return area === "admin"
    ? "/admin/medical-records"
    : "/clinic-admin/medical-records";
}

function AdminClinicFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("medical_records");
  const { data, isLoading } = useClinics({
    page: 1,
    limit: -1,
    sort_by: "name",
    sort_order: "ASC",
  });

  const clinics = data?.items ?? [];
  const selectedClinic = clinics.find((clinic) => clinic.id === value);

  return (
    <div className="grid min-w-0 gap-1.5">
      <label className="text-sm font-medium">{t("filter.clinic")}</label>

      <Select
        value={value}
        onValueChange={(next) => onChange(next ?? ALL_CLINICS)}
        disabled={isLoading}
      >
        <SelectTrigger
          aria-label={t("filter.clinic")}
          className="h-11 w-full border-border/40 focus:ring-primary/30 dark:border-border"
        >
          <SelectValue placeholder={t("filter.clinic")}>
            {isLoading
              ? t("filter.loading_clinics")
              : selectedClinic
              ? selectedClinic.name
              : t("filter.all_clinics")}
          </SelectValue>
        </SelectTrigger>

        <SelectContent>
          <SelectItem value={ALL_CLINICS}>{t("filter.all_clinics")}</SelectItem>

          {clinics.map((clinic) => (
            <SelectItem key={clinic.id} value={clinic.id}>
              {clinic.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function MedicalRecordListPage({
  area,
}: {
  area: MedicalRecordArea;
}) {
  const t = useTranslations("medical_records");
  const router = useRouter();
  const isAdmin = area === "admin";
  const basePath = getBasePath(area);

  const { useMedicalRecordList } = useMedicalRecord();

  // Sort state
  const [sortBy, setSortBy] = useState<MedicalRecordSortBy>(DEFAULT_SORT_BY);
  const [sortOrder, setSortOrder] =
    useState<MedicalRecordSortOrder>(DEFAULT_SORT_ORDER);

  // Filter state
  const [filter, setFilter] = useState<MedicalRecordFilters>(DEFAULT_FILTERS);

  // Query state
  const [query, setQuery] = useState<MedicalRecordQuery>({
    page: 1,
    limit: DEFAULT_LIMIT,
    sort_by: DEFAULT_SORT_BY,
    sort_order: DEFAULT_SORT_ORDER,
  });

  // API
  const { data, isLoading, isFetching, error, refetch } =
    useMedicalRecordList(query);

  // Response mapping
  const items = data?.items ?? [];
  const total = data?.meta?.total ?? 0;

  // Table columns
  const columns = useMemo(
    () =>
      getMedicalRecordColumns({
        t,
        onView: (record: MedicalRecordResponse) =>
          router.push(`${basePath}/${record.id}`),
      }),
    [t, router, basePath]
  );

  // Search
  const handleSearch = useCallback(() => {
    const clinicId =
      isAdmin && filter.clinic_id !== ALL_CLINICS
        ? filter.clinic_id
        : undefined;

    setQuery((prev) => ({
      page: 1,
      limit: prev.limit,
      sort_by: sortBy,
      sort_order: sortOrder,
      ...(clinicId ? { clinic_id: clinicId } : {}),
    }));
  }, [filter.clinic_id, isAdmin, sortBy, sortOrder]);

  // Clear filters
  const handleClearFilters = useCallback(() => {
    setFilter(DEFAULT_FILTERS);
    setSortBy(DEFAULT_SORT_BY);
    setSortOrder(DEFAULT_SORT_ORDER);

    setQuery((prev) => ({
      page: 1,
      limit: prev.limit,
      sort_by: DEFAULT_SORT_BY,
      sort_order: DEFAULT_SORT_ORDER,
    }));
  }, []);

  // Pagination
  const handlePageChange = (page: number) => {
    setQuery((prev) => ({
      ...prev,
      page,
    }));
  };

  const handleLimitChange = (limit: number) => {
    setQuery((prev) => ({
      ...prev,
      page: 1,
      limit,
    }));
  };

  const hasFilter = isAdmin && filter.clinic_id !== ALL_CLINICS;

  const hasActiveSearch =
    hasFilter || sortBy !== DEFAULT_SORT_BY || sortOrder !== DEFAULT_SORT_ORDER;

  const isLoadingState = isLoading || isFetching;

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      {/* Page heading */}
      <div>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {/* Filter section */}
      <div className="rounded-lg border border-border/30 bg-card p-3 shadow-sm dark:border-border dark:bg-card sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {/* Sort by */}
          <div className="grid min-w-0 gap-1.5">
            <label className="text-sm font-medium">{t("sort_by")}</label>

            <Select
              value={sortBy}
              onValueChange={(value) =>
                setSortBy((value as MedicalRecordSortBy) || DEFAULT_SORT_BY)
              }
            >
              <SelectTrigger
                aria-label={t("sort_by")}
                className="h-11 w-full border-border/40 focus:ring-primary/30 dark:border-border"
              >
                <SelectValue placeholder={t("sort_by")}>
                  {t(`sort_options.${sortBy}`)}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {SORT_BY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(`sort_options.${option.value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Sort order */}
          <div className="grid min-w-0 gap-1.5">
            <label className="text-sm font-medium">{t("sort_order")}</label>

            <Select
              value={sortOrder}
              onValueChange={(value) =>
                setSortOrder(
                  (value as MedicalRecordSortOrder) || DEFAULT_SORT_ORDER
                )
              }
            >
              <SelectTrigger
                aria-label={t("sort_order")}
                className="h-11 w-full border-border/40 focus:ring-primary/30 dark:border-border"
              >
                <SelectValue placeholder={t("sort_order")}>
                  {t(`sort_options.${sortOrder}`)}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {SORT_ORDER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(`sort_options.${option.value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Clinic filter (ADMIN only) */}
          {isAdmin && (
            <AdminClinicFilter
              value={filter.clinic_id}
              onChange={(clinicId) =>
                setFilter((prev) => ({
                  ...prev,
                  clinic_id: clinicId,
                }))
              }
            />
          )}
        </div>

        {/* Actions */}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            onClick={handleSearch}
            className="h-11 rounded-md bg-primary px-5 text-primary-foreground"
          >
            <Search className="mr-2 h-4 w-4" />
            {t("search")}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleClearFilters}
            disabled={!hasActiveSearch}
            className="h-11 rounded-md border-border/60 px-4 text-primary hover:bg-secondary hover:text-primary disabled:opacity-40 dark:border-border dark:text-secondary-foreground dark:hover:bg-primary/20"
          >
            <X className="mr-2 h-4 w-4" />
            {t("clear")}
          </Button>
        </div>
      </div>

      {/* Data table / states */}
      {error ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <TriangleAlert className="h-8 w-8 text-destructive" />

            <span role="alert" className="text-sm">
              {t("error")}
            </span>

            <Button type="button" onClick={() => refetch()}>
              {t("retry")}
            </Button>
          </div>
        </div>
      ) : items.length === 0 && !isLoadingState ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <Inbox className="h-8 w-8 text-primary" />

            <span className="text-sm">
              {hasFilter ? t("empty_search") : t("empty")}
            </span>
          </div>
        </div>
      ) : (
        <div className="w-full min-w-0 overflow-hidden">
          <DataTable<MedicalRecordResponse>
            columns={columns}
            data={items}
            uri={basePath}
            page={query.page}
            limit={query.limit}
            total={total}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            loading={isLoadingState}
            allowAdd={false}
            allowDelete={false}
          />
        </div>
      )}
    </div>
  );
}
