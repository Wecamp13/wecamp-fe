"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft, FileText, Inbox, TriangleAlert } from "lucide-react";

import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";

import useMedicalRecord from "../hooks/use-medical-records";
import { MedicalRecordPrescription } from "@/features/prescriptions/components/MedicalRecordPrescription";
import { ClinicVaccinationAction } from "@/features/vaccinations/components/ClinicVaccinationAction";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import type { MedicalRecordArea } from "../types/medical-record.types";
import { DetailSkeleton, MedicalRecordDetails } from "./MedicalRecordDetails";
import { MedicalRecordUpdateDialog } from "./MedicalRecordUpdateDialog";

function getListPath(area: MedicalRecordArea) {
  return area === "admin" ? "/admin/medical-records" : "/clinic-admin/medical-records";
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {label}
    </Link>
  );
}

export default function MedicalRecordDetailPage({
  area,
}: {
  area: MedicalRecordArea;
}) {
  const t = useTranslations("medical_records");
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const listPath = getListPath(area);

  const { useMedicalRecordDetail } = useMedicalRecord();
  const { data, isLoading, error, refetch } = useMedicalRecordDetail(id ?? "");

  const { data: profile } = useProfileIdentity();
  const userRoles = profile?.roles ?? [];
  const canUpdate = userRoles.includes("ADMIN") || userRoles.includes("CLINIC_ADMIN");

  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);

  const statusCode = error instanceof ApiError ? error.statusCode : undefined;
  const notFound = !id || statusCode === 400 || statusCode === 404;
  const forbidden = statusCode === 403;

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <BackLink href={listPath} label={t("detail.back")} />

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-primary sm:text-2xl">
            {t("detail.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("detail.description")}
          </p>
        </div>
        {canUpdate && data && (
          <div className="flex flex-wrap items-center gap-2">
            {area === "clinic-admin" && !isLoading && !error && data.id === id && (
              <ClinicVaccinationAction record={data} profile={profile} />
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsUpdateDialogOpen(true)}
              className="h-10 px-6"
            >
              <FileText className="h-4 w-4 mr-2" aria-hidden="true" />
              {t("actions.edit")}
            </Button>
          </div>
        )}
      </div>

      {notFound ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <Inbox className="h-8 w-8 text-primary" />
            <span role="alert" className="text-sm font-medium text-foreground">
              {t("detail.not_found")}
            </span>
            <span className="text-sm">{t("detail.not_found_hint")}</span>
          </div>
        </div>
      ) : isLoading ? (
        <DetailSkeleton />
      ) : forbidden ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <TriangleAlert className="h-8 w-8 text-destructive" />
            <span role="alert" className="text-sm">
              {t("detail.forbidden")}
            </span>
          </div>
        </div>
      ) : error || !data ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <TriangleAlert className="h-8 w-8 text-destructive" />
            <span role="alert" className="text-sm">
              {t("detail.error")}
            </span>
            <Button type="button" onClick={() => void refetch()}>
              {t("detail.retry")}
            </Button>
          </div>
        </div>
      ) : (
        <MedicalRecordDetails
          data={data}
          diagnosesHref={`${listPath}/${data.id}/diagnoses`}
          prescription={
            <MedicalRecordPrescription medicalRecordId={data.id} canEdit />
          }
        />
      )}

      {canUpdate && data && (
        <MedicalRecordUpdateDialog
          recordId={data.id}
          examinationNotes={data.examination_notes}
          treatmentNotes={data.treatment_notes}
          open={isUpdateDialogOpen}
          onOpenChange={setIsUpdateDialogOpen}
        />
      )}
    </div>
  );
}
