"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { z } from "zod";

import {
  DetailSkeleton,
  formatAppointmentDate,
  InfoGrid,
  InfoItem,
  Section,
} from "@/features/medical-records/components/MedicalRecordDetails";
import type { MedicalRecordArea } from "@/features/medical-records/types/medical-record.types";
import { useAuthStore } from "@/stores/use-auth-store";
import { usePrescriptionListState } from "../hooks/use-prescription-list-state";
import { usePrescriptionRecord } from "../hooks/use-prescriptions";
import { isNotFound } from "../utils/is-not-found";
import { PrescriptionNotFound, PrescriptionView } from "./PrescriptionView";
import { ErrorCard } from "./StateCard";

function PrescriptionDetails({
  viewerId,
  medicalRecordId,
}: {
  viewerId: string;
  medicalRecordId: string;
}) {
  const t = useTranslations("prescriptions");
  const locale = useLocale();
  const {
    data: record,
    error,
    isFetching,
    refetch,
  } = usePrescriptionRecord(viewerId, medicalRecordId);

  if (!record) {
    if (isNotFound(error)) return <PrescriptionNotFound />;
    if (isFetching) return <DetailSkeleton />;

    return (
      <ErrorCard
        message={t("detail.error")}
        retryLabel={t("retry")}
        isRetrying={isFetching}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <>
      <Section title={t("detail.visit")}>
        <InfoGrid>
          <InfoItem label={t("columns.pet")}>
            {record.pet?.name || t("not_available")}
          </InfoItem>
          <InfoItem label={t("columns.clinic")}>
            {record.clinic?.name || t("not_available")}
          </InfoItem>
          <InfoItem label={t("columns.visit_date")}>
            {formatAppointmentDate(record.appointment_date, locale)}
          </InfoItem>
          <InfoItem label={t("detail.examiner")}>
            {record.examiner?.full_name || t("not_available")}
          </InfoItem>
        </InfoGrid>
      </Section>
      <PrescriptionView
        viewerId={viewerId}
        medicalRecordId={medicalRecordId}
        canEdit
      />
    </>
  );
}

export default function PrescriptionDetailPage({
  area,
}: {
  area: MedicalRecordArea;
}) {
  const t = useTranslations("prescriptions.detail");
  const { medicalRecordId } = useParams<{ medicalRecordId: string }>();
  const { listHref } = usePrescriptionListState(area);
  const viewerId = useAuthStore((state) => state.user?.id);

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <Link
        href={listHref}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t("back")}
      </Link>
      <div>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>
      {!z.uuid().safeParse(medicalRecordId).success ? (
        <PrescriptionNotFound />
      ) : viewerId ? (
        <PrescriptionDetails
          key={viewerId + medicalRecordId}
          viewerId={viewerId}
          medicalRecordId={medicalRecordId}
        />
      ) : (
        <DetailSkeleton />
      )}
    </div>
  );
}
