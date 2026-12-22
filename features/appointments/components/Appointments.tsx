"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Plus } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/table/DataTable";
import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import { useProfileIdentity } from "@/features/profile/hooks/use-profile-identity";
import { colors, visits, type Visit, type Status } from "../api/visits";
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
    <main className="mx-auto max-w-6xl space-y-6 px-1 py-5 sm:px-6">
      {id ? (
        <VisitDetails key={user + id} viewer={viewer} id={id} />
      ) : (
        <Worklist viewer={viewer} />
      )}
    </main>
  );
}

function Worklist({ viewer: v }: { viewer: Viewer }) {
  const t = useTranslations("visits");
  const search = useSearchParams();
  const router = useRouter();
  const params = new URLSearchParams();
  const page = Math.max(1, Number.parseInt(search.get("page") || "1") || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(search.get("limit") || "10") || 10),
  );
  params.set("page", String(page));
  params.set("limit", String(limit));
  params.set("sort_by", "appointment_date");
  params.set(
    "sort_order",
    search.get("sort_order") === "DESC" ? "DESC" : "ASC",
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
  const columns: ColumnDef<typeof tableFeaturesConfig, Visit>[] = [
    {
      accessorKey: "pet",
      header: () => t("pet"),
      cell: ({ row }) => (
        <Link
          className="font-bold text-[#853653] dark:text-pink-200"
          href={v.path + "/" + row.original.id}
        >
          {row.original.pet.name}
        </Link>
      ),
    },
    {
      id: "party",
      header: () => t(v.staff ? "owner" : "clinic"),
      cell: ({ row }) =>
        v.staff
          ? row.original.requested_by.full_name
          : row.original.clinic.name,
    },
    {
      accessorKey: "service_name_snapshot",
      header: () => t("service"),
      cell: ({ row }) => row.original.service_name_snapshot ?? "—",
    },
    {
      accessorKey: "appointment_date",
      header: () => t("date"),
      cell: ({ row }) =>
        row.original.appointment_date.split("-").reverse().join("/"),
    },
    {
      accessorKey: "status",
      header: () => t("status"),
      cell: ({ row }) => (
        <span
          className={
            "rounded-full px-3 py-1 text-xs font-semibold " +
            colors[row.original.status]
          }
        >
          {t(row.original.status)}
        </span>
      ),
    },
    {
      id: "view",
      header: () => null,
      cell: ({ row }) => (
        <Link
          className="rounded-lg border px-3 py-2"
          href={v.path + "/" + row.original.id}
        >
          {t("view")}
        </Link>
      ),
    },
  ];
  const input = "block mt-1 w-full rounded-lg border bg-background p-2.5";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t(v.staff ? "work" : "mine")}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {t(v.staff ? "staffHint" : "hint")}
          </p>
        </div>
        {!v.staff && (
          <Link
            className="flex items-center gap-2 rounded-lg bg-[#853653] px-5 py-3 text-sm font-semibold text-white"
            href={v.path + "/new"}
          >
            <Plus size={17} />
            {t("new")}
          </Link>
        )}
      </div>
      <div className="grid items-end gap-4 rounded-xl border bg-card p-5 text-sm font-medium sm:grid-cols-2 lg:grid-cols-5">
        <label>
          {t("status")}
          <select
            className={input}
            value={params.get("status") || ""}
            onChange={(e) => change("status", e.target.value)}
          >
            <option value="">{t("all")}</option>
            {Object.keys(colors).map((s) => (
              <option key={s} value={s}>
                {t(s as Status)}
              </option>
            ))}
          </select>
        </label>
        {(["from_date", "to_date"] as const).map((k) => (
          <label key={k}>
            {t(k)}
            <input
              type="date"
              className={input}
              value={params.get(k) || ""}
              onChange={(e) => change(k, e.target.value)}
            />
          </label>
        ))}
        <label>
          {t("sort")}
          <select
            className={input}
            value={params.get("sort_order")!}
            onChange={(e) => change("sort_order", e.target.value)}
          >
            <option value="ASC">{t("earliest")}</option>
            <option value="DESC">{t("latest")}</option>
          </select>
        </label>
        <Link href={v.path} className="p-3 text-center underline">
          {t("reset")}
        </Link>
      </div>
      {invalid ? (
        <p role="alert">{t("range")}</p>
      ) : result.isError ? (
        <button onClick={() => result.refetch()}>{t("retry")}</button>
      ) : result.isPending ? (
        <p role="status">{t("loading")}</p>
      ) : !result.data.items.length ? (
        <div className="rounded-xl border bg-card p-12 text-center">
          <CalendarDays className="mx-auto mb-4" />
          {t("empty")}
        </div>
      ) : (
        <DataTable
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
      )}
    </>
  );
}
