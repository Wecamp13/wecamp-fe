"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import type { MedicalRecordArea } from "@/features/medical-records/types/medical-record.types";

import DiagnosisList from "./DiagnosisList";

type DiagnosisPageProps =
  | {
      area: MedicalRecordArea;
      context: "medical-record";
      medicalRecordId: string;
    }
  | {
      area: MedicalRecordArea;
      context: "appointment";
      medicalRecordId: string;
      appointmentId: string;
    };

function getAreaBase(area: MedicalRecordArea) {
  return area === "admin" ? "/admin" : "/clinic-admin";
}

export default function DiagnosisPage(props: DiagnosisPageProps) {
  const t = useTranslations("diagnoses");
  const areaBase = getAreaBase(props.area);
  const medicalRecordsPath = `${areaBase}/medical-records`;
  const appointmentsPath = `${areaBase}/appointments`;

  const isAppointmentContext = props.context === "appointment";

  const backHref = isAppointmentContext
    ? `${appointmentsPath}/${props.appointmentId}/medical-record`
    : `${medicalRecordsPath}/${props.medicalRecordId}`;

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <Link
        href={backHref}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {isAppointmentContext
          ? t("back.appointment")
          : t("back.medical_record")}
      </Link>

      <div>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      <section className="min-w-0 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card sm:p-5">
        <DiagnosisList medicalRecordId={props.medicalRecordId} />
      </section>
    </div>
  );
}
