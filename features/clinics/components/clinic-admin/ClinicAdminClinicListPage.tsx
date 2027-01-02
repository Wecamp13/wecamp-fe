"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ClipboardList, Pencil } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import { DataTable } from "@/components/table/DataTable";
import { Button } from "@/components/ui/button";

import { CLINIC_LIST_PAGE_SIZE } from "../../constants/clinic-list";
import { useAssignedClinics } from "../../hooks/use-assigned-clinics";
import type { Clinic } from "../../types/clinic.types";
import { useClinicColumns } from "../admin/columns";

export function ClinicAdminClinicListPage() {
  const t = useTranslations("clinics.clinicAdmin.list");
  const adminT = useTranslations("clinics.admin");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(CLINIC_LIST_PAGE_SIZE);
  const query = useAssignedClinics({
    page,
    limit,
    sort_by: "name",
    sort_order: "ASC",
  });
  const { data, isPending, isError, isFetching, isPlaceholderData } = query;
  const clinicColumns = useClinicColumns();
  const columns: ColumnDef<typeof tableFeaturesConfig, Clinic>[] = [
    ...clinicColumns,
    {
      id: "actions",
      header: () => (
        <div className="flex justify-end">{adminT("columns.actions")}</div>
      ),
      cell: ({ row: { original: clinic } }) => (
        <div className="flex items-center justify-end gap-1">
          {/* Manage clinic services */}
          <Link
            href={`/clinic-admin/clinics/${clinic.id}/services`}
            prefetch={false}
            aria-label={adminT("viewServicesNamed", { name: clinic.name })}
            title={adminT("viewServicesNamed", { name: clinic.name })}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-primary dark:hover:bg-primary/20"
          >
            <ClipboardList aria-hidden className="h-4 w-4" />
          </Link>

          {/* Edit */}
          {clinic.is_active ? (
            <Link
              href={`/clinic-admin/clinics/${clinic.id}/edit`}
              prefetch={false}
              aria-label={adminT("editNamed", { name: clinic.name })}
              title={adminT("editNamed", { name: clinic.name })}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Pencil aria-hidden className="h-4 w-4" />
            </Link>
          ) : (
            <span className="px-2 text-sm text-muted-foreground">
              {t("inactiveHint")}
            </span>
          )}
        </div>
      ),
    },
  ];

  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  const outOfRange = Boolean(
    data && !isError && !isPlaceholderData && !isFetching && page > lastPage
  );

  if (outOfRange) setPage(lastPage);

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <header>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </header>
      {isPending || outOfRange ? (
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
      ) : !data.items.length ? (
        <p role="status" className="rounded-lg border bg-card p-8 text-center">
          {t("empty")}
        </p>
      ) : (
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
    </div>
  );
}
