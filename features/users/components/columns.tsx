"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { useTranslations } from "next-intl";
import dayjs from "dayjs";

import { tableFeaturesConfig } from "@/components/table/config/table-features";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { User } from "../types/user.types";

type TFunction = ReturnType<typeof useTranslations>;

interface UserColumnsOptions {
  t: TFunction;
}

const formatDate = (value: string) =>
  dayjs(value).isValid() ? dayjs(value).format("DD/MM/YYYY HH:mm") : "—";

const initialsFor = (name: string | undefined) => {
  const value = (name ?? "").trim();
  if (!value) return "U";
  return value
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

export const getUserColumns = ({
  t,
}: UserColumnsOptions): ColumnDef<typeof tableFeaturesConfig, User>[] => [
  // User (avatar, full name, email)
  {
    accessorKey: "full_name",
    header: () => t("columns.user"),
    cell: ({ row }) => {
      const user = row.original;

      return (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7E6EB] text-[#853653] dark:bg-[#853653]/20 dark:text-[#F7E6EB]">
            <Avatar className="h-8 w-8">
              {user.avatar_url ? (
                <AvatarImage src={user.avatar_url} alt={user.full_name} />
              ) : (
                <AvatarFallback>{initialsFor(user.full_name)}</AvatarFallback>
              )}
            </Avatar>
          </div>

          <div className="min-w-0">
            <span className="font-semibold text-foreground block truncate">
              {user.full_name}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {user.email}
            </span>
          </div>
        </div>
      );
    },
  },

  // Phone number
  {
    accessorKey: "phone",
    header: () => t("columns.phone"),
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {row.original.phone || t("not_available")}
      </span>
    ),
  },

  // Roles
  {
    id: "roles",
    accessorFn: (row) => row.roles.map((role) => role.name).join(", "),
    header: () => t("columns.roles"),
    cell: ({ row }) => {
      const roles = row.original.roles;

      if (!roles.length) {
        return (
          <span className="text-sm text-muted-foreground">
            {t("not_available")}
          </span>
        );
      }

      return (
        <div className="flex flex-wrap gap-1.5">
          {roles.map((role) => (
            <Badge key={role.id} variant="outline">
              {t(`roles.${role.name.toLowerCase()}`)}
            </Badge>
          ))}
        </div>
      );
    },
  },

  // Status
  {
    accessorKey: "is_active",
    header: () => t("columns.status"),
    cell: ({ row }) => {
      const isActive = row.original.is_active;

      return (
        <Badge variant={isActive ? "default" : "outline"}>
          {isActive ? t("status.active") : t("status.inactive")}
        </Badge>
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
];
