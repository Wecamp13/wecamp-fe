"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { useTranslations } from "next-intl";
import dayjs from "dayjs";
import { ShieldUser } from "lucide-react";

import { tableFeaturesConfig } from "@/components/table/config/table-features";
import type { Role } from "../types/role.types";

type TFunction = ReturnType<typeof useTranslations>;

interface RoleColumnsOptions {
  t: TFunction;
}

const formatDate = (value: string) =>
  dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

export const getRoleColumns = ({
  t,
}: RoleColumnsOptions): ColumnDef<typeof tableFeaturesConfig, Role>[] => [
  // Role name
  {
    accessorKey: "name",
    header: () => t("columns.name"),
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#F7E6EB] text-[#853653] dark:bg-[#853653]/20 dark:text-[#F7E6EB]">
          <ShieldUser className="h-5 w-5" />
        </div>

        <span className="font-semibold text-foreground">
          {row.original.name}
        </span>
      </div>
    ),
  },

  // Description
  {
    accessorKey: "description",
    header: () => t("columns.description"),
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {row.original.description || t("not_available")}
      </span>
    ),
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

  // Updated at
  {
    accessorKey: "updated_at",
    header: () => t("columns.updated_at"),
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {formatDate(row.original.updated_at)}
      </span>
    ),
  },
];
