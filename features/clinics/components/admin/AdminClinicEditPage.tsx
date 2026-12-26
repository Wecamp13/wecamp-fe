"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/errors";

import { useClinicDetails } from "../../hooks/use-clinic-details";
import type { Clinic } from "../../types/clinic.types";
import { AdminClinicEditForm } from "./AdminClinicEditForm";
import { ChangeClinicStatusDialog } from "./ChangeClinicStatusDialog";
import { DeleteClinicDialog } from "./DeleteClinicDialog";

export function AdminClinicEditPage({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinics.admin.edit");
  const adminT = useTranslations("clinics.admin");
  const router = useRouter();
  const validId = z.uuid().safeParse(clinicId).success;
  const query = useClinicDetails(validId ? clinicId : "");
  const [statusClinic, setStatusClinic] = useState<Clinic | null>(null);
  const [deleteClinic, setDeleteClinic] = useState<Clinic | null>(null);
  const [deleted, setDeleted] = useState(false);
  const status =
    query.error instanceof ApiError ? query.error.statusCode : undefined;

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <div>
        <Link
          href="/admin/clinics"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("back")}
        </Link>

        <h1 className="text-xl font-bold text-primary sm:text-2xl">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>

      {deleted ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border bg-card p-8 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <p role="status" className="text-sm">
            {t("loading")}
          </p>
        </div>
      ) : !validId ? (
        <p role="alert" className="rounded-lg border bg-card p-6 text-sm">
          {t("invalid")}
        </p>
      ) : query.isPending ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border bg-card p-8 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <p role="status" className="text-sm">
            {t("loading")}
          </p>
        </div>
      ) : query.isError || !query.data ? (
        <div className="rounded-lg border bg-card p-6 text-center">
          <p role="alert" className="text-sm">
            {status === 404 ? t("notFound") : t("loadError")}
          </p>
          {status !== 404 ? (
            <Button
              type="button"
              className="mt-4 min-h-11"
              onClick={() => void query.refetch()}
            >
              {t("retry")}
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">{adminT("columns.status")}</p>
              <Badge
                variant="outline"
                className={
                  query.data.is_active
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
                    : "border-border bg-muted text-muted-foreground"
                }
              >
                {query.data.is_active ? adminT("active") : adminT("inactive")}
              </Badge>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href={`/admin/clinics/${query.data.id}/admins`}>
                <Button type="button" variant="outline" className="h-11 min-h-11">
                  {adminT("viewAdminsNamed", { name: query.data.name })}
                </Button>
              </Link>
              <Button
                type="button"
                variant="outline"
                className="h-11 min-h-11"
                onClick={() => setStatusClinic(query.data)}
              >
                {query.data.is_active
                  ? adminT("deactivateNamed", { name: query.data.name })
                  : adminT("activateNamed", { name: query.data.name })}
              </Button>
              <Button
                type="button"
                variant="destructive"
                className="h-11 min-h-11"
                onClick={() => setDeleteClinic(query.data)}
              >
                {adminT("deleteNamed", { name: query.data.name })}
              </Button>
            </div>
          </section>
          <AdminClinicEditForm key={query.data.id} clinic={query.data} />
          <ChangeClinicStatusDialog
            open={statusClinic !== null}
            clinic={statusClinic}
            onOpenChange={(next) => {
              if (!next) setStatusClinic(null);
            }}
          />
          <DeleteClinicDialog
            open={deleteClinic !== null}
            clinic={deleteClinic}
            onOpenChange={(next) => {
              if (!next) setDeleteClinic(null);
            }}
            onDeleted={() => {
              setDeleted(true);
              router.push("/admin/clinics");
            }}
          />
        </>
      )}
    </div>
  );
}
