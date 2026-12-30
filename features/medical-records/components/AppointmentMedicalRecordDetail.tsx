"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft, FileText, Inbox, TriangleAlert } from "lucide-react";
import { z } from "zod";
import type { ReactNode } from "react";

import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";

import useAppointmentMedRecord from "../hooks/use-appointment-med-record";
import { MedicalRecordPrescription } from "@/features/prescriptions/components/MedicalRecordPrescription";
import { ClinicVaccinationAction } from "@/features/vaccinations/components/ClinicVaccinationAction";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { DetailSkeleton, MedicalRecordDetails } from "./MedicalRecordDetails";
import AppointmentMedicalRecordCreateForm from "./AppointmentMedicalRecordCreateForm";
import { MedicalRecordUpdateDialog } from "./MedicalRecordUpdateDialog";

export type AppointmentRecordArea =
  | "customer"
  | "clinic-admin"
  | "admin";

const BACK_PATHS = {
  customer: "/customer/appointments",
  "clinic-admin": "/clinic-admin/appointments",
  admin: "/admin/appointments",
} as const;

function stateCard(children: ReactNode) {
  return (
    <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
      <div className="flex flex-col items-center justify-center gap-2 text-center text-muted-foreground">
        {children}
      </div>
    </div>
  );
}

export default function AppointmentMedicalRecordDetail({
  area,
}: {
  area: AppointmentRecordArea;
}) {
  const t = useTranslations("medical_records.appointment");
  const params = useParams<{ id: string }>();
  const appointmentId = params?.id ?? "";

  const { useAppointmentMedRecordDetail } = useAppointmentMedRecord();
  const { data, isLoading, error, refetch } =
    useAppointmentMedRecordDetail(appointmentId);

  const { data: profile } = useProfileIdentity();
  const userRoles = profile?.roles ?? [];
  const isStaff =
    userRoles.includes("ADMIN") || userRoles.includes("CLINIC_ADMIN");
  const canUpdate = isStaff;

  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);

  const valid = z.uuid().safeParse(appointmentId).success;
  const statusCode = error instanceof ApiError ? error.statusCode : undefined;
  const forbidden = statusCode === 403;
  const canCreate = valid && statusCode === 404 && isStaff;
  const customerNoRecord = valid && statusCode === 404 && !isStaff;
  const recordExists = !!data;

  const backHref = appointmentId
    ? `${BACK_PATHS[area]}/${appointmentId}`
    : BACK_PATHS[area];

  return (
    <div className="w-full min-w-0 space-y-5">
      <Link
        href={backHref}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t("back")}
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-primary sm:text-2xl">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
        </div>
        {canUpdate && data && (
          <div className="flex flex-wrap items-center gap-2">
            {area === "clinic-admin" && !isLoading && !error && valid && data.appointment_id === appointmentId && (
              <ClinicVaccinationAction record={data} profile={profile} />
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsUpdateDialogOpen(true)}
              className="h-10 px-6"
            >
              <FileText className="h-4 w-4 mr-2" aria-hidden="true" />
              {t("edit")}
            </Button>
          </div>
        )}
      </div>

      {!valid || statusCode === 400 ? (
        stateCard(
          <>
            <Inbox className="h-8 w-8 text-primary" />
            <span role="alert" className="text-sm font-medium text-foreground">
              {t("not_found")}
            </span>
            <span className="text-sm">{t("not_found_hint")}</span>
          </>,
        )
      ) : isLoading ? (
        <DetailSkeleton />
      ) : forbidden ? (
        stateCard(
          <>
            <TriangleAlert className="h-8 w-8 text-destructive" />
            <span role="alert" className="text-sm">
              {t("forbidden")}
            </span>
          </>,
        )
      ) : customerNoRecord ? (
        stateCard(
          <>
            <Inbox className="h-8 w-8 text-primary" />
            <span role="alert" className="text-sm font-medium text-foreground">
              {t("empty_customer_title")}
            </span>
            <span className="text-sm">{t("empty_customer_text")}</span>
            <Link
              href={backHref}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft aria-hidden className="size-4" />
              {t("back")}
            </Link>
          </>,
        )
      ) : canCreate ? (
        <AppointmentMedicalRecordCreateForm appointmentId={appointmentId} />
      ) : error || !data ? (
        stateCard(
          <>
            <TriangleAlert className="h-8 w-8 text-destructive" />
            <span role="alert" className="text-sm">
              {t("error")}
            </span>
            <Button type="button" onClick={() => void refetch()}>
              {t("retry")}
            </Button>
          </>,
        )
      ) : (
        <MedicalRecordDetails
          data={data}
          diagnosesHref={
            area === "customer"
              ? undefined
              : `/${area}/appointments/${appointmentId}/medical-record/${data.id}/diagnoses`
          }
          prescription={
            <MedicalRecordPrescription
              medicalRecordId={data.id}
              canEdit={area !== "customer"}
            />
          }
        />
      )}

      {canUpdate && recordExists && data && (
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
