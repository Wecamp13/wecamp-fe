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
import { DeleteClinicServiceModal } from "./delete-clinic-service-modal";
import { EditClinicServiceForm } from "./edit-clinic-service-form";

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
        className="overflow-hidden rounded-2xl border border-[#E8DEE4] bg-white"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="grid min-w-[760px] grid-cols-[minmax(0,1fr)_160px_130px_180px] items-center gap-6 border-b border-[#E8DEE4] px-6 py-5 last:border-b-0"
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
        className="flex flex-col items-start gap-4 rounded-2xl border border-[#E8DEE4] bg-white px-6 py-5"
      >
        <p className="text-sm text-[#665B66]">
          {invalidClinic ? t("invalidClinic") : t("loadError")}
        </p>
        <Button
          type="button"
          variant="outline"
          className="border-[#8F7D88] text-[#291F2B] hover:bg-[#F7E6EB] hover:text-[#853653]"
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
          <p role="status" className="text-sm font-medium text-[#20543E]">
            {t("deleteModal.success", { name: deletedServiceName })}
          </p>
        ) : null}
        <div className="rounded-2xl border border-dashed border-[#E8DEE4] bg-white px-6 py-12 text-center text-sm text-[#665B66]">
          {t("empty")}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={t("listLabel")}
      className="overflow-hidden rounded-2xl border border-[#E8DEE4] bg-white"
    >
      {deletedServiceName ? (
        <p role="status" className="text-sm font-medium text-[#20543E]">
          {t("deleteModal.success", { name: deletedServiceName })}
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead className="bg-[#FBF8F5]">
            <tr>
              <th
                scope="col"
                className="px-6 py-3.5 text-sm font-medium text-[#665B66]"
              >
                {t("serviceName")}
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-right text-sm font-medium text-[#665B66]"
              >
                {t("price")}
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-right text-sm font-medium text-[#665B66]"
              >
                {t("duration")}
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-left text-sm font-medium text-[#665B66]"
              >
                {t("status")}
              </th>
              <th
                scope="col"
                className="px-6 py-3.5 text-right text-sm font-medium text-[#665B66]"
              >
                {t("actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((service) => (
              <tr
                key={service.id}
                className="border-t border-[#E8DEE4] transition-colors hover:bg-[#FBF8F5]"
              >
                <td className="min-w-0 px-6 py-5">
                  <span className="block truncate font-semibold text-[#291F2B]">
                    {service.name}
                  </span>
                  {service.description ? (
                    <span className="mt-1 block text-sm text-[#665B66]">
                      {service.description}
                    </span>
                  ) : null}
                </td>
                <td className="px-6 py-5 text-right text-[#291F2B] tabular-nums">
                  {formatClinicServicePrice(service.price, locale)}
                </td>
                <td className="px-6 py-5 text-right text-[#291F2B] tabular-nums">
                  {t("minutes", { count: service.duration_minutes })}
                </td>
                <td className="px-6 py-5">
                  <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#E4F3EA] px-3 py-1 text-sm font-medium text-[#20543E]">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-[#20543E]"
                    />
                    {t("active")}
                  </span>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <Link
                      href={`/clinics/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(service.id)}`}
                      className="font-medium text-[#665B66] transition-colors hover:text-[#853653] hover:underline"
                    >
                      {t("details")}
                    </Link>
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
          className="flex flex-wrap items-center justify-center gap-4 border-t border-[#E8DEE4] px-6 py-4"
        >
          <Button
            type="button"
            variant="outline"
            className="border-[#8F7D88] text-[#291F2B] hover:bg-[#F7E6EB] hover:text-[#853653]"
            disabled={page <= 1}
            onClick={() => setPage((currentPage) => currentPage - 1)}
          >
            {t("previous")}
          </Button>
          <span aria-live="polite" className="text-sm text-[#665B66]">
            {t("pageStatus", {
              page: data.meta.page,
              total: data.meta.total_pages,
            })}
          </span>
          <Button
            type="button"
            variant="outline"
            className="border-[#8F7D88] text-[#291F2B] hover:bg-[#F7E6EB] hover:text-[#853653]"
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
