"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import type { MedicalRecordDetailData } from "../types/medical-record.types";
import {
  getAppointmentStatusClassName,
  getAppointmentStatusLabel,
} from "../utils/medical-record-status";
import { getSeverityClassName } from "../utils/diagnosis-severity";

export const card =
  "min-w-0 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card sm:p-5";

export function formatDateTime(value: string, locale: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatAppointmentDate(value: string, locale: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);

  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
    dateStyle: "medium",
    ...(isDateOnly ? { timeZone: "UTC" } : { timeStyle: "short" }),
  }).format(date);
}

function InfoGrid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</dl>;
}

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1 rounded-lg bg-muted/50 p-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>

      <dd className="break-words text-sm font-medium text-foreground">
        {children}
      </dd>
    </div>
  );
}

function Section({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`${card} ${className}`}>
      <h2 className="mb-4 text-base font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function StatusBadge({
  status,
  t,
}: {
  status: string | undefined;
  t: ReturnType<typeof useTranslations>;
}) {
  if (!status) {
    return <span className="text-muted-foreground">{t("detail.missing_value")}</span>;
  }

  return (
    <Badge variant="outline" className={getAppointmentStatusClassName(status)}>
      {getAppointmentStatusLabel(t, status)}
    </Badge>
  );
}

function NotesBlock({
  text,
  emptyLabel,
}: {
  text: string | null | undefined;
  emptyLabel: string;
}) {
  const notes = text?.trim();

  if (!notes) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
      {notes}
    </p>
  );
}

export function MedicalRecordDetails({
  data,
}: {
  data: MedicalRecordDetailData;
}) {
  const t = useTranslations("medical_records");
  const locale = useLocale();

  const appointment = data.appointment;
  const appointmentDate = appointment?.appointment_date ?? data.appointment_date;
  const appointmentStatus = appointment?.status;
  const petName = data.pet?.name?.trim();
  const petSpecies = data.pet?.species?.trim();
  const clinicName = data.clinic?.name?.trim();
  const examinerName = data.examiner?.full_name?.trim();
  const diagnoses = data.diagnoses ?? [];

  return (
    <div className="space-y-5">
      <Section title={t("detail.sections.overview")}>
        <InfoGrid>
          <InfoItem label={t("detail.fields.record_id")}>
            <span className="break-all">{data.id}</span>
          </InfoItem>

          <InfoItem label={t("detail.fields.appointment_date")}>
            {formatAppointmentDate(appointmentDate, locale)}
          </InfoItem>

          <InfoItem label={t("detail.fields.appointment_status")}>
            <StatusBadge status={appointmentStatus} t={t} />
          </InfoItem>
        </InfoGrid>
      </Section>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Section title={t("detail.sections.pet")}>
          <InfoGrid>
            <InfoItem label={t("detail.fields.pet_name")}>
              {petName || data.pet_id || t("detail.missing_value")}
            </InfoItem>

            <InfoItem label={t("detail.fields.species")}>
              {petSpecies || t("detail.missing_value")}
            </InfoItem>
          </InfoGrid>
        </Section>

        <Section title={t("detail.sections.appointment")}>
          <InfoGrid>
            <InfoItem label={t("detail.fields.appointment_id")}>
              <span className="break-all">
                {data.appointment_id || t("detail.missing_value")}
              </span>
            </InfoItem>

            <InfoItem label={t("detail.fields.appointment_date")}>
              {formatAppointmentDate(appointmentDate, locale)}
            </InfoItem>

            <InfoItem label={t("detail.fields.appointment_status")}>
              <StatusBadge status={appointmentStatus} t={t} />
            </InfoItem>
          </InfoGrid>
        </Section>

        <Section title={t("detail.sections.clinic")}>
          <InfoGrid>
            <InfoItem label={t("detail.fields.clinic_name")}>
              {clinicName || data.clinic_id || t("detail.missing_value")}
            </InfoItem>
          </InfoGrid>
        </Section>

        <Section title={t("detail.sections.examination")}>
          <InfoGrid>
            <InfoItem label={t("detail.fields.examined_by")}>
              {examinerName || data.examined_by || t("detail.missing_value")}
            </InfoItem>

            <InfoItem label={t("detail.fields.examined_at")}>
              {formatDateTime(data.examined_at, locale)}
            </InfoItem>
          </InfoGrid>

          <div className="mt-4 space-y-2">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("detail.fields.examination_notes")}
            </h3>

            <NotesBlock
              text={data.examination_notes}
              emptyLabel={t("detail.no_examination_notes")}
            />
          </div>
        </Section>
      </div>

      <Section title={t("detail.sections.diagnosis")}>
        {diagnoses.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("detail.no_diagnoses")}</p>
        ) : (
          <ul className="space-y-3">
            {diagnoses.map((diagnosis, index) => (
              <li
                key={diagnosis.id}
                className="rounded-lg border border-border/40 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    {diagnosis.name?.trim() ||
                      t("detail.diagnosis_fallback", { index: index + 1 })}
                  </span>

                  {diagnosis.severity ? (
                    <Badge
                      variant="outline"
                      className={getSeverityClassName(diagnosis.severity)}
                    >
                      <span
                        className="size-1.5 rounded-full bg-current"
                        aria-hidden="true"
                      />
                      {t("detail.fields.diagnosis_severity")}:{" "}
                      {diagnosis.severity}
                    </Badge>
                  ) : null}
                </div>

                {diagnosis.description?.trim() ? (
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
                    {diagnosis.description}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t("detail.sections.treatment")}>
        <NotesBlock
          text={data.treatment_notes}
          emptyLabel={t("detail.no_treatment_notes")}
        />
      </Section>

      <Section title={t("detail.sections.timestamps")}>
        <InfoGrid>
          <InfoItem label={t("detail.fields.created_at")}>
            {formatDateTime(data.created_at, locale)}
          </InfoItem>

          <InfoItem label={t("detail.fields.updated_at")}>
            {formatDateTime(data.updated_at, locale)}
          </InfoItem>
        </InfoGrid>
      </Section>
    </div>
  );
}

export function DetailSkeleton() {
  const t = useTranslations("medical_records");

  return (
    <div role="status" aria-busy="true" className="space-y-5">
      <span className="sr-only">{t("detail.loading")}</span>

      <div aria-hidden className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>

      <div aria-hidden className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-40 w-full rounded-lg" />
        ))}
      </div>

      <Skeleton aria-hidden className="h-32 w-full rounded-lg" />
    </div>
  );
}