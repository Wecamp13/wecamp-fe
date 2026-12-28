"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { useTranslations } from "next-intl";
import dayjs from "dayjs";
import { Eye, FileHeart } from "lucide-react";

import { tableFeaturesConfig } from "@/components/table/config/table-features";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { MedicalRecordResponse } from "../types/medical-record.types";
import {
  getAppointmentStatusClassName,
  getAppointmentStatusLabel,
} from "../utils/medical-record-status";

type TFunction = ReturnType<typeof useTranslations>;

interface MedicalRecordColumnsOptions {
  t: TFunction;
  onView: (record: MedicalRecordResponse) => void;
}

const formatDate = (value: string) =>
  dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

function MedicalRecordActionsCell({
  record,
  t,
  onView,
}: {
  record: MedicalRecordResponse;
  t: TFunction;
  onView: (record: MedicalRecordResponse) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-primary hover:bg-secondary hover:text-primary dark:text-primary dark:hover:bg-primary/20"
        onClick={() => onView(record)}
      >
        <Eye className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

export const getMedicalRecordColumns = ({
  t,
  onView,
}: MedicalRecordColumnsOptions): ColumnDef<
  typeof tableFeaturesConfig,
  MedicalRecordResponse
>[] => [
  // Appointment (date and status)
  {
    id: "appointment",
    accessorFn: (row) =>
      row.appointment?.appointment_date ?? row.appointment_date,
    header: () => t("columns.appointment"),
    cell: ({ row }) => {
      const record = row.original;
      const appointmentDate =
        record.appointment?.appointment_date ?? record.appointment_date;
      const status = record.appointment?.status;

      return (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary text-primary dark:bg-primary/20 dark:text-secondary-foreground">
            <FileHeart className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <span className="block text-sm font-medium text-foreground">
              {formatDate(appointmentDate)}
            </span>

            {status ? (
              <Badge
                variant="outline"
                className={getAppointmentStatusClassName(status)}
              >
                {getAppointmentStatusLabel(t, status)}
              </Badge>
            ) : null}
          </div>
        </div>
      );
    },
  },

  // Examined at
  {
    accessorKey: "examined_at",
    header: () => t("columns.examined_at"),
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {formatDate(row.original.examined_at)}
      </span>
    ),
  },

  // Examination notes
  {
    id: "examination_notes",
    accessorFn: (row) => row.examination_notes ?? "",
    header: () => t("columns.examination_notes"),
    cell: ({ row }) => {
      const notes = row.original.examination_notes?.trim();

      if (!notes) {
        return (
          <span className="text-sm text-muted-foreground">
            {t("not_available")}
          </span>
        );
      }

      return (
        <span
          className="block max-w-56 truncate text-sm text-muted-foreground"
          title={notes}
        >
          {notes}
        </span>
      );
    },
  },

  // Treatment notes
  {
    id: "treatment_notes",
    accessorFn: (row) => row.treatment_notes ?? "",
    header: () => t("columns.treatment_notes"),
    cell: ({ row }) => {
      const notes = row.original.treatment_notes?.trim();

      if (!notes) {
        return (
          <span className="text-sm text-muted-foreground">
            {t("not_available")}
          </span>
        );
      }

      return (
        <span
          className="block max-w-56 truncate text-sm text-muted-foreground"
          title={notes}
        >
          {notes}
        </span>
      );
    },
  },

  // Created at
  {
    accessorKey: "created_at",
    header: () => t("columns.created_at"),
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {formatDate(row.original.created_at)}
      </span>
    ),
  },

  // Actions
  {
    id: "actions",
    header: () => <div className="flex justify-end">{t("columns.action")}</div>,
    cell: ({ row }) => (
      <MedicalRecordActionsCell record={row.original} t={t} onView={onView} />
    ),
  },
];
