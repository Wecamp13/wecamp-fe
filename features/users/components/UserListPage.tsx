"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Inbox, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/table/DataTable";

import useUser from "../hooks/use-user";
import useRole from "@/features/roles/hooks/use-roles";
import ChangeUserStatusDialog from "./ChangeUserStatusDialog";
import DeleteUserDialog from "./DeleteUserDialog";

import type { QueryListUser, User } from "../types/user.types";
import { getUserColumns } from "./columns";
import Link from "next/link";

const USERS_URI = "/admin/users";

const DEFAULT_SORT_BY = "created_at";
const DEFAULT_SORT_ORDER = "DESC";

const SORT_BY_OPTIONS = [
  { value: "full_name" },
  { value: "created_at" },
  { value: "updated_at" },
];

const SORT_ORDER_OPTIONS = [{ value: "ASC" }, { value: "DESC" }];

export default function UserListPage() {
  const t = useTranslations("users");
  const router = useRouter();

  const { useUserList } = useUser();
  const { useRoleList } = useRole();

  // Sort state
  const [sortBy, setSortBy] = useState(DEFAULT_SORT_BY);
  const [sortOrder, setSortOrder] = useState(DEFAULT_SORT_ORDER);

  // Filter state
  const [filter, setFilter] = useState({
    full_name: "",
    email: "",
    phone: "",
    role: "all",
  });

  // Query state
  const [query, setQuery] = useState<QueryListUser>({
    page: 1,
    limit: 10,
    sort_by: DEFAULT_SORT_BY,
    sort_order: DEFAULT_SORT_ORDER,
  });

  // Dialog state (single dialog at a time)
  const [dialog, setDialog] = useState<{
    type: "delete" | "status";
    user: User;
  } | null>(null);

  const closeDialog = () => setDialog(null);

  // API
  const { data, isLoading, isFetching, error, refetch } = useUserList(query);

  // Fetch roles for role filter
  const { data: rolesData, isLoading: isRolesLoading } = useRoleList({
    page: 1,
    limit: 100,
    sort_by: "created_at",
    sort_order: "DESC",
  });

  // Response mapping
  const items = data?.items ?? [];
  const total = data?.meta?.total ?? 0;
  const roles = rolesData?.items ?? [];

  // Table columns
  const columns = useMemo(
    () =>
      getUserColumns({
        t,
        onEdit: (user) => router.push(`/admin/users/${user.id}`),
        onDelete: (user) => setDialog({ type: "delete", user }),
        onChangeStatus: (user) => setDialog({ type: "status", user }),
      }),
    [t, router]
  );

  // Search
  const handleSearch = useCallback(() => {
    setQuery((prev) => ({
      ...prev,
      page: 1,
      sort_by: sortBy,
      sort_order: sortOrder,
      full_name: filter.full_name.trim() || undefined,
      email: filter.email.trim() || undefined,
      phone: filter.phone.trim() || undefined,
      role:
        filter.role === "all"
          ? undefined
          : (filter.role as QueryListUser["role"]),
    }));
  }, [sortBy, sortOrder, filter]);

  // Clear filters
  const handleClearFilters = useCallback(() => {
    setFilter({
      full_name: "",
      email: "",
      phone: "",
      role: "all",
    });

    setSortBy(DEFAULT_SORT_BY);
    setSortOrder(DEFAULT_SORT_ORDER);

    setQuery((prev) => ({
      ...prev,
      page: 1,
      sort_by: DEFAULT_SORT_BY,
      sort_order: DEFAULT_SORT_ORDER,
      full_name: undefined,
      email: undefined,
      phone: undefined,
      role: undefined,
    }));
  }, []);

  // Pagination
  const handlePageChange = (page: number) => {
    setQuery((prev) => ({
      ...prev,
      page,
    }));
  };

  const handleLimitChange = (limit: number) => {
    setQuery((prev) => ({
      ...prev,
      page: 1,
      limit,
    }));
  };

  const hasFilter =
    filter.full_name.trim() !== "" ||
    filter.email.trim() !== "" ||
    filter.phone.trim() !== "" ||
    filter.role !== "all";

  const hasActiveSearch =
    hasFilter || sortBy !== DEFAULT_SORT_BY || sortOrder !== DEFAULT_SORT_ORDER;

  const isLoadingState = isLoading || isFetching;

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      {/* Page heading */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-primary sm:text-2xl">
            {t("title")}
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <Link href="/admin/users/create" className="shrink-0">
          <Button className="h-11 min-h-11">{t("create_action")}</Button>
        </Link>
      </header>

      {/* Filter section */}
      <div className="rounded-lg border border-border/30 bg-card p-3 shadow-sm dark:border-border dark:bg-card sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {/* Sort by */}
          <label className="grid min-w-0 gap-1.5">
            <span className="text-sm font-medium">{t("sort_by")}</span>

            <Select
              value={sortBy}
              onValueChange={(value) => setSortBy(value || DEFAULT_SORT_BY)}
            >
              <SelectTrigger className="h-11 w-full border-border/40 focus:ring-primary/30 dark:border-border">
                <SelectValue placeholder={t("sort_by")}>
                  {t(`sort_options.${sortBy}`)}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {SORT_BY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(`sort_options.${option.value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          {/* Sort order */}
          <label className="grid min-w-0 gap-1.5">
            <span className="text-sm font-medium">{t("sort_order")}</span>

            <Select
              value={sortOrder}
              onValueChange={(value) =>
                setSortOrder(value || DEFAULT_SORT_ORDER)
              }
            >
              <SelectTrigger className="h-11 w-full border-border/40 focus:ring-primary/30 dark:border-border">
                <SelectValue placeholder={t("sort_order")}>
                  {t(`sort_options.${sortOrder}`)}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {SORT_ORDER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(`sort_options.${option.value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          {/* Role filter */}
          <div className="grid min-w-0 gap-1.5">
            <label className="text-sm font-medium">{t("filter.role")}</label>

            <Select
              value={filter.role}
              onValueChange={(value) =>
                setFilter((prev) => ({
                  ...prev,
                  role: value ?? "all",
                }))
              }
              disabled={isRolesLoading}
            >
              <SelectTrigger className="h-11 w-full border-border/40 focus:ring-primary/30 dark:border-border">
                <SelectValue
                  placeholder={
                    isRolesLoading
                      ? t("filter.loading_roles")
                      : t("filter.role")
                  }
                >
                  {filter.role === "all"
                    ? t("filter.all")
                    : t(
                        `roles.${
                          filter.role.toLowerCase() === "admin"
                            ? "system_admin"
                            : filter.role.toLowerCase()
                        }`
                      )}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">{t("filter.all")}</SelectItem>

                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.name}>
                    {t(
                      `roles.${
                        role.name.toLowerCase() === "admin"
                          ? "system_admin"
                          : role.name.toLowerCase()
                      }`
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Full name */}
          <label className="grid min-w-0 gap-1.5">
            <span className="text-sm font-medium">{t("filter.full_name")}</span>

            <div className="relative min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={filter.full_name}
                onChange={(event) =>
                  setFilter((prev) => ({
                    ...prev,
                    full_name: event.target.value,
                  }))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleSearch();
                }}
                placeholder={t("search_name_placeholder")}
                className="h-11 border-border/40 pl-9 focus-visible:ring-primary/30 dark:border-border"
              />
            </div>
          </label>

          {/* Email */}
          <label className="grid min-w-0 gap-1.5">
            <span className="text-sm font-medium">{t("filter.email")}</span>

            <div className="relative min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={filter.email}
                onChange={(event) =>
                  setFilter((prev) => ({
                    ...prev,
                    email: event.target.value,
                  }))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleSearch();
                }}
                placeholder={t("search_email_placeholder")}
                className="h-11 border-border/40 pl-9 focus-visible:ring-primary/30 dark:border-border"
              />
            </div>
          </label>

          {/* Phone */}
          <label className="grid min-w-0 gap-1.5">
            <span className="text-sm font-medium">{t("filter.phone")}</span>

            <div className="relative min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={filter.phone}
                onChange={(event) =>
                  setFilter((prev) => ({
                    ...prev,
                    phone: event.target.value,
                  }))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleSearch();
                }}
                placeholder={t("search_phone_placeholder")}
                className="h-11 border-border/40 pl-9 focus-visible:ring-primary/30 dark:border-border"
              />
            </div>
          </label>
        </div>

        {/* Actions */}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            onClick={handleSearch}
            className="h-11 rounded-md bg-primary px-5 text-primary-foreground"
          >
            <Search className="mr-2 h-4 w-4" />
            {t("search")}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleClearFilters}
            disabled={!hasActiveSearch}
            className="h-11 rounded-md border-border/60 px-4 text-primary hover:bg-secondary hover:text-primary disabled:opacity-40 dark:border-border dark:text-secondary-foreground dark:hover:bg-primary/20"
          >
            <X className="mr-2 h-4 w-4" />
            {t("clear")}
          </Button>
        </div>
      </div>

      {/* Data table / states */}
      {error ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <span className="text-sm">{t("error")}</span>

            <Button type="button" onClick={() => refetch()}>
              {t("retry")}
            </Button>
          </div>
        </div>
      ) : items.length === 0 && !isLoadingState ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <Inbox className="h-8 w-8 text-primary" />

            <span className="text-sm">
              {hasFilter ? t("empty_search") : t("empty")}
            </span>
          </div>
        </div>
      ) : (
        <div className="w-full min-w-0 overflow-hidden">
          <DataTable<User>
            columns={columns}
            data={items}
            uri={USERS_URI}
            page={query.page}
            limit={query.limit}
            total={total}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            loading={isLoadingState}
            allowAdd={false}
            allowDelete={false}
          />
        </div>
      )}

      <DeleteUserDialog
        open={dialog?.type === "delete"}
        user={dialog?.type === "delete" ? dialog.user : null}
        onOpenChange={(next) => {
          if (!next) closeDialog();
        }}
      />

      <ChangeUserStatusDialog
        open={dialog?.type === "status"}
        user={dialog?.type === "status" ? dialog.user : null}
        onOpenChange={(next) => {
          if (!next) closeDialog();
        }}
      />
    </div>
  );
}
