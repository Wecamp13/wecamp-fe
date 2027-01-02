"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { useTranslations } from "next-intl";
import dayjs from "dayjs";
import { Eye, PawPrint } from "lucide-react";
import Link from "next/link";
import { cn } from "cn";

import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { Status, Visit } from "../api/visits";

type TFunction = ReturnType<typeof useTranslations>;

interface VisitColumnsOptions {
  t: TFunction;
  path: string;
  staff: boolean;
}

const STATUS_CLASSES: Record<Status, string> = {
  PENDING:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400",
  CONFIRMED:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400",
  REJECTED:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400",
  CANCELLED: "border-border bg-muted text-muted-foreground",
  COMPLETED:
    "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-400",
};

const formatDate = (value: string) =>
  dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY") : "—";

export const getVisitColumns = ({
  t,
  path,
  staff,
}: VisitColumnsOptions): ColumnDef<typeof tableFeaturesConfig, Visit>[] => [
  // Pet
  {
    accessorKey: "pet",
    header: () => t("pet"),
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary text-primary dark:bg-primary/20 dark:text-secondary-foreground">
          <PawPrint className="h-5 w-5" aria-hidden="true" />
        </div>

        <Link
          className="block max-w-48 truncate font-semibold text-foreground hover:text-primary hover:underline"
          href={path + "/" + row.original.id}
        >
          {row.original.pet.name}
        </Link>
      </div>
    ),
  },

  // Owner (staff views) or clinic (customer views)
  {
    id: "party",
    header: () => t(staff ? "owner" : "clinic"),
    cell: ({ row }) => {
      const name = staff
        ? row.original.requested_by.full_name
        : row.original.clinic.name;

      return (
        <span
          className="block max-w-52 truncate text-sm font-medium text-foreground"
          title={name || undefined}
        >
          {name || "—"}
        </span>
      );
    },
  },

  // Service
  {
    accessorKey: "service_name_snapshot",
    header: () => t("service"),
    cell: ({ row }) => {
      const service = row.original.service_name_snapshot;

      return (
        <span
          className="block max-w-48 truncate text-sm text-muted-foreground"
          title={service || undefined}
        >
          {service || "—"}
        </span>
      );
    },
  },

  // Preferred date
  {
    accessorKey: "appointment_date",
    header: () => t("date"),
    cell: ({ row }) => (
      <span className="text-sm font-medium text-foreground">
        {formatDate(row.original.appointment_date)}
      </span>
    ),
  },

  // Status
  {
    accessorKey: "status",
    header: () => t("status"),
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={
          STATUS_CLASSES[row.original.status] ??
          "border-border bg-muted text-muted-foreground"
        }
      >
        {t(row.original.status)}
      </Badge>
    ),
  },

  // Actions
  {
    id: "actions",
    header: () => <div className="flex justify-end">{t("action")}</div>,
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <Link
          href={path + "/" + row.original.id}
          aria-label={t("view")}
          title={t("view")}
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon" }),
            "h-8 w-8 text-primary hover:bg-secondary hover:text-primary dark:text-primary dark:hover:bg-primary/20"
          )}
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    ),
  },
];
