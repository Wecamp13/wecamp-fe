"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { DataTable } from "@/components/table/DataTable";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/errors";
import { useAuthStore } from "@/stores/use-auth-store";
import { areas } from "../constants/vaccination.constants";
import { useVaccinationListState, vaccinationHref } from "../hooks/use-vaccination-list-state";
import { useVaccinations } from "../hooks/use-vaccinations";
import { useDeleteVaccination } from "../hooks/use-delete-vaccination";
import { DeleteVaccinationDialog } from "./DeleteVaccinationDialog";
import type { Area } from "../types/vaccination.types";
import { VaccinationFilters } from "./VaccinationFilters";
import { CreateVaccinationDialog } from "./CreateVaccinationDialog";
import { useVaccinationColumns } from "./columns";

export function VaccinationListPage({ area }: { area: Area }) {
  const t = useTranslations("vaccinations");
  const { user, roles, status } = useAuthStore();
  if (status === "loading") return <p role="status">{t("loading")}</p>;
  if (!user || !roles.includes(areas[area].role)) return <p role="alert">{t("forbidden")}</p>;
  return <List key={user.id + area} userId={user.id} area={area} />;
}

function List({ area, userId }: { area: Area; userId: string }) {
  const t = useTranslations("vaccinations");
  const router = useRouter();
  const list = useVaccinationListState(area, userId);
  const { page, limit, search, source, from_date, to_date, pet_id, clinic_id } = list.params;
  const filtered = Boolean(search || source || from_date || to_date || pet_id || clinic_id);
  const query = useVaccinations(userId, list.params);
  const { data, error, isFetching } = query;
  const { scope } = list.params;
  const deletion = useDeleteVaccination(userId, scope);
  const showActions = scope === "all" || scope === "clinic";
  const columns = useVaccinationColumns(list.filterBy, id => vaccinationHref(area, list.state, id),
    showActions ? { scope, open: deletion.open, disabled: deletion.isSuccess && isFetching } : undefined);
  const status = error instanceof ApiError ? error.statusCode : undefined;
  const last = Math.max(1, data?.meta.total_pages ?? 1);
  const correction = data && !error && !isFetching && page > last
    ? vaccinationHref(area, { ...list.state, page: last }) : undefined;
  useEffect(() => {
    if (correction) router.replace(correction, { scroll: false });
  }, [correction, router]);

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-primary sm:text-2xl">{t("title")}</h1>
        {area === "admin" && <CreateVaccinationDialog userId={userId} />}
        {area === "clinic-admin" && (
          <CreateVaccinationDialog area="clinic-admin" userId={userId} preferredClinicId={clinic_id} />
        )}
      </div>
      <VaccinationFilters key={list.href} list={list} />
      {showActions && <DeleteVaccinationDialog {...deletion.dialog} />}
      {list.missingSearch && <p role="status">{t("expiredSearch")}</p>}
      {error ? (
        <div role="alert" className="space-y-3 rounded-xl border p-6 text-center">
          <p>{status === 403 ? t("forbidden") : status === 401 ? t("expired") : t("error")}</p>
          {status !== 401 && status !== 403 && (
            <Button disabled={isFetching} onClick={() => void query.refetch()}>{t("retry")}</Button>
          )}
        </div>
      ) : !data || correction ? (
        <p role="status" className="p-8 text-center">{t("loading")}</p>
      ) : !data.items.length ? (
        <p role="status" className="rounded-xl border bg-card p-8 text-center">{t(filtered ? "none" : "empty")}</p>
      ) : (
        <section aria-label={t("title")} aria-busy={isFetching}
          className={`@container min-w-0
            ${showActions ? "[&_th:last-child]:w-28 @max-3xl:[&_td:first-child]:pr-24" : "[&_th:last-child]:w-24 @max-3xl:[&_td:first-child]:pr-12"}
            [&_table]:w-full [&_table]:table-fixed [&_th]:whitespace-normal [&_td]:whitespace-normal
            [&_th]:wrap-anywhere [&_td]:wrap-anywhere [&_th]:px-2 [&_td]:px-2
            [&_th:last-child]:text-center [&_td:last-child]:text-center
            @max-3xl:[&_thead]:sr-only @max-3xl:[&_tbody]:block @max-3xl:[&_table]:block
            @max-3xl:[&_tbody_tr]:relative @max-3xl:[&_tbody_tr]:grid @max-3xl:[&_tbody_tr]:grid-cols-2
            @max-3xl:[&_tbody_tr]:gap-3 @max-3xl:[&_tbody_tr]:p-4 @max-3xl:[&_tbody_tr]:border-border
            @max-3xl:[&_td]:p-0 @max-3xl:[&_td:nth-child(-n+2)]:col-span-full
            @max-3xl:[&_td:nth-last-child(2)]:col-span-full
            @max-3xl:[&_td:last-child]:absolute @max-3xl:[&_td:last-child]:right-4 @max-3xl:[&_td:last-child]:top-4
            @max-3xl:[&_.mt-2.flex]:flex-col @max-3xl:[&_.mt-2.flex]:gap-3 @max-3xl:[&_.mt-2.flex]:px-0
            @max-3xl:[&_.space-x-6]:flex-wrap @max-3xl:[&_.space-x-6]:justify-center
            @max-3xl:[&_.space-x-6]:gap-2 @max-3xl:[&_.space-x-6]:space-x-0`}>
          <DataTable columns={columns} data={data.items} page={page} limit={limit}
            total={data.meta.total} onPageChange={list.setPage} onLimitChange={list.setLimit}
            allowAdd={false} allowDelete={false} />
        </section>
      )}
    </div>
  );
}
