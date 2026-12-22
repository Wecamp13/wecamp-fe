"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { useTranslations } from "next-intl";
import dayjs from "dayjs";
import { Ban, Check, Pencil, Trash2 } from "lucide-react";

import { tableFeaturesConfig } from "@/components/table/config/table-features";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { User } from "../types/user.types";

type TFunction = ReturnType<typeof useTranslations>;

interface UserColumnsOptions {
  t: TFunction;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onChangeStatus: (user: User) => void;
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

function UserActionsCell({
  user,
  t,
  onEdit,
  onDelete,
  onChangeStatus,
}: {
  user: User;
  t: TFunction;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onChangeStatus: (user: User) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      {/* Edit */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={t("actions.edit")}
        title={t("actions.edit")}
        onClick={() => onEdit(user)}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </Button>

      {/* Activate / Deactivate */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={
          user.is_active
            ? "h-8 w-8 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/40"
            : "h-8 w-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
        }
        aria-label={
          user.is_active ? t("actions.deactivate") : t("actions.activate")
        }
        title={user.is_active ? t("actions.deactivate") : t("actions.activate")}
        onClick={() => onChangeStatus(user)}
      >
        {user.is_active ? (
          <Ban className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Check className="h-4 w-4" aria-hidden="true" />
        )}
      </Button>

      {/* Delete */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
        aria-label={t("actions.delete")}
        title={t("actions.delete")}
        onClick={() => onDelete(user)}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

export const getUserColumns = ({
  t,
  onEdit,
  onDelete,
  onChangeStatus,
}: UserColumnsOptions): ColumnDef<typeof tableFeaturesConfig, User>[] => [
  // User (avatar, full name, email)
  {
    accessorKey: "full_name",
    header: () => t("columns.user"),
    cell: ({ row }) => {
      const user = row.original;

      return (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-primary dark:bg-primary/20 dark:text-secondary-foreground">
            <Avatar className="h-8 w-8">
              {user.avatar_url ? (
                <AvatarImage src={user.avatar_url} alt={user.full_name} />
              ) : (
                <AvatarFallback>{initialsFor(user.full_name)}</AvatarFallback>
              )}
            </Avatar>
          </div>

          <div className="min-w-0">
            <span className="block truncate font-semibold text-foreground">
              {user.full_name}
            </span>

            <span className="truncate text-xs text-muted-foreground">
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
        <Badge
          variant="outline"
          className={
            isActive
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
              : "border-border bg-muted text-muted-foreground"
          }
        >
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

  // Actions
  {
    id: "actions",
    header: () => <div className="flex justify-end">{t("columns.action")}</div>,
    cell: ({ row }) => (
      <UserActionsCell
        user={row.original}
        t={t}
        onEdit={onEdit}
        onDelete={onDelete}
        onChangeStatus={onChangeStatus}
      />
    ),
  },
];
