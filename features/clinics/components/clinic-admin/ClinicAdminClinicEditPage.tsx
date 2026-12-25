"use client";

import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/errors";

import { useClinicDetails } from "../../hooks/use-clinic-details";
import { AdminClinicEditForm } from "../admin/AdminClinicEditForm";

export function ClinicAdminClinicEditPage({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinics.clinicAdmin.edit");
  const editT = useTranslations("clinics.admin.edit");
  const validId = z.uuid().safeParse(clinicId).success;
  const query = useClinicDetails(validId ? clinicId : "");
  const status =
    query.error instanceof ApiError ? query.error.statusCode : undefined;

  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <div>
        <Link
          href="/clinic-admin/clinics"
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

      {!validId ? (
        <p role="alert" className="rounded-lg border bg-card p-6 text-sm">
          {editT("invalid")}
        </p>
      ) : query.isPending ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border bg-card p-8 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <p role="status" className="text-sm">
            {editT("loading")}
          </p>
        </div>
      ) : query.isError || !query.data ? (
        <div className="rounded-lg border bg-card p-6 text-center">
          <p role="alert" className="text-sm">
            {status === 404 ? t("notFound") : editT("loadError")}
          </p>
          {status !== 404 ? (
            <Button
              type="button"
              className="mt-4 min-h-11"
              onClick={() => void query.refetch()}
            >
              {editT("retry")}
            </Button>
          ) : null}
        </div>
      ) : (
        <AdminClinicEditForm
          key={query.data.id}
          clinic={query.data}
          area="clinic-admin"
        />
      )}
    </div>
  );
}
