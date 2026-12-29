"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { DataTable } from "@/components/table/DataTable";
import { Skeleton } from "@/components/ui/skeleton";
import type { MedicalRecordArea } from "@/features/medical-records/types/medical-record.types";
import { useAuthStore } from "@/stores/use-auth-store";
import { usePrescriptionListState } from "../hooks/use-prescription-list-state";
import {
  usePrescriptionRecords,
  usePrescriptionRows,
} from "../hooks/use-prescriptions";
import { CreatePrescriptionDialog } from "./CreatePrescriptionDialog";
import { usePrescriptionColumns } from "./prescription-columns";
import { EmptyCard, ErrorCard } from "./StateCard";

function ListSkeleton() {
  const t = useTranslations("prescriptions");

  return (
    <div role="status">
      <span className="sr-only">{t("loading")}</span>
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  );
}

function PrescriptionList({
  area,
  viewerId,
}: {
  area: MedicalRecordArea;
  viewerId: string;
}) {
  const t = useTranslations("prescriptions");
  const router = useRouter();
  const [recordId, setRecordId] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const { page, limit, detailHref, setPage, setLimit } =
    usePrescriptionListState(area);
  const { data, isPlaceholderData, isFetching, refetch } =
    usePrescriptionRecords(viewerId, { page, limit });
  // The rows kept from the previous page are hidden, so they load nothing.
  const rows = usePrescriptionRows(
    viewerId,
    data && !isPlaceholderData ? data.items : [],
  );
  const columns = usePrescriptionColumns(detailHref, (id) => {
    setRecordId(id);
    setIsCreating(true);
  });

  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  const outOfRange = Boolean(data && !isPlaceholderData && page > lastPage);
  // A remembered answer may be out of date, so wait for the new one.
  const shouldLeavePage = outOfRange && !isFetching;
  const moveToPage = useEffectEvent((target: number) => setPage(target, true));
  useEffect(() => {
    if (shouldLeavePage) moveToPage(lastPage);
  }, [shouldLeavePage, lastPage]);

  if (outOfRange || (!data && isFetching)) return <ListSkeleton />;

  if (!data) {
    return (
      <ErrorCard
        message={t("error")}
        retryLabel={t("retry")}
        isRetrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }

  if (!data.items.length && !isPlaceholderData) {
    return (
      <EmptyCard>
        <p role="status">{t("empty")}</p>
      </EmptyCard>
    );
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={rows}
        page={page}
        limit={limit}
        total={data.meta.total}
        loading={isPlaceholderData}
        onPageChange={setPage}
        onLimitChange={setLimit}
        allowAdd={false}
        allowDelete={false}
      />
      {/* Outside the table, because its cells are rebuilt when a row reloads. */}
      <CreatePrescriptionDialog
        viewerId={viewerId}
        medicalRecordId={recordId}
        open={isCreating}
        onOpenChange={setIsCreating}
        onReady={() => router.push(detailHref(recordId))}
      />
    </>
  );
}

export default function PrescriptionListPage({
  area,
}: {
  area: MedicalRecordArea;
}) {
  const t = useTranslations("prescriptions");
  const viewerId = useAuthStore((state) => state.user?.id);

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <div>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>
      {viewerId ? (
        // The key drops the previous account's rows when another one signs in.
        <PrescriptionList key={viewerId} area={area} viewerId={viewerId} />
      ) : (
        <ListSkeleton />
      )}
    </div>
  );
}
