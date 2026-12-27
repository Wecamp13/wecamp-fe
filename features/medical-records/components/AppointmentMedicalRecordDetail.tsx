"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft, Inbox, TriangleAlert } from "lucide-react";
import { z } from "zod";
import type { ReactNode } from "react";

import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";

import useAppointmentMedRecord from "../hooks/use-appointment-med-record";
import { DetailSkeleton, MedicalRecordDetails } from "./MedicalRecordDetails";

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

  const valid = z.uuid().safeParse(appointmentId).success;
  const statusCode = error instanceof ApiError ? error.statusCode : undefined;
  const notFound = !valid || statusCode === 400 || statusCode === 404;
  const forbidden = statusCode === 403;

  const backHref = appointmentId
    ? `${BACK_PATHS[area]}/${appointmentId}`
    : BACK_PATHS[area];

  return (
    <div className="w-full min-w-0 space-y-5">
      <Link
        href={backHref}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg font-medium text-primary hover:underline"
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

      {notFound ? (
        stateCard(
          <>
            <Inbox className="h-8 w-8 text-primary" />
            <span role="alert" className="text-sm font-medium text-foreground">
              {area === "customer"
                ? t("empty_customer_title")
                : t("empty_staff_title")}
            </span>
            <span className="text-sm">
              {area === "customer"
                ? t("empty_customer_text")
                : t("empty_staff_text")}
            </span>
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
        <MedicalRecordDetails data={data} />
      )}
    </div>
  );
}