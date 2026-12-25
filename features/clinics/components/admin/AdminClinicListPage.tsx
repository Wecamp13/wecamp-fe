"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { DataTable } from "@/components/table/DataTable";
import { Button } from "@/components/ui/button";

import { CLINIC_LIST_PAGE_SIZE } from "../../constants/clinic-list";
import { useClinics } from "../../hooks/use-clinics";
import type {
  Clinic,
  ClinicListParams,
  ClinicSortBy,
  ClinicSortOrder,
} from "../../types/clinic.types";
import {
  AdminClinicFilters,
  type AdminClinicFiltersValue,
} from "./AdminClinicFilters";
import { ChangeClinicStatusDialog } from "./ChangeClinicStatusDialog";
import { DeleteClinicDialog } from "./DeleteClinicDialog";
import { useAdminClinicColumns } from "./columns";

const DEFAULT_SORT_BY: ClinicSortBy = "created_at";
const DEFAULT_SORT_ORDER: ClinicSortOrder = "DESC";

const defaultFilters: AdminClinicFiltersValue = {
  name: "",
  city: "",
  sort_by: DEFAULT_SORT_BY,
  sort_order: DEFAULT_SORT_ORDER,
};

function toParams(
  page: number,
  limit: number,
  filters: AdminClinicFiltersValue,
): ClinicListParams {
  const name = filters.name.trim();
  const city = filters.city.trim();

  return {
    page,
    limit,
    sort_by: filters.sort_by,
    sort_order: filters.sort_order,
    ...(name ? { name } : {}),
    ...(city ? { city } : {}),
  };
}

export function AdminClinicListPage() {
  const t = useTranslations("clinics.admin");
  const [draft, setDraft] = useState(defaultFilters);
  const [applied, setApplied] = useState(defaultFilters);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(CLINIC_LIST_PAGE_SIZE);
  const [statusClinic, setStatusClinic] = useState<Clinic | null>(null);
  const [deleteClinic, setDeleteClinic] = useState<Clinic | null>(null);

  const params = toParams(page, limit, applied);
  const query = useClinics(params);
  const { data, isPending, isError, isFetching, isPlaceholderData } = query;
  const filtered = Boolean(applied.name.trim() || applied.city.trim());
  const columns = useAdminClinicColumns(setStatusClinic, setDeleteClinic);

  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  const outOfRange = Boolean(
    data && !isError && !isPlaceholderData && !isFetching && page > lastPage,
  );

  if (outOfRange) setPage(lastPage);

  function applyFilters(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setApplied({
      ...draft,
      name: draft.name.trim(),
      city: draft.city.trim(),
    });
    setDraft((current) => ({
      ...current,
      name: current.name.trim(),
      city: current.city.trim(),
    }));
    setPage(1);
  }

  function clearFilters() {
    setDraft(defaultFilters);
    setApplied(defaultFilters);
    setPage(1);
  }

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-primary sm:text-2xl">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <Link href="/admin/clinics/create" className="shrink-0">
          <Button className="h-11 min-h-11">{t("createAction")}</Button>
        </Link>
      </header>
      <AdminClinicFilters
        values={draft}
        onChange={setDraft}
        onSubmit={applyFilters}
        onClear={clearFilters}
      />
      {isPending || outOfRange || (!data && !isError) ? (
        <p role="status" className="p-8 text-center">
          {t("loading")}
        </p>
      ) : isError ? (
        <div className="rounded-lg border bg-card p-8 text-center">
          <p role="alert">{t("error")}</p>
          <Button
            className="mt-4 min-h-11"
            onClick={() => void query.refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      ) : data && !data.items.length ? (
        <p role="status" className="rounded-lg border bg-card p-8 text-center">
          {t(filtered ? "none" : "empty")}
        </p>
      ) : data && (
        <section aria-busy={isFetching} className="min-w-0 space-y-3">
          <p role="status" className="text-sm font-semibold">
            {isFetching ? t("loading") : t("total", { count: data.meta.total })}
          </p>
          <div className="overflow-x-auto">
            <DataTable
              columns={columns}
              data={data.items}
              page={page}
              limit={limit}
              total={data.meta.total}
              loading={isPlaceholderData}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
              allowAdd={false}
              allowDelete={false}
            />
          </div>
        </section>
      )}
      <ChangeClinicStatusDialog
        open={statusClinic !== null}
        clinic={statusClinic}
        onOpenChange={(next) => {
          if (!next) setStatusClinic(null);
        }}
      />
      <DeleteClinicDialog
        open={deleteClinic !== null}
        clinic={deleteClinic}
        onOpenChange={(next) => {
          if (!next) setDeleteClinic(null);
        }}
      />
    </div>
  );
}
