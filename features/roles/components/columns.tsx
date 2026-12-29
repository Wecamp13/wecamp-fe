"use client";

import type { ColumnDef, Row } from "@tanstack/react-table";
import type { useTranslations } from "next-intl";
import dayjs from "dayjs";
import { Pencil, ShieldUser } from "lucide-react";

import { tableFeaturesConfig } from "@/components/table/config/table-features";
import type { Role } from "../types/role.types";
import { Button } from "@/components/ui/button";

type TFunction = ReturnType<typeof useTranslations>;

interface RoleColumnsOptions {
  t: TFunction;
  onUpdate: (role: Role) => void;
}

const formatDate = (value: string) =>
  dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

// Actions
function RoleActionsCell({
  role,
  t,
  onUpdate,
}: {
  role: Role;
  t: TFunction;
  onUpdate: (role: Role) => void;
}) {
  const handleUpdate = () => {
    onUpdate(role);
  };

  return (
    <div className="flex w-full items-center justify-end">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 w-8 text-muted-foreground hover:bg-muted hover:text-foreground"
        onClick={handleUpdate}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

export const getRoleColumns = ({
  t,
  onUpdate,
}: RoleColumnsOptions): ColumnDef<typeof tableFeaturesConfig, Role>[] => [
  // Role name
  {
    accessorKey: "name",
    header: () => t("columns.name"),
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary text-primary dark:bg-primary/20 dark:text-secondary-foreground">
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
  // Actions
  {
    id: "actions",
    header: () => t("columns.action"),
    cell: ({ row }) => (
      <RoleActionsCell role={row.original} t={t} onUpdate={onUpdate} />
    ),
  },
];
