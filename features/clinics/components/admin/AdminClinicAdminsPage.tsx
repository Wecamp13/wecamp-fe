"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { z } from "zod";

import { DataTable } from "@/components/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/errors";

import { CLINIC_LIST_PAGE_SIZE } from "../../constants/clinic-list";
import { useClinicAdmins } from "../../hooks/use-clinic-admins";
import { useClinicDetails } from "../../hooks/use-clinic-details";
import type {
  ClinicAdminListItem,
  ClinicAdminListParams,
} from "../../types/clinic.types";
import {
  useAdminClinicAdminColumns,
  type ClinicAdminTableRow,
} from "./admin-clinic-admin-columns";
import { AssignClinicAdminDialog } from "./AssignClinicAdminDialog";
import { RemoveClinicAdminDialog } from "./RemoveClinicAdminDialog";

const DEFAULT_PARAMS: ClinicAdminListParams = {
  page: 1,
  limit: CLINIC_LIST_PAGE_SIZE,
  sort_by: "joined_at",
  sort_order: "DESC",
};

export function AdminClinicAdminsPage({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinics.admin.admins");
  const adminT = useTranslations("clinics.admin");
  const validId = z.uuid().safeParse(clinicId).success;
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(CLINIC_LIST_PAGE_SIZE);
  const [assignOpen, setAssignOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removeAdmin, setRemoveAdmin] = useState<ClinicAdminListItem | null>(
    null,
  );
  const params: ClinicAdminListParams = {
    ...DEFAULT_PARAMS,
    page,
    limit,
  };
  const clinicQuery = useClinicDetails(validId ? clinicId : "");
  const adminsQuery = useClinicAdmins(validId ? clinicId : "", params);
  const columns = useAdminClinicAdminColumns((admin) => {
    setRemoveAdmin(admin);
    setRemoveOpen(true);
  });
  const clinicStatus =
    clinicQuery.error instanceof ApiError
      ? clinicQuery.error.statusCode
      : undefined;
  const adminsStatus =
    adminsQuery.error instanceof ApiError
      ? adminsQuery.error.statusCode
      : undefined;
  const rows = useMemo<ClinicAdminTableRow[]>(
    () =>
      (adminsQuery.data?.items ?? []).map((admin) => ({
        ...admin,
        id: admin.user_id,
      })),
    [adminsQuery.data?.items],
  );

  const lastPage = Math.max(1, adminsQuery.data?.meta.total_pages ?? 1);
  const outOfRange = Boolean(
    adminsQuery.data &&
      !adminsQuery.isError &&
      !adminsQuery.isPlaceholderData &&
      !adminsQuery.isFetching &&
      page > lastPage,
  );

  if (outOfRange) setPage(lastPage);

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <div>
        <Link
          href="/admin/clinics"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("back")}
        </Link>

        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {!validId ? (
        <p role="alert" className="rounded-lg border bg-card p-6 text-sm">
          {t("invalid")}
        </p>
      ) : clinicQuery.isPending ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border bg-card p-8 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <p role="status" className="text-sm">
            {t("loadingClinic")}
          </p>
        </div>
      ) : clinicQuery.isError || !clinicQuery.data ? (
        <div className="rounded-lg border bg-card p-6 text-center">
          <p role="alert" className="text-sm">
            {clinicStatus === 404 ? t("notFound") : t("clinicLoadError")}
          </p>
          {clinicStatus !== 404 ? (
            <Button
              type="button"
              className="mt-4 min-h-11"
              onClick={() => void clinicQuery.refetch()}
            >
              {t("retry")}
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-semibold">{clinicQuery.data.name}</p>
              <Badge
                variant="outline"
                className={
                  clinicQuery.data.is_active
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
                    : "border-border bg-muted text-muted-foreground"
                }
              >
                {clinicQuery.data.is_active
                  ? adminT("active")
                  : adminT("inactive")}
              </Badge>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href={`/admin/clinics/${clinicQuery.data.id}/edit`}>
                <Button
                  type="button"
                  variant="outline"
                  className="h-auto min-h-11 w-full whitespace-normal"
                >
                  {adminT("editNamed", { name: clinicQuery.data.name })}
                </Button>
              </Link>
              <Button
                type="button"
                className="h-11 min-h-11"
                onClick={() => setAssignOpen(true)}
              >
                <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
                {t("assign")}
              </Button>
            </div>
          </section>

          <AssignClinicAdminDialog
            open={assignOpen}
            clinic={clinicQuery.data}
            onOpenChange={setAssignOpen}
            onAssigned={() => setPage(1)}
          />

          <RemoveClinicAdminDialog
            open={removeOpen}
            clinic={clinicQuery.data}
            admin={removeAdmin}
            onOpenChange={setRemoveOpen}
          />

          {adminsQuery.isPending ||
          outOfRange ||
          (!adminsQuery.data && !adminsQuery.isError) ? (
            <p role="status" className="p-8 text-center">
              {t("loading")}
            </p>
          ) : adminsQuery.isError ? (
            <div className="rounded-lg border bg-card p-8 text-center">
              <p role="alert">
                {adminsStatus === 404
                  ? t("notFound")
                  : adminsStatus === 403
                    ? t("forbidden")
                    : t("error")}
              </p>
              {adminsStatus !== 404 && adminsStatus !== 403 ? (
                <Button
                  className="mt-4 min-h-11"
                  onClick={() => void adminsQuery.refetch()}
                >
                  {t("retry")}
                </Button>
              ) : null}
            </div>
          ) : adminsQuery.data && !adminsQuery.data.items.length ? (
            <p
              role="status"
              className="rounded-lg border bg-card p-8 text-center"
            >
              {t("empty")}
            </p>
          ) : (
            adminsQuery.data && (
              <section
                aria-busy={adminsQuery.isFetching}
                className="min-w-0 space-y-3"
              >
                <p role="status" className="text-sm font-semibold">
                  {adminsQuery.isFetching
                    ? t("loading")
                    : t("total", { count: adminsQuery.data.meta.total })}
                </p>
                <div className="overflow-x-auto">
                  <DataTable
                    columns={columns}
                    data={rows}
                    page={page}
                    limit={limit}
                    total={adminsQuery.data.meta.total}
                    loading={adminsQuery.isPlaceholderData}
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
            )
          )}
        </>
      )}
    </div>
  );
}
