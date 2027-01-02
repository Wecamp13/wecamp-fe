//
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  Ban,
  Check,
  ClipboardList,
  Pencil,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import dayjs from "dayjs";

import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Clinic } from "../../types/clinic.types";

const formatDate = (value: string) =>
  dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

function ClinicLogoCell({ clinic }: { clinic: Clinic }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(clinic.logo_url) && !failed;

  return (
    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
      {showImage ? (
        // Clinic logos can come from hosts outside the Next.js image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={clinic.logo_url ?? undefined}
          alt=""
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Stethoscope aria-hidden className="size-5 text-muted-foreground/50" />
      )}
    </div>
  );
}

export function useClinicColumns(): ColumnDef<
  typeof tableFeaturesConfig,
  Clinic
>[] {
  const t = useTranslations("clinics.admin");

  return [
    {
      id: "clinic",
      header: t("columns.clinic"),
      cell: ({ row: { original: clinic } }) => (
        <div className="flex items-center gap-3">
          <ClinicLogoCell clinic={clinic} />

          <div className="max-w-56 whitespace-normal wrap-anywhere">
            <div className="font-semibold">{clinic.name}</div>

            {clinic.email && (
              <div className="text-xs text-muted-foreground">
                {clinic.email}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "city",
      header: t("columns.city"),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.city || t("notAvailable")}
        </span>
      ),
    },
    {
      accessorKey: "phone",
      header: t("columns.phone"),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.phone || t("notAvailable")}
        </span>
      ),
    },
    {
      accessorKey: "is_active",
      header: t("columns.status"),
      cell: ({ row }) => {
        const isActive = row.original.is_active;

        return (
          <Badge
            variant="outline"
            className={
              isActive
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
                : "border-border bg-muted text-muted-foreground"
            }
          >
            {isActive ? t("active") : t("inactive")}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: t("columns.created_at"),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(row.original.created_at)}
        </span>
      ),
    },
  ];
}

export function useAdminClinicColumns(
  onChangeStatus: (clinic: Clinic) => void,
  onDelete: (clinic: Clinic) => void,
  clinicRouteBase = "/admin/clinics"
): ColumnDef<typeof tableFeaturesConfig, Clinic>[] {
  const t = useTranslations("clinics.admin");
  const clinicColumns = useClinicColumns();

  return [
    ...clinicColumns,
    {
      id: "actions",
      header: () => (
        <div className="flex justify-end">{t("columns.actions")}</div>
      ),
      cell: ({ row: { original: clinic } }) => (
        <div className="flex items-center justify-end gap-1">
          {/* View clinic admins */}
          <Link
            href={`/admin/clinics/${clinic.id}/admins`}
            prefetch={false}
            aria-label={t("viewAdminsNamed", { name: clinic.name })}
            title={t("viewAdminsNamed", { name: clinic.name })}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-secondary hover:text-primary dark:text-primary dark:hover:bg-primary/20"
          >
            <Users aria-hidden className="h-4 w-4" />
          </Link>

          {/* Manage clinic services */}
          <Link
            href={`${clinicRouteBase}/${clinic.id}/services`}
            prefetch={false}
            aria-label={t("viewServicesNamed", { name: clinic.name })}
            title={t("viewServicesNamed", { name: clinic.name })}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-secondary hover:text-primary dark:text-primary dark:hover:bg-primary/20"
          >
            <ClipboardList aria-hidden className="h-4 w-4" />
          </Link>

          {/* Edit */}
          <Link
            href={`/admin/clinics/${clinic.id}/edit`}
            prefetch={false}
            aria-label={t("editNamed", { name: clinic.name })}
            title={t("editNamed", { name: clinic.name })}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Pencil aria-hidden className="h-4 w-4" />
          </Link>

          {/* Activate / Deactivate */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={
              clinic.is_active
                ? "h-8 w-8 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/40"
                : "h-8 w-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
            }
            aria-label={
              clinic.is_active
                ? t("deactivateNamed", { name: clinic.name })
                : t("activateNamed", { name: clinic.name })
            }
            title={
              clinic.is_active
                ? t("deactivateNamed", { name: clinic.name })
                : t("activateNamed", { name: clinic.name })
            }
            onClick={() => onChangeStatus(clinic)}
          >
            {clinic.is_active ? (
              <Ban aria-hidden className="h-4 w-4" />
            ) : (
              <Check aria-hidden className="h-4 w-4" />
            )}
          </Button>

          {/* Delete */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={t("deleteNamed", { name: clinic.name })}
            title={t("deleteNamed", { name: clinic.name })}
            onClick={() => onDelete(clinic)}
          >
            <Trash2 aria-hidden className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];
}
