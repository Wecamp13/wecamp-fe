"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, Plus } from "lucide-react";

import { DataTable } from "@/components/table/DataTable";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatAppointmentDate,
  InfoGrid,
  InfoItem,
  NotesBlock,
  Section,
} from "@/features/medical-records/components/MedicalRecordDetails";
import {
  usePrescription,
  usePrescriptionItems,
} from "../hooks/use-prescriptions";
import type { Prescription, PrescriptionItem } from "../types/prescription.types";
import { isNotFound } from "../utils/is-not-found";
import { AddMedicineDialog } from "./AddMedicineDialog";
import { CreatePrescriptionDialog } from "./CreatePrescriptionDialog";
import { EditMedicineDialog } from "./EditMedicineDialog";
import { EditPrescriptionDialog } from "./EditPrescriptionDialog";
import { usePrescriptionItemColumns } from "./prescription-columns";
import { RemoveMedicineDialog } from "./RemoveMedicineDialog";
import { EmptyCard, ErrorCard } from "./StateCard";

export function PrescriptionNotFound() {
  const t = useTranslations("prescriptions.detail");

  return (
    <EmptyCard>
      <p role="alert" className="font-medium text-foreground">
        {t("not_found")}
      </p>
      <p>{t("not_found_hint")}</p>
    </EmptyCard>
  );
}

function PrescriptionItems({
  viewerId,
  prescription,
  canEdit,
}: {
  viewerId: string;
  prescription: Prescription;
  canEdit: boolean;
}) {
  const t = useTranslations("prescriptions");
  const [{ page, limit }, setPagination] = useState({ page: 1, limit: 10 });
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  // Kept after closing, so the dialog does not go blank while it fades out.
  const [medicine, setMedicine] = useState<PrescriptionItem | null>(null);
  const { data, error, isPlaceholderData, isFetching, refetch } =
    usePrescriptionItems(viewerId, prescription.id, { page, limit });
  const columns = usePrescriptionItemColumns(
    canEdit ? { onEdit: openEdit, onRemove: openRemove } : undefined,
  );
  const lastPage = Math.max(1, Math.ceil((data?.meta.total ?? 0) / limit));

  // The page disappears when its last medicine is removed, here or elsewhere.
  if (data && !isPlaceholderData && page > lastPage) {
    setPagination({ page: lastPage, limit });
  }

  function openEdit(item: PrescriptionItem) {
    setMedicine(item);
    setIsEditing(true);
  }

  function openRemove(item: PrescriptionItem) {
    setMedicine(item);
    setIsRemoving(true);
  }

  const addButton = canEdit && (
    <Button type="button" className="h-11" onClick={() => setIsAdding(true)}>
      <Plus aria-hidden />
      {t("add_medicine.title")}
    </Button>
  );
  const errorCard = (
    <ErrorCard
      message={t("items.error")}
      retryLabel={t("retry")}
      isRetrying={isFetching}
      onRetry={() => void refetch()}
    />
  );

  function content() {
    if (!data && isNotFound(error)) return <PrescriptionNotFound />;

    if (!data && isFetching) {
      return (
        <div role="status">
          <span className="sr-only">{t("items.loading")}</span>
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      );
    }

    if (!data) return errorCard;

    if (!data.meta.total) {
      return (
        <EmptyCard>
          <p role="status">{t("items.empty")}</p>
          {addButton}
        </EmptyCard>
      );
    }

    return (
      <DataTable
        columns={columns}
        data={data.items}
        page={page}
        limit={limit}
        total={data.meta.total}
        loading={isPlaceholderData}
        onPageChange={(next) => setPagination({ page: next, limit })}
        onLimitChange={(next) => setPagination({ page: 1, limit: next })}
        allowAdd={false}
        allowDelete={false}
      />
    );
  }

  return (
    <section className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">
          {t("items.title")}
        </h2>
        {Boolean(data?.meta.total) && addButton}
      </div>
      {/* The list below is out of date, for example without a new medicine. */}
      {data && error && errorCard}
      {content()}
      {canEdit && (
        <AddMedicineDialog
          viewerId={viewerId}
          prescription={prescription}
          open={isAdding}
          onOpenChange={setIsAdding}
        />
      )}
      {canEdit && medicine && (
        <EditMedicineDialog
          viewerId={viewerId}
          prescription={prescription}
          medicine={medicine}
          open={isEditing}
          onOpenChange={setIsEditing}
        />
      )}
      {canEdit && medicine && (
        <RemoveMedicineDialog
          viewerId={viewerId}
          prescription={prescription}
          medicine={medicine}
          isLast={
            data !== undefined &&
            data.meta.total <= 1 &&
            data.items.every(({ id }) => id === medicine.id)
          }
          open={isRemoving}
          onOpenChange={setIsRemoving}
        />
      )}
    </section>
  );
}

