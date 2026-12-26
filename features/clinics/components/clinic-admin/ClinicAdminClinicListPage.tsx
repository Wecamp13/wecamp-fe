"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil } from "lucide-react";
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
      header: adminT("columns.actions"),
      cell: ({ row: { original: clinic } }) =>
        clinic.is_active ? (
          <Link
            href={`/clinic-admin/clinics/${clinic.id}/edit`}
            prefetch={false}
            aria-label={adminT("editNamed", { name: clinic.name })}
            title={adminT("editNamed", { name: clinic.name })}
            className="inline-flex size-11 items-center justify-center rounded-lg text-primary hover:bg-secondary dark:text-secondary-foreground dark:hover:bg-secondary/10"
          >
            <Pencil aria-hidden className="size-5" />
          </Link>
        ) : (
          // GET /api/clinics/:id returns 404 to CLINIC_ADMIN for an inactive clinic.
          <span className="text-sm text-muted-foreground">
            {t("inactiveHint")}
          </span>
        ),
    },
  ];

  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  const outOfRange = Boolean(
    data && !isError && !isPlaceholderData && !isFetching && page > lastPage,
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
