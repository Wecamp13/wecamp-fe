"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { useLocale, useTranslations } from "next-intl";
import { Eye, FilePlus2, Pencil, Pill, Trash2 } from "lucide-react";

import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatAppointmentDate } from "@/features/medical-records/components/MedicalRecordDetails";
import type { PrescriptionRow } from "../hooks/use-prescriptions";
import type { PrescriptionItem } from "../types/prescription.types";

// The shared table keeps every cell on one line, so long text wraps here.
const wrap =
  "block min-w-24 max-w-36 whitespace-normal sm:max-w-52 wrap-anywhere";

function NameCell({
  details,
  name,
}: {
  details: PrescriptionRow["details"];
  name: string | undefined;
}) {
  const t = useTranslations("prescriptions");

  if (details.isPending) return <Skeleton className="h-4 w-28" />;
  return <span className={wrap}>{name || t("not_available")}</span>;
}

function IssueDateCell({ row }: { row: PrescriptionRow }) {
  const t = useTranslations("prescriptions");
  const locale = useLocale();
  const { details, prescription } = row;
  const failed = [details, prescription].filter((query) => query.isError);

  return (
    <div className="space-y-1">
      {prescription.isPending ? (
        <Skeleton className="h-4 w-28" />
      ) : prescription.data ? (
        <span>
          {formatAppointmentDate(prescription.data.issued_at, locale)}
        </span>
      ) : prescription.data === null ? (
        <span className="text-muted-foreground">{t("none")}</span>
      ) : null}
      {failed.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span role="alert" className="text-destructive">
            {t("row_error")}
          </span>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={failed.some((query) => query.isFetching)}
            onClick={() => failed.forEach((query) => void query.refetch())}
          >
            {t("retry")}
          </Button>
        </div>
      )}
    </div>
  );
}

function RowActions({
  row,
  href,
  onCreate,
}: {
  row: PrescriptionRow;
  href: string;
  onCreate: () => void;
}) {
  const t = useTranslations("prescriptions");
  const locale = useLocale();
  const date = formatAppointmentDate(row.visitDate, locale);
  const pet = row.details.data?.pet?.name;

  return (
    <div className="flex items-center justify-end gap-1">
      {row.prescription.data === null && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-primary hover:bg-secondary hover:text-primary"
          aria-label={
            pet ? t("create_for", { pet, date }) : t("create_unnamed", { date })
          }
          title={t("form.title")}
          onClick={onCreate}
        >
          <FilePlus2 aria-hidden className="h-4 w-4" />
        </Button>
      )}
      <Link
        href={href}
        prefetch={false}
        aria-label={
          pet ? t("view", { pet, date }) : t("view_unnamed", { date })
        }
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-primary dark:hover:bg-primary/20"
      >
        <Eye aria-hidden className="h-4 w-4" />
      </Link>
    </div>
  );
}

export function usePrescriptionColumns(
  detailHref: (medicalRecordId: string) => string,
  onCreate: (medicalRecordId: string) => void
): ColumnDef<typeof tableFeaturesConfig, PrescriptionRow>[] {
  const t = useTranslations("prescriptions.columns");
  const locale = useLocale();

  return [
    {
      id: "pet",
      header: t("pet"),
      cell: ({ row: { original } }) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary text-primary dark:bg-primary/20 dark:text-secondary-foreground">
            <Pill className="h-5 w-5" aria-hidden="true" />
          </div>

          <NameCell
            details={original.details}
            name={original.details.data?.pet?.name}
          />
        </div>
      ),
    },
    {
      id: "clinic",
      header: t("clinic"),
      cell: ({ row: { original } }) => (
        <NameCell
          details={original.details}
          name={original.details.data?.clinic?.name}
        />
      ),
    },
    {
      id: "visit_date",
      header: t("visit_date"),
      cell: ({ row: { original } }) =>
        formatAppointmentDate(original.visitDate, locale),
    },
    {
      id: "issued_at",
      header: t("issued_at"),
      cell: ({ row: { original } }) => <IssueDateCell row={original} />,
    },
    {
      id: "actions",
      header: () => <div className="text-right">{t("action")}</div>,
      cell: ({ row: { original } }) => (
        <RowActions
          row={original}
          href={detailHref(original.id)}
          onCreate={() => onCreate(original.id)}
        />
      ),
    },
  ];
}

// The table is read-only without actions.
export function usePrescriptionItemColumns(actions?: {
  onEdit: (medicine: PrescriptionItem) => void;
  onRemove: (medicine: PrescriptionItem) => void;
}): ColumnDef<typeof tableFeaturesConfig, PrescriptionItem>[] {
  const t = useTranslations("prescriptions");

  const columns: ColumnDef<typeof tableFeaturesConfig, PrescriptionItem>[] = [
    {
      id: "medication_name",
      header: t("items.medication_name"),
      cell: ({ row }) => (
        <span className={`${wrap} font-medium`}>
          {row.original.medication_name}
        </span>
      ),
    },
    {
      id: "dosage",
      header: t("items.dosage"),
      cell: ({ row }) => <span className={wrap}>{row.original.dosage}</span>,
    },
    {
      id: "frequency",
      header: t("items.frequency"),
      cell: ({ row }) => <span className={wrap}>{row.original.frequency}</span>,
    },
    {
      id: "duration",
      header: t("items.duration"),
      cell: ({ row }) => t("items.days", { count: row.original.duration_days }),
    },
    {
      id: "instructions",
      header: t("items.instructions"),
      cell: ({ row }) => (
        <span className={`${wrap} text-muted-foreground`}>
          {row.original.instructions?.trim() || t("not_available")}
        </span>
      ),
    },
  ];

  if (actions) {
    columns.push({
      id: "actions",
      header: () => <div className="text-right">{t("columns.action")}</div>,
      cell: ({ row: { original } }) => (
        <div className="flex justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={t("edit_medicine.action", {
              name: original.medication_name,
            })}
            onClick={() => actions.onEdit(original)}
          >
            <Pencil aria-hidden className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={t("remove_medicine.action", {
              name: original.medication_name,
            })}
            onClick={() => actions.onRemove(original)}
          >
            <Trash2 aria-hidden className="h-4 w-4" />
          </Button>
        </div>
      ),
    });
  }

  return columns;
}
