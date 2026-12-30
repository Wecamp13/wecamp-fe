"use client";

import type { ColumnDef } from "@tanstack/react-table";
import dayjs from "dayjs";
import { UserMinus } from "lucide-react";
import { useTranslations } from "next-intl";

import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { ClinicAdminListItem } from "../../types/clinic.types";

export type ClinicAdminTableRow = ClinicAdminListItem & { id: string };

const formatDate = (value: string) =>
  dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

export const initialsFor = (name: string | undefined) => {
  const value = (name ?? "").trim();

  if (!value) return "A";

  return value
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

export function useAdminClinicAdminColumns(
  onRemove: (admin: ClinicAdminListItem) => void,
): ColumnDef<typeof tableFeaturesConfig, ClinicAdminTableRow>[] {
  const t = useTranslations("clinics.admin.admins");

  return [
    {
      id: "admin",
      header: t("columns.admin"),
      cell: ({ row: { original: admin } }) => (
        <div className="flex items-center gap-3">
          <Avatar className="size-10">
            {admin.avatar_url ? (
              <AvatarImage src={admin.avatar_url} alt="" />
            ) : (
              <AvatarFallback>{initialsFor(admin.full_name)}</AvatarFallback>
            )}
          </Avatar>
          <div className="max-w-56 whitespace-normal wrap-anywhere">
            <div className="font-semibold">{admin.full_name}</div>
            <div className="text-xs text-muted-foreground">{admin.email}</div>
          </div>
        </div>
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
      accessorKey: "joined_at",
      header: t("columns.joined_at"),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(row.original.joined_at)}
        </span>
      ),
    },
    {
      id: "actions",
      header: t("columns.actions"),
      cell: ({ row: { original: admin } }) => (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={t("removeNamed", { name: admin.full_name })}
          title={t("removeNamed", { name: admin.full_name })}
          onClick={() => onRemove(admin)}
        >
          <UserMinus aria-hidden className="h-4 w-4" />
        </Button>
      ),
    },
  ];
}
