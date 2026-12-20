"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { AuthService } from "@/api/auth-service";
import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useClinicServices } from "../hooks/use-clinic-services";
import { formatClinicServicePrice } from "../utils/format-clinic-service-price";
import { ClinicServiceStatusControl } from "./ClinicServiceStatusControl";
import { DeleteClinicServiceModal } from "./DeleteClinicServiceModal";
import { EditClinicServiceForm } from "./EditClinicServiceForm";

const PAGE_SIZE = 10;
const SERVICE_MANAGER_ROLES = ["ADMIN", "CLINIC_ADMIN"] as const;

function subscribeToAuthChanges() {
  return () => {};
}

function getCanManageServices() {
  return AuthService.hasAnyRole(SERVICE_MANAGER_ROLES);
}

export function ClinicServiceList({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinicServices");
  const locale = useLocale();
  const canManageServices = useSyncExternalStore(
    subscribeToAuthChanges,
    getCanManageServices,
    () => false,
  );
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deletedServiceName, setDeletedServiceName] = useState<string | null>(
    null,
  );
  const { data, error, isError, isPending, refetch } =
    useClinicServices(clinicId, page, PAGE_SIZE);

  if (!clinicId.trim()) {
    return (
      <div role="alert" className="rounded-lg border border-destructive/30 p-4">
        {t("invalidClinic")}
      </div>
    );
  }

  if (isPending) {
    return (
      <div
        role="status"
        aria-label={t("loading")}
        aria-busy="true"
        className="overflow-hidden rounded-2xl border border-border bg-card"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="grid min-w-[760px] grid-cols-[minmax(0,1fr)_160px_130px_180px] items-center gap-6 border-b border-border px-6 py-5 last:border-b-0"
          >
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="ml-auto h-5 w-24" />
            <Skeleton className="ml-auto h-5 w-16" />
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    const invalidClinic =
      error instanceof ApiError &&
      (error.statusCode === 400 || error.statusCode === 404);

    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-card px-6 py-5"
      >
        <p className="text-sm text-muted-foreground">
          {invalidClinic ? t("invalidClinic") : t("loadError")}
        </p>
        <Button
          type="button"
          variant="outline"
          className="border-input text-foreground hover:bg-secondary hover:text-secondary-foreground"
          onClick={() => void refetch()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (!data?.items.length) {
    return (
      <div className="space-y-4">
        {deletedServiceName ? (
          <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            {t("deleteModal.success", { name: deletedServiceName })}
          </p>
        ) : null}
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
          {t("empty")}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={t("listLabel")}
      className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground"
    >
      {deletedServiceName ? (
        <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          {t("deleteModal.success", { name: deletedServiceName })}
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead className="bg-muted">
            <tr>
              <th
                scope="col"
                className="px-6 py-3.5 text-sm font-medium text-muted-foreground"
              >
                {t("serviceName")}
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-right text-sm font-medium text-muted-foreground"
              >
                {t("price")}
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-right text-sm font-medium text-muted-foreground"
              >
                {t("duration")}
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-left text-sm font-medium text-muted-foreground"
              >
                {t("status")}
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-right text-sm font-medium text-muted-foreground"
              >
                {t("actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((service) => (
              <tr
                key={service.id}
                className="border-t border-border transition-colors hover:bg-muted"
              >
                <td className="min-w-0 px-6 py-5">
                  <span className="block truncate font-semibold text-foreground">
                    {service.name}
                  </span>
                  {service.description ? (
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {service.description}
                    </span>
                  ) : null}
                </td>
                <td className="px-6 py-5 text-right text-foreground tabular-nums">
                  {formatClinicServicePrice(service.price, locale)}
                </td>
                <td className="px-6 py-5 text-right text-foreground tabular-nums">
                  {t("minutes", { count: service.duration_minutes })}
                </td>
                <td className="px-6 py-5">
                  <span
                    className={
                      service.is_active
                        ? "inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800"
                        : "inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                    }
                    aria-live="polite"
                  >
                    {service.is_active ? t("active") : t("inactive")}
                  </span>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <Link
                      href={`/admin/clinics/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(service.id)}`}
                      className="font-medium text-muted-foreground transition-colors hover:text-primary hover:underline"
                    >
                      {t("details")}
                    </Link>
                    <ClinicServiceStatusControl
                      clinicId={clinicId}
                      serviceId={service.id}
                      serviceName={service.name}
                      initialIsActive={service.is_active}
                      canManage={canManageServices}
                      showStatusBadge={false}
                    />
                    <EditClinicServiceForm
                      clinicId={clinicId}
                      service={service}
                    />
                    {canManageServices ? (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          setDeletedServiceName(null);
                          setDeleteTarget({
                            id: service.id,
                            name: service.name,
                          });
                        }}
                      >
                        {t("deleteModal.openButton")}
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.meta.total_pages > 1 ? (
        <nav
          aria-label={t("pagination")}
          className="flex flex-wrap items-center justify-center gap-4 border-t border-border px-6 py-4"
        >
          <Button
            type="button"
            variant="outline"
            className="border-input text-foreground hover:bg-secondary hover:text-secondary-foreground"
            disabled={page <= 1}
            onClick={() => setPage((currentPage) => currentPage - 1)}
          >
            {t("previous")}
          </Button>
          <span aria-live="polite" className="text-sm text-muted-foreground">
            {t("pageStatus", {
              page: data.meta.page,
              total: data.meta.total_pages,
            })}
          </span>
          <Button
            type="button"
            variant="outline"
            className="border-input text-foreground hover:bg-secondary hover:text-secondary-foreground"
            disabled={page >= data.meta.total_pages}
            onClick={() => setPage((currentPage) => currentPage + 1)}
          >
            {t("next")}
          </Button>
        </nav>
      ) : null}

      {deleteTarget ? (
        <DeleteClinicServiceModal
          clinicId={clinicId}
          service={deleteTarget}
          isOpen
          onClose={() => setDeleteTarget(null)}
          onDeleted={setDeletedServiceName}
        />
      ) : null}
    </section>
  );
}
