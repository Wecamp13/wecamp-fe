"use client";

import { useMemo, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UpdateRoleDialog } from "./UpdateRoleDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/table/DataTable";

import useRole from "../hooks/use-roles";
import type { QueryListUser, Role } from "../types/role.types";
import { getRoleColumns } from "./columns";

const ROLES_URI = "/admin/roles";

const DEFAULT_SORT_BY = "created_at";
const DEFAULT_SORT_ORDER = "DESC";

const SORT_BY_OPTIONS = [
  { value: "name", label: "Name" },
  { value: "created_at", label: "Created at" },
  { value: "updated_at", label: "Updated at" },
];

const SORT_ORDER_OPTIONS = [
  { value: "ASC", label: "Ascending" },
  { value: "DESC", label: "Descending" },
];

export default function RoleListPage() {
  const t = useTranslations("roles");

  const { useRoleList } = useRole();

  // Sort state
  const [sortBy, setSortBy] = useState(DEFAULT_SORT_BY);
  const [sortOrder, setSortOrder] = useState(DEFAULT_SORT_ORDER);

  // Filter state
  const [filter, setFilter] = useState({
    name: "",
  });

  // Update dialog state
  const [open, setOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  const handleUpdate = useCallback((role: Role) => {
    setSelectedRole(role);
    setOpen(true);
  }, []);

  // Query state
  const [query, setQuery] = useState<QueryListUser>({
    page: 1,
    limit: 10,
    sort_by: DEFAULT_SORT_BY,
    sort_order: DEFAULT_SORT_ORDER,
  });

  // API
  const { data, isLoading, isFetching } = useRoleList(query);

  // Response mapping
  const items = data?.items ?? [];
  const total = data?.meta?.total ?? 0;

  // Table columns
  const columns = useMemo(
    () => getRoleColumns({ t, onUpdate: handleUpdate }),
    [t, handleUpdate]
  );

  // Search
  const handleSearch = () => {
    setQuery((prev) => ({
      ...prev,
      page: 1,
      sort_by: sortBy,
      sort_order: sortOrder,
      name: filter.name.trim() || undefined,
    }));
  };

  // Clear filters
  const handleClearFilters = () => {
    setFilter({
      name: "",
    });

    setSortBy(DEFAULT_SORT_BY);
    setSortOrder(DEFAULT_SORT_ORDER);

    setQuery((prev) => ({
      ...prev,
      page: 1,
      sort_by: DEFAULT_SORT_BY,
      sort_order: DEFAULT_SORT_ORDER,
      name: undefined,
    }));
  };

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

  const hasFilter = filter.name.trim() !== "";

  const hasActiveSearch =
    hasFilter || sortBy !== DEFAULT_SORT_BY || sortOrder !== DEFAULT_SORT_ORDER;

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      {/* Page heading */}
      <div>
        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {/* Filter section */}
      <div className="rounded-lg border border-border/30 bg-card p-3 shadow-sm dark:border-border dark:bg-card sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {/* Sort by */}
          <div className="grid min-w-0 gap-1.5">
            <label className="text-sm font-medium">{t("sort_by")}</label>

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
          </div>

          {/* Sort order */}
          <div className="grid min-w-0 gap-1.5">
            <label className="text-sm font-medium">{t("sort_order")}</label>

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
          </div>

          {/* Role name */}
          <label className="grid min-w-0 gap-1.5">
            <span className="text-sm font-medium">{t("name")}</span>

            <div className="relative min-w-0">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={filter.name}
                onChange={(event) =>
                  setFilter((prev) => ({
                    ...prev,
                    name: event.target.value,
                  }))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleSearch();
                }}
                placeholder={t("search_placeholder")}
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

      {/* Data table */}
      <div className="w-full min-w-0 overflow-hidden">
        <DataTable<Role>
          columns={columns}
          data={items}
          uri={ROLES_URI}
          page={query.page}
          limit={query.limit}
          total={total}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
          loading={isLoading || isFetching}
          allowAdd={false}
          allowDelete={false}
        />
      </div>

      {/* Update role dialog */}
      <UpdateRoleDialog
        role={selectedRole}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSelectedRole(null);
        }}
      />
    </div>
  );
}
