"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Inbox, Search, X } from "lucide-react";
import { DataTable } from "@/components/table/DataTable";
import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { colors, visits, type Status, type Visit } from "../api/visits";
import { getVisitColumns } from "./columns";
import { VisitDetails } from "./VisitDetails";

export type Viewer = {
  path: string;
  user: string;
  staff: boolean;
  admin: boolean;
};
export function Appointments({
  area,
}: {
  area: "admin" | "customer" | "clinic-admin";
}) {
  const profile = useProfileIdentity();
  const { id } = useParams<{ id?: string }>();
  const t = useTranslations("visits");
  if (profile.isPending) return <p role="status">{t("loading")}</p>;
  if (!profile.data)
    return (
      <Link className="block p-8 underline" href="/login">
        {t("login")}
      </Link>
    );
  const { roles, id: user } = profile.data;
  const admin = roles.includes("ADMIN");
  const staff = area !== "customer";
  if (
    staff
      ? !admin && (area === "admin" || !roles.includes("CLINIC_ADMIN"))
      : !roles.includes("CUSTOMER") || admin
  )
    return <p role="alert">{t("denied")}</p>;
  const viewer = { user, staff, admin, path: "/" + area + "/appointments" };
  return (
    <main className="w-full min-w-0 space-y-5 p-3">
      {id ? (
        <VisitDetails key={user + id} viewer={viewer} id={id} />
      ) : (
        <Worklist viewer={viewer} />
      )}
    </main>
  );
}

const control =
  "h-11 w-full border-border/40 focus:ring-primary/30 dark:border-border";

const label = "grid min-w-0 gap-1.5 text-sm font-medium";

function Worklist({ viewer: v }: { viewer: Viewer }) {
  const t = useTranslations("visits");
  const search = useSearchParams();
  const router = useRouter();
  const params = new URLSearchParams();
  const page = Math.max(1, Number.parseInt(search.get("page") || "1") || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(search.get("limit") || "10") || 10)
  );
  params.set("page", String(page));
  params.set("limit", String(limit));
  params.set("sort_by", "appointment_date");
  params.set(
    "sort_order",
    search.get("sort_order") === "DESC" ? "DESC" : "ASC"
  );
  for (const key of ["status", "from_date", "to_date"]) {
    const value = search.get(key);
    if (value) params.set(key, value);
  }
  const invalid =
    !!params.get("to_date") &&
    (params.get("from_date") || "") > params.get("to_date")!;
  const query = params.toString();
  const result = useQuery({
    queryKey: ["appointments", v.user, v.path, query],
    queryFn: ({ signal }) => visits.list(query, signal),
    enabled: !invalid,
    retry: false,
  });
  function change(key: string, value: string) {
    if (key !== "page") params.set("page", "1");
    if (value) params.set(key, value);
    else params.delete(key);
    router.replace(v.path + "?" + params.toString(), { scroll: false });
  }
  const columns = getVisitColumns({ t, path: v.path, staff: v.staff });
  const statusValue = params.get("status") || "";
  const sortOrder = params.get("sort_order") === "DESC" ? "DESC" : "ASC";

  const hasActiveSearch =
    statusValue !== "" ||
    !!params.get("from_date") ||
    !!params.get("to_date") ||
    sortOrder !== "ASC";

  function handleSearch() {
    const nextParams = new URLSearchParams(params);
    nextParams.set("page", "1");

    router.replace(v.path + "?" + nextParams.toString(), {
      scroll: false,
    });
  }

  function handleClearFilters() {
    const nextParams = new URLSearchParams();

    nextParams.set("page", "1");
    nextParams.set("limit", String(limit));
    nextParams.set("sort_by", "appointment_date");
    nextParams.set("sort_order", "ASC");

    router.replace(v.path + "?" + nextParams.toString(), {
      scroll: false,
    });
  }

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Page heading */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-primary sm:text-2xl">
            {t(v.staff ? "work" : "mine")}
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            {t(v.staff ? "staffHint" : "hint")}
          </p>
        </div>

        {/* {!v.staff && (
          <Link
            href={v.path + "/new"}
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-11 min-h-11 shrink-0 bg-primary text-primary-foreground"
            )}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("new")}
          </Link>
        )} */}
      </header>

      {/* Filter section */}
      <div className="rounded-lg border border-border/30 bg-card p-3 shadow-sm dark:border-border dark:bg-card sm:p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {/* Status */}
          <label className={label}>
            {t("status")}

            <Select
              value={statusValue}
              onValueChange={(value) => change("status", value ?? "")}
            >
              <SelectTrigger aria-label={t("status")} className={control}>
                <SelectValue placeholder={t("all")}>
                  {statusValue ? t(statusValue as Status) : t("all")}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="">{t("all")}</SelectItem>

                {(Object.keys(colors) as Status[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          {/* Date range */}
          {(["from_date", "to_date"] as const).map((k) => (
            <div key={k} className={label}>
              <DatePickerField
                id={k}
                label={t(k)}
                value={params.get(k) || ""}
                onChange={(value) => change(k, value)}
                placeholder={t("chooseDate")}
                clearable
                clearLabel={t("clear")}
              />
            </div>
          ))}

          {/* Sort order */}
          <label className={label}>
            {t("sort")}

            <Select
              value={sortOrder}
              onValueChange={(value) => change("sort_order", value ?? "ASC")}
            >
              <SelectTrigger aria-label={t("sort")} className={control}>
                <SelectValue>
                  {sortOrder === "DESC" ? t("latest") : t("earliest")}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="ASC">{t("earliest")}</SelectItem>

                <SelectItem value="DESC">{t("latest")}</SelectItem>
              </SelectContent>
            </Select>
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
            {t("reset")}
          </Button>
        </div>
      </div>

      {/* Data table / states */}
      {invalid ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {t("range")}
        </p>
      ) : result.isError ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <span role="alert" className="text-sm">
              {t("error")}
            </span>

            <Button type="button" onClick={() => result.refetch()}>
              {t("retry")}
            </Button>
          </div>
        </div>
      ) : result.isPending ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <p
            role="status"
            className="text-center text-sm text-muted-foreground"
          >
            {t("loading")}
          </p>
        </div>
      ) : !result.data.items.length ? (
        <div className="rounded-lg border border-border/40 bg-card p-6 shadow-sm dark:border-border dark:bg-card">
          <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <Inbox className="h-8 w-8 text-primary" aria-hidden="true" />

            <span className="text-sm">{t("empty")}</span>
          </div>
        </div>
      ) : (
        <div className="w-full min-w-0 overflow-hidden">
          <DataTable<Visit>
            columns={columns}
            data={result.data.items}
            page={page}
            limit={limit}
            total={result.data.meta.total}
            allowAdd={false}
            allowDelete={false}
            onRowClick={(item) => router.push(v.path + "/" + item.id)}
            onPageChange={(p) => change("page", String(p))}
            onLimitChange={(n) => change("limit", String(n))}
          />
        </div>
      )}
    </div>
  );
}
