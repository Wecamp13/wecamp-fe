"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Eye, Stethoscope, Trash2 } from "lucide-react";

import { AuthService } from "@/api/auth-service";
import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { useClinicServices } from "../hooks/use-clinic-services";
import { formatClinicServicePrice } from "../utils/format-clinic-service-price";
import { clinicServiceDetailPath } from "../utils/clinic-service-routes";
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

function ServiceListSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-5 w-2/3 max-w-full" />
              <Skeleton className="h-4 w-1/2 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-16 w-full rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
          <div className="flex items-center justify-between border-t border-border pt-4">
            <Skeleton className="h-5 w-20 rounded-full" />
            <div className="flex items-center gap-1">
              <Skeleton className="size-8 rounded-md" />
              <Skeleton className="size-8 rounded-md" />
              <Skeleton className="size-8 rounded-md" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ClinicServiceList({
  clinicId,
  routeBase,
}: {
  clinicId: string;
  routeBase?: string;
}) {
  const t = useTranslations("clinicServices");
  const locale = useLocale();

  const canManageServices = useSyncExternalStore(
    subscribeToAuthChanges,
    getCanManageServices,
    () => false
  );

  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const { data, error, isError, isPending, refetch } = useClinicServices(
    clinicId,
    page,
    PAGE_SIZE
  );

  if (!clinicId.trim()) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-destructive/30 bg-card p-5 text-sm text-destructive"
      >
        {t("invalidClinic")}
      </div>
    );
  }

  if (isPending) {
    return <ServiceListSkeleton label={t("loading")} />;
  }

  if (isError) {
    const invalidClinic =
      error instanceof ApiError &&
      (error.statusCode === 400 || error.statusCode === 404);

    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-10 text-center"
      >
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <Stethoscope aria-hidden className="size-6 text-muted-foreground" />
        </div>

        <p className="max-w-md text-sm text-muted-foreground">
          {invalidClinic ? t("invalidClinic") : t("loadError")}
        </p>

        <Button
          type="button"
          variant="outline"
          className="mt-1 rounded-lg"
          onClick={() => void refetch()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (!data?.items.length) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-secondary">
          <Stethoscope aria-hidden className="size-6 text-primary" />
        </div>
        <p className="text-sm font-medium text-foreground">{t("empty")}</p>
      </div>
    );
  }

  return (
    <section aria-label={t("listLabel")} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.items.map((service) => (
          <article
            key={service.id}
            className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm transition-colors hover:border-primary/30"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                  <Stethoscope aria-hidden className="size-5" />
                </div>

                <div className="min-w-0">
                  <h2 className="break-words text-base font-semibold leading-6 text-foreground">
                    {service.name}
                  </h2>

                  {service.symptoms?.trim() && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {t("symptomsLine", {
                        symptoms: service.symptoms?.trim() ?? "",
                      })}
                    </p>
                  )}
                </div>
              </div>

              <span
                className={
                  service.is_active
                    ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-950/40 dark:text-emerald-400 dark:ring-emerald-500/20"
                    : "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground ring-1 ring-inset ring-border"
                }
                aria-live="polite"
              >
                <span
                  aria-hidden="true"
                  className={
                    service.is_active
                      ? "size-1.5 rounded-full bg-emerald-500"
                      : "size-1.5 rounded-full bg-muted-foreground/50"
                  }
                />
                {service.is_active ? t("active") : t("inactive")}
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-muted/60 p-3">
              <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("price")}
                </dt>
                <dd className="mt-1 break-words text-sm font-semibold tabular-nums text-foreground">
                  {formatClinicServicePrice(service.price, locale)}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t("duration")}
                </dt>
                <dd className="mt-1 text-sm tabular-nums text-foreground">
                  {t("minutes", { count: service.duration_minutes })}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex-1 space-y-1">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {t("description")}
              </p>
              <p
                className={
                  service.description
                    ? "line-clamp-3 whitespace-pre-line break-words text-sm leading-6 text-muted-foreground"
                    : "text-sm italic text-muted-foreground"
                }
              >
                {service.description ?? t("descriptionUnavailable")}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-end gap-1 border-t border-border pt-4">
              {/* View details */}
              <Link
                href={clinicServiceDetailPath(routeBase, clinicId, service.id)}
                prefetch={false}
                aria-label={t("details")}
                title={t("details")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-primary dark:hover:bg-primary/20"
              >
                <Eye aria-hidden className="h-4 w-4" />
              </Link>

              {/* Activate / Deactivate */}
              {canManageServices && (
                <ClinicServiceStatusControl
                  clinicId={clinicId}
                  serviceId={service.id}
                  serviceName={service.name}
                  isActive={service.is_active}
                  canManage={canManageServices}
                  showStatusBadge={false}
                />
              )}

              {/* Edit */}
              {canManageServices && (
                <EditClinicServiceForm
                  clinicId={clinicId}
                  service={service}
                  iconOnly
                />
              )}

              {/* Delete */}
              {canManageServices && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("deleteModal.openButton")}
                  title={t("deleteModal.openButton")}
                  className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() =>
                    setDeleteTarget({
                      id: service.id,
                      name: service.name,
                    })
                  }
                >
                  <Trash2 aria-hidden className="h-4 w-4" />
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>

      {data.meta.total_pages > 1 && (
        <nav
          aria-label={t("pagination")}
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-sm sm:px-6"
        >
          <span aria-live="polite" className="text-sm text-muted-foreground">
            {t("pageStatus", {
              page: data.meta.page,
              total: data.meta.total_pages,
            })}
          </span>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-lg"
              disabled={page <= 1}
              onClick={() => setPage((currentPage) => currentPage - 1)}
            >
              {t("previous")}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-lg"
              disabled={page >= data.meta.total_pages}
              onClick={() => setPage((currentPage) => currentPage + 1)}
            >
              {t("next")}
            </Button>
          </div>
        </nav>
      )}

      {deleteTarget && (
        <DeleteClinicServiceModal
          clinicId={clinicId}
          service={deleteTarget}
          isOpen
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </section>
  );
}