function PrescriptionContent({
  viewerId,
  prescription,
  canEdit,
}: {
  viewerId: string;
  prescription: Prescription;
  canEdit: boolean;
}) {
  const t = useTranslations("prescriptions");
  const locale = useLocale();
  const [isEditing, setIsEditing] = useState(false);

  return (
    <>
      <Section
        title={t("detail.prescription")}
        action={
          canEdit && (
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => setIsEditing(true)}
            >
              <Pencil aria-hidden />
              {t("edit.title")}
            </Button>
          )
        }
      >
        <InfoGrid>
          <InfoItem label={t("columns.issued_at")}>
            {formatAppointmentDate(prescription.issued_at, locale)}
          </InfoItem>
        </InfoGrid>
        <div className="mt-4 space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t("detail.instructions")}
          </h3>
          <NotesBlock
            text={prescription.instructions}
            emptyLabel={t("detail.no_instructions")}
          />
        </div>
      </Section>
      <PrescriptionItems
        viewerId={viewerId}
        prescription={prescription}
        canEdit={canEdit}
      />
      {canEdit && (
        <EditPrescriptionDialog
          viewerId={viewerId}
          prescription={prescription}
          open={isEditing}
          onOpenChange={setIsEditing}
        />
      )}
    </>
  );
}

function NoPrescription({
  viewerId,
  medicalRecordId,
  canEdit,
}: {
  viewerId: string;
  medicalRecordId: string;
  canEdit: boolean;
}) {
  const t = useTranslations("prescriptions");
  const [isCreating, setIsCreating] = useState(false);

  return (
    <EmptyCard>
      <p role="status">{t("none")}</p>
      {canEdit && (
        <>
          <Button
            type="button"
            className="mt-1 h-11"
            onClick={() => setIsCreating(true)}
          >
            <Plus aria-hidden />
            {t("form.title")}
          </Button>
          <CreatePrescriptionDialog
            viewerId={viewerId}
            medicalRecordId={medicalRecordId}
            open={isCreating}
            onOpenChange={setIsCreating}
          />
        </>
      )}
    </EmptyCard>
  );
}

// The prescription of one medical record with its medicines. It handles its own
// states, so it can sit inside any page that knows the medical record. It is
// read-only unless canEdit is set.
export function PrescriptionView({
  viewerId,
  medicalRecordId,
  canEdit = false,
}: {
  viewerId: string;
  medicalRecordId: string;
  canEdit?: boolean;
}) {
  const t = useTranslations("prescriptions");
  const { data, error, isFetching, refetch } = usePrescription(
    viewerId,
    medicalRecordId,
  );

  // First, so a prescription that is gone does not stay visible.
  if (isNotFound(error)) return <PrescriptionNotFound />;

  if (data) {
    return (
      <PrescriptionContent
        key={data.id}
        viewerId={viewerId}
        prescription={data}
        canEdit={canEdit}
      />
    );
  }

  if (data === null) {
    return (
      <NoPrescription
        viewerId={viewerId}
        medicalRecordId={medicalRecordId}
        canEdit={canEdit}
      />
    );
  }

  if (isFetching) {
    return (
      <div role="status">
        <span className="sr-only">{t("detail.loading")}</span>
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <ErrorCard
      message={t("detail.error")}
      retryLabel={t("retry")}
      isRetrying={isFetching}
      onRetry={() => void refetch()}
    />
  );
}
